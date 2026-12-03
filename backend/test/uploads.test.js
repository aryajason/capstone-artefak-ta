const crypto = require("node:crypto");
const { test, before, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const { HeadBucketCommand, DeleteBucketCommand } = require("@aws-sdk/client-s3");
const request = require("supertest");
const { prisma, resetDb, createUser, TEST_PDF, makePdf } = require("./helpers");
const app = require("../src/app");
const storage = require("../src/services/storage");
const { signToken } = require("../src/services/token");

const METADATA = { title: "A thesis", year: 2026, advisor: "Prof. Budi Santoso" };
const PDF_FILE = { kind: "DOCUMENT", fileName: "thesis.pdf", mimeType: "application/pdf", sizeBytes: 11 };
const DATASET_FILE = { kind: "DATASET", fileName: "data.csv", mimeType: "text/csv", sizeBytes: 11 };
const MB = 1024 * 1024;

const bearer = (user) => `Bearer ${signToken(user).token}`;
const post = (user, path, body) => request(app).post(path).set("Authorization", bearer(user)).send(body);
const patch = (user, path, body) => request(app).patch(path).set("Authorization", bearer(user)).send(body);
const createSubmission = async (student, status = "DRAFT") =>
  prisma.submission.create({ data: { ...METADATA, studentId: student.id, status } });
const addFile = (student, submission, body = PDF_FILE) =>
  post(student, `/submissions/${submission.id}/files`, body);
const deleteFile = (student, submissionId, fileId) =>
  request(app)
    .delete(`/submissions/${submissionId}/files/${fileId}`)
    .set("Authorization", bearer(student));

before(() => storage.ensureBucket());
beforeEach(resetDb);
after(() => prisma.$disconnect());

test("ensureBucket creates a missing bucket, and running it twice is fine", async () => {
  const testBucket = process.env.MINIO_BUCKET;
  const newBucket = `ta-artifacts-test-${Date.now()}`;
  process.env.MINIO_BUCKET = newBucket;
  try {
    await storage.ensureBucket();
    await storage.ensureBucket();
    await storage.client.send(new HeadBucketCommand({ Bucket: newBucket }));
    await storage.client.send(new DeleteBucketCommand({ Bucket: newBucket }));
  } finally {
    process.env.MINIO_BUCKET = testBucket;
  }
});

test("a student creates a DRAFT, with INTERNAL as the default policy", async () => {
  const student = await createUser();

  const res = await post(student, "/submissions", {
    ...METADATA,
    abstract: "About theses.",
    keywords: ["thesis"],
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.status, "DRAFT");
  assert.equal(res.body.accessPolicy, "INTERNAL");
  assert.equal(res.body.title, "A thesis");
  assert.deepEqual(res.body.keywords, ["thesis"]);
  assert.deepEqual(res.body.files, []);
  assert.equal(res.body.confirmationCode, null);
  assert.equal(res.body.student.id, student.id);
  assert.equal(res.body.student.email, student.email);
});

test("missing or bad metadata gives 400 naming the fields", async () => {
  const student = await createUser();
  const res = await post(student, "/submissions", { year: 1999, accessPolicy: "SECRET" });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
  assert.deepEqual(Object.keys(res.body.error.details).sort(), ["accessPolicy", "advisor", "title", "year"]);
});

test("no token gets 401", async () => {
  const res = await request(app).post("/submissions").send(METADATA);
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, "UNAUTHENTICATED");
});

test("an admin can't create a submission", async () => {
  const admin = await createUser({ role: "ADMIN" });
  const res = await post(admin, "/submissions", METADATA);
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, "FORBIDDEN");
});

test("an incomplete profile gets 403 PROFILE_INCOMPLETE", async () => {
  const student = await createUser({ programme: null });
  const res = await post(student, "/submissions", METADATA);
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, "PROFILE_INCOMPLETE");
});

