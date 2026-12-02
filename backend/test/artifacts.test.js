const crypto = require("node:crypto");
const { test, before, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const { PutObjectCommand } = require("@aws-sdk/client-s3");
const { PDFDocument } = require("pdf-lib");
const request = require("supertest");
const { prisma, resetDb, createUser, TEST_PDF, makePdf, pdfText } = require("./helpers");
const app = require("../src/app");
const storage = require("../src/services/storage");
const { signToken } = require("../src/services/token");
const { generateConfirmationCode } = require("../src/services/confirmation-code");

const CONTENT = TEST_PDF;
const sha256 = (bytes) => crypto.createHash("sha256").update(bytes).digest("hex");

// Membaca jawaban juga sebagai byte mentah, supaya PDF yang di-stream bisa dibandingkan.
const get = (user, path) => {
  const req = request(app)
    .get(path)
    .buffer(true)
    .parse((res, done) => {
      const chunks = [];
      res.on("data", (chunk) => chunks.push(chunk));
      res.on("end", () => {
        const bytes = Buffer.concat(chunks);
        const isJson = (res.headers["content-type"] ?? "").includes("json");
        done(null, isJson ? JSON.parse(bytes.toString()) : bytes);
      });
    });
  return user ? req.set("Authorization", `Bearer ${signToken(user).token}`) : req;
};
const staff = (role) => createUser({ role, studentNumber: null, programme: null });

// Submission dengan satu file. Yang VERIFIED dapat kode, dan waktu verifikasinya verifiedAt.
async function createArtifact(student, { verifiedAt = new Date(), status = "VERIFIED", ...fields } = {}) {
  const id = crypto.randomUUID();
  return prisma.submission.create({
    data: {
      id,
      title: "A thesis",
      year: 2026,
      advisor: "Dr. Budi",
      accessPolicy: "PUBLIC",
      status,
      studentId: student.id,
      ...fields,
      ...(status === "VERIFIED" && { code: { create: { code: generateConfirmationCode(), createdAt: verifiedAt } } }),
      files: {
        create: {
          kind: "DOCUMENT",
          fileName: "thesis.pdf",
          mimeType: "application/pdf",
          sizeBytes: CONTENT.length,
          storageKey: `submissions/${id}/${crypto.randomUUID()}-thesis.pdf`,
        },
      },
    },
    include: { files: true },
  });
}
// Menaruh file di MinIO sungguhan, supaya bisa di-stream.
const storeFile = (file, body = CONTENT) =>
  storage.client.send(new PutObjectCommand({ Bucket: process.env.MINIO_BUCKET, Key: file.storageKey, Body: body }));
const addDataset = (artifact) =>
  prisma.artifactFile.create({
    data: {
      submissionId: artifact.id,
      kind: "DATASET",
      fileName: "data.csv",
      mimeType: "text/csv",
      sizeBytes: CONTENT.length,
      storageKey: `submissions/${artifact.id}/${crypto.randomUUID()}-data.csv`,
    },
  });
const ids = (res) => res.body.items.map((item) => item.id).sort();
const viewPath = (artifact, file = artifact.files[0]) => `/artifacts/${artifact.id}/files/${file.id}/view`;

before(() => storage.ensureBucket());
beforeEach(resetDb);
after(() => prisma.$disconnect());

test("every repository route needs a login", async () => {
  const artifact = await createArtifact(await createUser());
  for (const path of ["/artifacts", `/artifacts/${artifact.id}`, viewPath(artifact)]) {
    const res = await get(null, path);
    assert.equal(res.status, 401, path);
    assert.equal(res.body.error.code, "UNAUTHENTICATED");
  }
  const badToken = await request(app).get("/artifacts").set("Authorization", "Bearer not-a-token");
  assert.equal(badToken.status, 401);
});

test("the list shows only verified artifacts the caller may see", async () => {
  const owner = await createUser();
  const other = await createUser();
  const admin = await staff("ADMIN");
  const faculty = await staff("FACULTY_ADMIN");
  const pub = await createArtifact(owner, { accessPolicy: "PUBLIC" });
  const internal = await createArtifact(owner, { accessPolicy: "INTERNAL" });
  const priv = await createArtifact(owner, { accessPolicy: "PRIVATE" });
  await createArtifact(owner, { status: "SUBMITTED" });
  await createArtifact(owner, { status: "REVOKED" });

  const res = await get(other, "/artifacts");
  assert.equal(res.status, 200);
  assert.deepEqual(ids(res), [pub.id, internal.id].sort());
  assert.equal(res.body.total, 2);
  assert.deepEqual(ids(await get(faculty, "/artifacts")), [pub.id, internal.id].sort());
  assert.deepEqual(ids(await get(owner, "/artifacts")), [pub.id, internal.id, priv.id].sort());
  assert.deepEqual(ids(await get(admin, "/artifacts")), [pub.id, internal.id, priv.id].sort());

  const item = res.body.items.find((candidate) => candidate.id === internal.id);
  assert.deepEqual(item.student, { name: owner.name, programme: owner.programme });
  assert.ok(item.verifiedAt);
  assert.equal(item.files.length, 1);
  assert.equal(item.canDownload, undefined);
  assert.equal(item.confirmationCode, undefined);
  assert.equal(item.status, undefined);
});

test("the list searches, filters by year, sorts and comes in pages", async () => {
  const reader = await createUser();
  const maya = await createUser({ name: "Maya Chen" });
  const older = await createArtifact(maya, {
    title: "Climate Data Exploration",
    year: 2025,
    verifiedAt: new Date("2026-01-01"),
  });
  const newer = await createArtifact(await createUser(), {
    title: "Accessible Wayfinding",
    abstract: "Indoor navigation for visitors.",
    keywords: ["accessibility", "low vision"],
    advisor: "Dr. Sri Hartati",
    verifiedAt: new Date("2026-06-01"),
  });

  const titles = async (query) => (await get(reader, `/artifacts?${query}`)).body.items.map((item) => item.title);
  assert.deepEqual(await titles(""), ["Accessible Wayfinding", "Climate Data Exploration"]);
  assert.deepEqual(await titles("sort=title"), ["Accessible Wayfinding", "Climate Data Exploration"]);
  assert.deepEqual(await titles("q=CLIMATE"), ["Climate Data Exploration"]);
  assert.deepEqual(await titles("q=navigation"), ["Accessible Wayfinding"]);
  assert.deepEqual(await titles("q=hartati"), ["Accessible Wayfinding"]);
  assert.deepEqual(await titles("q=maya"), ["Climate Data Exploration"]);
  assert.deepEqual(await titles("q=low vision"), ["Accessible Wayfinding"]);
  assert.deepEqual(await titles("year=2025"), ["Climate Data Exploration"]);

  const secondPage = await get(reader, "/artifacts?page=2&pageSize=1");
  assert.deepEqual(ids(secondPage), [older.id]);
  assert.equal(secondPage.body.total, 2);
  assert.notEqual(newer.id, older.id);

  for (const query of ["year=abc", "sort=oldest", "page=0", "pageSize=101"]) {
    const res = await get(reader, `/artifacts?${query}`);
    assert.equal(res.status, 400, query);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  }
});

test("the detail follows the same rules, and hidden artifacts are 404", async () => {
  const owner = await createUser();
  const other = await createUser();
  const faculty = await staff("FACULTY_ADMIN");
  const internal = await createArtifact(owner, { accessPolicy: "INTERNAL" });
  const priv = await createArtifact(owner, { accessPolicy: "PRIVATE" });
  const inReview = await createArtifact(owner, { status: "SUBMITTED" });

  const res = await get(faculty, `/artifacts/${internal.id}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.id, internal.id);

  assert.equal((await get(owner, `/artifacts/${priv.id}`)).status, 200);
  for (const [user, id] of [[faculty, priv.id], [other, priv.id], [owner, inReview.id], [other, "no-such-id"]]) {
    const hidden = await get(user, `/artifacts/${id}`);
    assert.equal(hidden.status, 404);
    assert.equal(hidden.body.error.code, "NOT_FOUND");
  }
});

test("a logged-in user views the thesis PDF inline, watermarked, with no link to MinIO", async () => {
  const artifact = await createArtifact(await createUser(), { accessPolicy: "INTERNAL" });
  const original = await makePdf(3);
  await storeFile(artifact.files[0], original);
  const faculty = await staff("FACULTY_ADMIN");

  const res = await get(faculty, viewPath(artifact));

  assert.equal(res.status, 200);
  assert.equal(res.headers["content-type"], "application/pdf");
  assert.match(res.headers["content-disposition"], /^inline.*thesis\.pdf/);
  assert.equal(res.headers["cache-control"], "no-store");
  assert.equal(Number(res.headers["content-length"]), res.body.length);

  // Halamannya sama, dan setiap halaman mendapat watermark.
  assert.notDeepEqual(res.body, original);
  assert.equal((await PDFDocument.load(res.body)).getPageCount(), 3);
  const text = pdfText(res.body);
  assert.equal(text.split("DIKE UGM · Repository Artefak TA").length - 1, 3);
  assert.equal(text.split(faculty.email).length - 1, 3);
  assert.match(text, /\d{1,2} [A-Z][a-z]{2} \d{4} \d{2}:\d{2} WIB/);

  // File di MinIO tidak diubah.
  assert.equal(await storage.getFileChecksum(artifact.files[0].storageKey), sha256(original));
});

test("a stored PDF that can't be opened gets 422 INVALID_PDF, never the file without a watermark", async () => {
  const owner = await createUser();
  const artifact = await createArtifact(owner);
  await storeFile(artifact.files[0], "hello world");

  for (const path of [viewPath(artifact), `/submissions/${artifact.id}/files/${artifact.files[0].id}/view`]) {
    const res = await get(owner, path);
    assert.equal(res.status, 422);
    assert.equal(res.body.error.code, "INVALID_PDF");
    assert.equal(res.body.error.message, "This PDF can't be shown. Ask the student to upload it again.");
  }
});

test("viewing follows the access policy, and other users can't open datasets", async () => {
  const owner = await createUser();
  const other = await createUser();
  const priv = await createArtifact(owner, { accessPolicy: "PRIVATE" });
  const inReview = await createArtifact(owner, { status: "SUBMITTED" });
  const pub = await createArtifact(owner, { accessPolicy: "PUBLIC" });
  const dataset = await addDataset(pub);
  await storeFile(priv.files[0]);

  assert.equal((await get(owner, viewPath(priv))).status, 200);
  assert.equal((await get(other, viewPath(priv))).status, 404);
  assert.equal((await get(owner, viewPath(inReview))).status, 404);
  assert.equal((await get(owner, viewPath(pub, priv.files[0]))).status, 404);

  const res = await get(other, viewPath(pub, dataset));
  assert.equal(res.status, 403);
  assert.equal(res.body.error.code, "FORBIDDEN");
});

test("the owner and an admin view and download a submission's files in any state", async () => {
  const owner = await createUser();
  const other = await createUser();
  const admin = await staff("ADMIN");
  const faculty = await staff("FACULTY_ADMIN");
  const draft = await createArtifact(owner, { status: "DRAFT" });
  const dataset = await addDataset(draft);
  await storeFile(draft.files[0]);
  await storeFile(dataset);
  const base = `/submissions/${draft.id}/files`;

  const view = await get(admin, `${base}/${draft.files[0].id}/view`);
  assert.equal(view.status, 200);
  assert.equal(view.headers["content-type"], "application/pdf");
  assert.match(view.headers["content-disposition"], /^inline/);
  assert.ok(pdfText(view.body).includes(admin.email));
  assert.equal((await get(owner, `${base}/${dataset.id}/view`)).status, 403);

  for (const user of [owner, admin]) {
    const download = await get(user, `${base}/${dataset.id}/download`);
    assert.equal(download.status, 200);
    assert.match(download.headers["content-disposition"], /^attachment.*data\.csv/);
    assert.equal(download.headers["cache-control"], "no-store");
    assert.deepEqual(download.body, CONTENT); // download: file aslinya, tanpa watermark
  }

  for (const path of [`${base}/${dataset.id}/download`, `${base}/${draft.files[0].id}/view`]) {
    assert.equal((await get(other, path)).status, 403);
    assert.equal((await get(faculty, path)).status, 403);
    assert.equal((await get(null, path)).status, 401);
  }
  assert.equal((await get(owner, `${base}/no-such-file/download`)).status, 404);

  // Baris file-nya ada, tapi upload-nya tidak pernah selesai.
  const notUploaded = await createArtifact(owner, { status: "DRAFT" });
  const missing = await get(owner, `/submissions/${notUploaded.id}/files/${notUploaded.files[0].id}/view`);
  assert.equal(missing.status, 404);
  assert.equal(missing.body.error.code, "NOT_FOUND");
});
