const crypto = require("node:crypto");
const { test, before, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const { PutObjectCommand } = require("@aws-sdk/client-s3");
const request = require("supertest");
const { prisma, resetDb, createUser } = require("./helpers");
const app = require("../src/app");
const storage = require("../src/services/storage");
const { signToken } = require("../src/services/token");
const { generateConfirmationCode } = require("../src/services/confirmation-code");

const CONTENT = "hello world";

const get = (user, path) => {
  const req = request(app).get(path);
  return user ? req.set("Authorization", `Bearer ${signToken(user).token}`) : req;
};
const staff = (role) => createUser({ role, studentNumber: null, programme: null });

// A submission with one file; VERIFIED ones get a code, verified at verifiedAt.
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
// Puts the file in MinIO for real, so the download link can be opened.
const storeFile = (file) =>
  storage.client.send(
    new PutObjectCommand({ Bucket: process.env.MINIO_BUCKET, Key: file.storageKey, Body: CONTENT }),
  );
const ids = (res) => res.body.items.map((item) => item.id).sort();
const downloadPath = (artifact, file = artifact.files[0]) => `/artifacts/${artifact.id}/files/${file.id}/download`;

before(() => storage.ensureBucket());
beforeEach(resetDb);
after(() => prisma.$disconnect());

test("the list shows only verified artifacts the caller may see", async () => {
  const owner = await createUser();
  const other = await createUser();
  const admin = await staff("ADMIN");
  const pub = await createArtifact(owner, { accessPolicy: "PUBLIC" });
  const internal = await createArtifact(owner, { accessPolicy: "INTERNAL" });
  const priv = await createArtifact(owner, { accessPolicy: "PRIVATE" });
  await createArtifact(owner, { status: "SUBMITTED" });
  await createArtifact(owner, { status: "REVOKED" });

  const visitor = await get(null, "/artifacts");
  assert.equal(visitor.status, 200);
  assert.deepEqual(ids(visitor), [pub.id, internal.id].sort());
  assert.equal(visitor.body.total, 2);
  assert.deepEqual(ids(await get(other, "/artifacts")), [pub.id, internal.id].sort());
  assert.deepEqual(ids(await get(owner, "/artifacts")), [pub.id, internal.id, priv.id].sort());
  assert.deepEqual(ids(await get(admin, "/artifacts")), [pub.id, internal.id, priv.id].sort());

  const item = visitor.body.items.find((candidate) => candidate.id === internal.id);
  assert.deepEqual(item.student, { name: owner.name, programme: owner.programme });
  assert.ok(item.verifiedAt);
  assert.equal(item.files.length, 1);
  assert.equal(item.canDownload, false);
  assert.equal(item.downloadBlockedReason, "LOGIN_REQUIRED");
  assert.equal(item.confirmationCode, undefined);
  assert.equal(item.status, undefined);

  const loggedIn = (await get(other, "/artifacts")).body.items.find((candidate) => candidate.id === internal.id);
  assert.equal(loggedIn.canDownload, true);
  assert.equal(loggedIn.downloadBlockedReason, null);
});

test("the list searches, filters by year, sorts and comes in pages", async () => {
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

  const titles = async (query) => (await get(null, `/artifacts?${query}`)).body.items.map((item) => item.title);
  assert.deepEqual(await titles(""), ["Accessible Wayfinding", "Climate Data Exploration"]);
  assert.deepEqual(await titles("sort=title"), ["Accessible Wayfinding", "Climate Data Exploration"]);
  assert.deepEqual(await titles("q=CLIMATE"), ["Climate Data Exploration"]);
  assert.deepEqual(await titles("q=navigation"), ["Accessible Wayfinding"]);
  assert.deepEqual(await titles("q=hartati"), ["Accessible Wayfinding"]);
  assert.deepEqual(await titles("q=maya"), ["Climate Data Exploration"]);
  assert.deepEqual(await titles("q=low vision"), ["Accessible Wayfinding"]);
  assert.deepEqual(await titles("year=2025"), ["Climate Data Exploration"]);

  const secondPage = await get(null, "/artifacts?page=2&pageSize=1");
  assert.deepEqual(ids(secondPage), [older.id]);
  assert.equal(secondPage.body.total, 2);
  assert.notEqual(newer.id, older.id);

  for (const query of ["year=abc", "sort=oldest", "page=0", "pageSize=101"]) {
    const res = await get(null, `/artifacts?${query}`);
    assert.equal(res.status, 400, query);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  }
});

test("the detail follows the same rules, and hidden artifacts are 404", async () => {
  const owner = await createUser();
  const other = await createUser();
  const internal = await createArtifact(owner, { accessPolicy: "INTERNAL" });
  const priv = await createArtifact(owner, { accessPolicy: "PRIVATE" });
  const inReview = await createArtifact(owner, { status: "SUBMITTED" });

  const res = await get(null, `/artifacts/${internal.id}`);
  assert.equal(res.status, 200);
  assert.equal(res.body.id, internal.id);
  assert.equal(res.body.canDownload, false);
  assert.equal(res.body.downloadBlockedReason, "LOGIN_REQUIRED");

  assert.equal((await get(owner, `/artifacts/${priv.id}`)).status, 200);
  for (const [user, id] of [[null, priv.id], [other, priv.id], [owner, inReview.id], [null, "no-such-id"]]) {
    const hidden = await get(user, `/artifacts/${id}`);
    assert.equal(hidden.status, 404);
    assert.equal(hidden.body.error.code, "NOT_FOUND");
  }
});

test("a visitor downloads a PUBLIC file through a link that saves it under its name", async () => {
  const artifact = await createArtifact(await createUser(), { accessPolicy: "PUBLIC" });
  await storeFile(artifact.files[0]);

  const res = await get(null, downloadPath(artifact));

  assert.equal(res.status, 200);
  assert.equal(res.body.fileName, "thesis.pdf");
  assert.ok(new Date(res.body.expiresAt) > new Date());
  const file = await fetch(res.body.url);
  assert.equal(file.status, 200);
  assert.equal(await file.text(), CONTENT);
  assert.match(file.headers.get("content-disposition"), /attachment.*thesis\.pdf/);
});

test("downloads follow the access policy", async () => {
  const owner = await createUser();
  const other = await createUser();
  const internal = await createArtifact(owner, { accessPolicy: "INTERNAL" });
  const priv = await createArtifact(owner, { accessPolicy: "PRIVATE" });
  const inReview = await createArtifact(owner, { status: "SUBMITTED" });

  const visitor = await get(null, downloadPath(internal));
  assert.equal(visitor.status, 401);
  assert.equal(visitor.body.error.code, "UNAUTHENTICATED");
  assert.equal((await get(other, downloadPath(internal))).status, 200);

  assert.equal((await get(owner, downloadPath(priv))).status, 200);
  assert.equal((await get(other, downloadPath(priv))).status, 404);
  assert.equal((await get(owner, downloadPath(inReview))).status, 404);
  assert.equal((await get(owner, downloadPath(internal, priv.files[0]))).status, 404);
});

test("an invalid token is refused even on the public routes", async () => {
  const res = await request(app).get("/artifacts").set("Authorization", "Bearer not-a-token");
  assert.equal(res.status, 401);
  assert.equal(res.body.error.code, "UNAUTHENTICATED");
});

test("the owner and an admin download a submission's files in any state", async () => {
  const owner = await createUser();
  const other = await createUser();
  const admin = await staff("ADMIN");
  const faculty = await staff("FACULTY_ADMIN");
  const draft = await createArtifact(owner, { status: "DRAFT" });
  await storeFile(draft.files[0]);
  const path = `/submissions/${draft.id}/files/${draft.files[0].id}/download`;

  const res = await get(owner, path);
  assert.equal(res.status, 200);
  assert.equal(res.body.fileName, "thesis.pdf");
  assert.equal(await (await fetch(res.body.url)).text(), CONTENT);

  assert.equal((await get(admin, path)).status, 200);
  assert.equal((await get(other, path)).status, 403);
  assert.equal((await get(faculty, path)).status, 403);
  assert.equal((await get(owner, `/submissions/${draft.id}/files/no-such-file/download`)).status, 404);
  assert.equal((await get(null, path)).status, 401);
});