test("an advisor that isn't in the list gets 400 INVALID_ADVISOR", async () => {
  const student = await createUser();
  const res = await post(student, "/submissions", { ...METADATA, advisor: "Dr. Somebody Else" });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_ADVISOR");
  assert.equal(await prisma.submission.count(), 0);
});

test("changing the advisor to a name that isn't in the list gets 400 INVALID_ADVISOR", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);
  const res = await patch(student, `/submissions/${submission.id}`, { advisor: "Dr. Somebody Else" });
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_ADVISOR");
});

test("changing the advisor to a name in the list works", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);
  const res = await patch(student, `/submissions/${submission.id}`, { advisor: "Dr. Elena Marquez" });
  assert.equal(res.status, 200);
  assert.equal(res.body.advisor, "Dr. Elena Marquez");
});

test("an old submission with an advisor outside the list can still be edited", async () => {
  const student = await createUser();
  const submission = await prisma.submission.create({
    data: { ...METADATA, advisor: "Dr. Budi", studentId: student.id },
  });
  const res = await patch(student, `/submissions/${submission.id}`, { title: "A new title" });
  assert.equal(res.status, 200);
  assert.equal(res.body.title, "A new title");
  assert.equal(res.body.advisor, "Dr. Budi");
});

test("an old submission keeps its old advisor when the same name is sent again", async () => {
  const student = await createUser();
  const submission = await prisma.submission.create({
    data: { ...METADATA, advisor: "Dr. Budi", studentId: student.id },
  });
  const res = await patch(student, `/submissions/${submission.id}`, { title: "A new title", advisor: "Dr. Budi" });
  assert.equal(res.status, 200);
  assert.equal(res.body.title, "A new title");
  assert.equal(res.body.advisor, "Dr. Budi");
});

test("adding a file saves it and answers with a 10-minute upload link", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);

  const before = Date.now();
  const res = await addFile(student, submission);

  assert.equal(res.status, 201);
  assert.equal(res.body.file.fileName, "thesis.pdf");
  assert.equal(res.body.file.checksum, null);
  assert.equal(res.body.file.storageKey, undefined);
  assert.equal(res.body.upload.method, "PUT");
  assert.deepEqual(res.body.upload.headers, { "Content-Type": "application/pdf" });
  assert.match(res.body.upload.url, /X-Amz-Expires=600/);
  const expiresAt = new Date(res.body.upload.expiresAt).getTime();
  assert.ok(expiresAt >= before + 600000);
  assert.ok(expiresAt <= Date.now() + 600000);

  const saved = await prisma.artifactFile.findUnique({ where: { id: res.body.file.id } });
  assert.match(saved.storageKey, new RegExp(`^submissions/${submission.id}/[0-9a-f-]{36}-thesis\\.pdf$`));
});

test("another student's submission gets 403, an unknown one 404", async () => {
  const owner = await createUser();
  const other = await createUser();
  const submission = await createSubmission(owner);

  const theirs = await addFile(other, submission);
  const unknown = await addFile(other, { id: "2d6f8a13-7c4e-4b91-a5d2-8e0c3f7b1a64" });

  assert.equal(theirs.status, 403);
  assert.equal(theirs.body.error.code, "FORBIDDEN");
  assert.equal(unknown.status, 404);
  assert.equal(unknown.body.error.code, "NOT_FOUND");
});

test("a file type that isn't allowed for its kind gets 400 UNSUPPORTED_FILE_TYPE", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);

  const exe = await addFile(student, submission, { ...PDF_FILE, fileName: "virus.exe" });
  const wrongKind = await addFile(student, submission, { ...PDF_FILE, kind: "DOCUMENT", fileName: "data.zip" });
  const capitals = await addFile(student, submission, { ...PDF_FILE, fileName: "THESIS.PDF" });

  assert.equal(exe.status, 400);
  assert.equal(exe.body.error.code, "UNSUPPORTED_FILE_TYPE");
  assert.equal(wrongKind.status, 400);
  assert.equal(capitals.status, 201);
});

test("a declared size: a PDF up to 30 MB, other files up to 100 MB", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);

  const pdfAtLimit = await addFile(student, submission, { ...PDF_FILE, sizeBytes: 30 * MB });
  const pdfOver = await addFile(student, submission, { ...PDF_FILE, sizeBytes: 31 * MB });
  const dataset = await addFile(student, submission, { ...DATASET_FILE, sizeBytes: 31 * MB });
  const datasetOver = await addFile(student, submission, { ...DATASET_FILE, sizeBytes: 100 * MB + 1 });

  assert.equal(pdfAtLimit.status, 201);
  assert.equal(pdfOver.status, 413);
  assert.equal(pdfOver.body.error.code, "FILE_TOO_LARGE");
  assert.equal(pdfOver.body.error.message, "The thesis PDF can be at most 30 MB.");
  assert.equal(dataset.status, 201);
  assert.equal(datasetOver.status, 413);
  assert.equal(datasetOver.body.error.message, "A DATASET file can be at most 100 MB.");
});

test("an 11th file gets 400", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);
  for (let i = 0; i < 10; i += 1) {
    assert.equal((await addFile(student, submission)).status, 201);
  }
  const res = await addFile(student, submission);
  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
});

test("a file can't be added once the submission has been sent", async () => {
  const student = await createUser();
  const submission = await createSubmission(student, "SUBMITTED");
  const res = await addFile(student, submission);
  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, "INVALID_STATE");
});

test("deleting a file removes it from MinIO and the database", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);
  const { body } = await addFile(student, submission);
  const { storageKey } = await prisma.artifactFile.findUnique({ where: { id: body.file.id } });
  const upload = await fetch(body.upload.url, {
    method: "PUT",
    headers: body.upload.headers,
    body: "hello world",
  });
  assert.equal(upload.status, 200);
  assert.equal(await storage.getFileSize(storageKey), 11);

  const res = await deleteFile(student, submission.id, body.file.id);

  assert.equal(res.status, 204);
  assert.equal(await prisma.artifactFile.count(), 0);
  assert.equal(await storage.getFileSize(storageKey), null);
});

test("deleting works in NEED_REVISION, and not after submitting", async () => {
  const student = await createUser();
  const revision = await createSubmission(student, "NEED_REVISION");
  const { body } = await addFile(student, revision);
  assert.equal((await deleteFile(student, revision.id, body.file.id)).status, 204);

  const { body: kept } = await addFile(student, revision);
  await prisma.submission.update({ where: { id: revision.id }, data: { status: "SUBMITTED" } });

  const res = await deleteFile(student, revision.id, kept.file.id);

  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, "INVALID_STATE");
  assert.equal(await prisma.artifactFile.count(), 1);
});

const PDF_SHA256 = crypto.createHash("sha256").update(TEST_PDF).digest("hex");
const putFile = (upload, content = TEST_PDF) =>
  fetch(upload.url, { method: "PUT", headers: upload.headers, body: content });
const submit = (student, submissionId, body) => post(student, `/submissions/${submissionId}/submit`, body);

test("the whole flow: create, upload, submit", async () => {
  const student = await createUser();
  const created = await post(student, "/submissions", METADATA);
  const added = await addFile(student, created.body, { ...PDF_FILE, sizeBytes: 999 });
  assert.equal((await putFile(added.body.upload)).status, 200);

  const res = await submit(student, created.body.id);

  assert.equal(res.status, 200);
  assert.equal(res.body.status, "SUBMITTED");
  assert.ok(res.body.submittedAt, "the first submit sets submittedAt");
  assert.equal(res.body.files[0].checksum, PDF_SHA256);
  assert.equal(res.body.files[0].sizeBytes, TEST_PDF.length); // ukuran sebenarnya, bukan yang dideklarasikan
  assert.doesNotMatch(JSON.stringify(res.body), /storageKey/);

  const logs = await prisma.auditLog.findMany();
  assert.equal(logs.length, 1);
  assert.equal(logs[0].action, "STATUS_CHANGE");
  assert.equal(logs[0].oldStatus, "DRAFT");
  assert.equal(logs[0].newStatus, "SUBMITTED");
  assert.equal(logs[0].actorId, student.id);
  assert.equal(logs[0].submissionId, created.body.id);
});

test("a NEED_REVISION submission is sent again with a change note, and keeps the admin's note", async () => {
  const student = await createUser();
  const submission = await createSubmission(student, "NEED_REVISION");
  const firstSubmit = new Date("2026-10-01T03:00:00.000Z");
  await prisma.submission.update({
    where: { id: submission.id },
    data: { revisionNote: "Add the signed page.", submittedAt: firstSubmit },
  });
  const { body } = await addFile(student, submission);
  await putFile(body.upload);

  for (const note of [undefined, "   ", "x".repeat(1001)]) {
    const refused = await submit(student, submission.id, { changeNote: note });
    assert.equal(refused.status, 400);
    assert.equal(refused.body.error.code, "VALIDATION_ERROR");
    assert.ok(refused.body.error.details.changeNote);
  }

  const res = await submit(student, submission.id, { changeNote: "  Added the signed approval page.  " });

  assert.equal(res.status, 200);
  assert.equal(res.body.status, "SUBMITTED");
  assert.equal(res.body.revisionNote, "Add the signed page.");
  assert.equal(res.body.changeNote, "Added the signed approval page.");
  assert.equal(res.body.submittedAt, firstSubmit.toISOString(), "a resubmit keeps the first submit time");
  const log = await prisma.auditLog.findFirst({ where: { submissionId: submission.id, action: "STATUS_CHANGE" } });
  assert.equal(log.oldStatus, "NEED_REVISION");
  assert.deepEqual(log.details, { changeNote: "Added the signed approval page." });
});

test("submitting with two PDFs gets 400: replace the old one instead", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);
  for (const fileName of ["thesis.pdf", "thesis-v2.pdf"]) {
    const { body } = await addFile(student, submission, { ...PDF_FILE, fileName });
    await putFile(body.upload);
  }

  const res = await submit(student, submission.id);

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
  assert.match(res.body.error.message, /only one PDF/i);
  assert.equal((await prisma.submission.findUnique({ where: { id: submission.id } })).status, "DRAFT");
});

// Submission yang dikembalikan untuk revisi, dengan PDF pertamanya ada di MinIO dan sudah dicek.
async function createRevision(student) {
  const submission = await createSubmission(student);
  const { body } = await addFile(student, submission);
  await putFile(body.upload);
  await submit(student, submission.id);
  await prisma.submission.update({ where: { id: submission.id }, data: { status: "NEED_REVISION" } });
  return { submission, oldFile: await prisma.artifactFile.findUnique({ where: { id: body.file.id } }) };
}
const replace = (student, submissionId, oldFileId, newFileId) =>
  post(student, `/submissions/${submissionId}/files/${oldFileId}/replace`, { newFileId });

test("during a revision the new PDF replaces the old one, and the swap is logged", async () => {
  const student = await createUser();
  const { submission, oldFile } = await createRevision(student);
  const { body } = await addFile(student, submission, { ...PDF_FILE, fileName: "thesis-v2.pdf" });
  await putFile(body.upload, await makePdf(2));

  const res = await replace(student, submission.id, oldFile.id, body.file.id);

  assert.equal(res.status, 200);
  assert.equal(res.body.status, "NEED_REVISION");
  assert.deepEqual(res.body.files.map((file) => file.fileName), ["thesis-v2.pdf"]);
  const newChecksum = res.body.files[0].checksum;
  assert.match(newChecksum, /^[0-9a-f]{64}$/);
  assert.equal(await storage.getFileSize(oldFile.storageKey), null);

  const log = await prisma.auditLog.findFirst({ where: { action: "FILE_REPLACED" } });
  assert.equal(log.actorId, student.id);
  assert.deepEqual(log.details, {
    old: { fileName: "thesis.pdf", checksum: PDF_SHA256 },
    new: { fileName: "thesis-v2.pdf", checksum: newChecksum },
  });

  // Mengganti file itu opsional. Yang dibutuhkan resubmit adalah change note.
  const resubmit = await submit(student, submission.id, { changeNote: "Uploaded the full PDF." });
  assert.equal(resubmit.status, 200);
});

test("a replacement PDF over 30 MB gets 413 and is deleted; the old PDF stays", async () => {
  const student = await createUser();
  const { submission, oldFile } = await createRevision(student);
  const { body } = await addFile(student, submission, { ...PDF_FILE, fileName: "thesis-v2.pdf" });
  const { storageKey } = await prisma.artifactFile.findUnique({ where: { id: body.file.id } });
  await putFile(body.upload, Buffer.alloc(31 * MB));

  const res = await replace(student, submission.id, oldFile.id, body.file.id);

  assert.equal(res.status, 413);
  assert.equal(res.body.error.message, "The thesis PDF can be at most 30 MB.");
  assert.equal(await storage.getFileSize(storageKey), null);
  const files = await prisma.artifactFile.findMany();
  assert.deepEqual(files.map((file) => file.id), [oldFile.id]);
  assert.equal(await storage.getFileSize(oldFile.storageKey), TEST_PDF.length);
});

test("a replacement that isn't a real PDF gets 400 INVALID_PDF and is deleted; the old PDF stays", async () => {
  const student = await createUser();
  const { submission, oldFile } = await createRevision(student);
  const { body } = await addFile(student, submission, { ...PDF_FILE, fileName: "thesis-v2.pdf" });
  const { storageKey } = await prisma.artifactFile.findUnique({ where: { id: body.file.id } });
  await putFile(body.upload, "%PDF-1.4 not really a PDF");

  const res = await replace(student, submission.id, oldFile.id, body.file.id);

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_PDF");
  assert.equal(await storage.getFileSize(storageKey), null);
  const files = await prisma.artifactFile.findMany();
  assert.deepEqual(files.map((file) => file.id), [oldFile.id]);
  assert.equal(await storage.getFileSize(oldFile.storageKey), TEST_PDF.length);
});

test("replacing needs the owner and NEED_REVISION", async () => {
  const owner = await createUser();
  const other = await createUser();
  const { submission, oldFile } = await createRevision(owner);
  const { body } = await addFile(owner, submission, { ...PDF_FILE, fileName: "thesis-v2.pdf" });
  await putFile(body.upload);

  assert.equal((await replace(other, submission.id, oldFile.id, body.file.id)).status, 403);
  const noToken = await request(app).post(`/submissions/${submission.id}/files/${oldFile.id}/replace`);
  assert.equal(noToken.status, 401);

  await prisma.submission.update({ where: { id: submission.id }, data: { status: "SUBMITTED" } });
  const wrongState = await replace(owner, submission.id, oldFile.id, body.file.id);
  assert.equal(wrongState.status, 409);
  assert.equal(wrongState.body.error.code, "INVALID_STATE");
  assert.equal(await prisma.artifactFile.count(), 2);
});

test("submitting twice gets 409 INVALID_STATE", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);
  const { body } = await addFile(student, submission);
  await putFile(body.upload);
  await submit(student, submission.id);

  const res = await submit(student, submission.id);

  assert.equal(res.status, 409);
  assert.equal(res.body.error.code, "INVALID_STATE");
});

test("submitting with no DOCUMENT gets 400", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);
  const { body } = await addFile(student, submission, { ...PDF_FILE, kind: "OTHER" });
  await putFile(body.upload);

  const res = await submit(student, submission.id);

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "VALIDATION_ERROR");
  assert.equal((await prisma.submission.findUnique({ where: { id: submission.id } })).status, "DRAFT");
});

test("a file that never reached MinIO gets 400 FILE_NOT_UPLOADED naming it", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);
  const { body } = await addFile(student, submission);

  const res = await submit(student, submission.id);

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "FILE_NOT_UPLOADED");
  assert.deepEqual(res.body.error.details, { fileIds: [body.file.id] });
});

test("a real PDF over 30 MB gets 413 at submit and is deleted", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);
  const { body } = await addFile(student, submission);
  const { storageKey } = await prisma.artifactFile.findUnique({ where: { id: body.file.id } });
  await putFile(body.upload, Buffer.alloc(31 * MB));

  const res = await submit(student, submission.id);

  assert.equal(res.status, 413);
  assert.equal(res.body.error.code, "FILE_TOO_LARGE");
  assert.equal(res.body.error.message, "The thesis PDF can be at most 30 MB.");
  assert.equal(await storage.getFileSize(storageKey), null);
  assert.equal(await prisma.artifactFile.count(), 0);
  assert.equal((await prisma.submission.findUnique({ where: { id: submission.id } })).status, "DRAFT");
});

test("a fake .pdf gets 400 INVALID_PDF at submit and is deleted", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);
  const { body } = await addFile(student, submission);
  const { storageKey } = await prisma.artifactFile.findUnique({ where: { id: body.file.id } });
  await putFile(body.upload, "hello world");

  const res = await submit(student, submission.id);

  assert.equal(res.status, 400);
  assert.equal(res.body.error.code, "INVALID_PDF");
  assert.match(res.body.error.message, /can't be opened/);
  assert.equal(await storage.getFileSize(storageKey), null);
  assert.equal(await prisma.artifactFile.count(), 0);
  assert.equal((await prisma.submission.findUnique({ where: { id: submission.id } })).status, "DRAFT");
});

test("a real 31 MB dataset is accepted at submit", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);
  const pdf = await addFile(student, submission);
  await putFile(pdf.body.upload);
  const dataset = await addFile(student, submission, { ...DATASET_FILE, sizeBytes: 31 * MB });
  await putFile(dataset.body.upload, Buffer.alloc(31 * MB));

  const res = await submit(student, submission.id);

  assert.equal(res.status, 200);
  assert.equal(res.body.status, "SUBMITTED");
  assert.equal(res.body.files.find((file) => file.kind === "DATASET").sizeBytes, 31 * MB);
});

test("a real dataset over 100 MB gets 413 at submit and is deleted", async () => {
  const student = await createUser();
  const submission = await createSubmission(student);
  const pdf = await addFile(student, submission);
  await putFile(pdf.body.upload);
  const dataset = await addFile(student, submission, DATASET_FILE);
  const { storageKey } = await prisma.artifactFile.findUnique({ where: { id: dataset.body.file.id } });
  await putFile(dataset.body.upload, Buffer.alloc(100 * MB + 1));

  const res = await submit(student, submission.id);

  assert.equal(res.status, 413);
  assert.equal(res.body.error.message, "A DATASET file can be at most 100 MB.");
  assert.equal(await storage.getFileSize(storageKey), null);
  assert.equal(await prisma.artifactFile.count(), 1);
  assert.equal((await prisma.submission.findUnique({ where: { id: submission.id } })).status, "DRAFT");
});

test("submitting needs the owner", async () => {
  const owner = await createUser();
  const other = await createUser();
  const submission = await createSubmission(owner);

  const notOwner = await submit(other, submission.id);
  const noToken = await request(app).post(`/submissions/${submission.id}/submit`);

  assert.equal(notOwner.status, 403);
  assert.equal(noToken.status, 401);
});

test("deleting needs the owner, and a file of this submission", async () => {
  const owner = await createUser();
  const other = await createUser();
  const submission = await createSubmission(owner);
  const otherSubmission = await createSubmission(owner);
  const { body } = await addFile(owner, submission);

  const notOwner = await deleteFile(other, submission.id, body.file.id);
  const wrongSubmission = await deleteFile(owner, otherSubmission.id, body.file.id);
  const noToken = await request(app).delete(`/submissions/${submission.id}/files/${body.file.id}`);

  assert.equal(notOwner.status, 403);
  assert.equal(wrongSubmission.status, 404);
  assert.equal(noToken.status, 401);
  assert.equal(await prisma.artifactFile.count(), 1);
});
