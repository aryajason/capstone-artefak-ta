const crypto = require("node:crypto");
const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { PutObjectCommand, GetBucketEncryptionCommand, HeadObjectCommand } = require("@aws-sdk/client-s3");
require("./helpers");

// Inside Docker the backend reaches MinIO at minio:9000, but the browser uses localhost:9000.
// 127.0.0.1 stands in for the browser's address here: different from MINIO_ENDPOINT, same MinIO.
process.env.MINIO_PUBLIC_URL = "http://127.0.0.1:9000";
const storage = require("../src/services/storage");

const KEY = "submissions/storage-test/link.pdf";

before(async () => {
  await storage.ensureBucket();
  await storage.client.send(new PutObjectCommand({ Bucket: process.env.MINIO_BUCKET, Key: KEY, Body: "hello" }));
});

test("upload links are signed for MINIO_PUBLIC_URL", async () => {
  const uploadUrl = await storage.createUploadUrl(KEY, "application/pdf");
  assert.ok(uploadUrl.startsWith("http://127.0.0.1:9000/"), uploadUrl);
});

test("the bucket encrypts files by default, and a presigned upload is stored encrypted", async () => {
  const Bucket = process.env.MINIO_BUCKET;
  const { ServerSideEncryptionConfiguration } = await storage.client.send(new GetBucketEncryptionCommand({ Bucket }));
  assert.equal(ServerSideEncryptionConfiguration.Rules[0].ApplyServerSideEncryptionByDefault.SSEAlgorithm, "AES256");

  // Uploaded the way the browser does it: a plain PUT to the link, with no encryption headers.
  const key = "submissions/storage-test/encrypted.pdf";
  const put = await fetch(await storage.createUploadUrl(key, "application/pdf"), {
    method: "PUT",
    headers: { "Content-Type": "application/pdf" },
    body: "secret thesis",
  });
  assert.equal(put.status, 200);
  assert.equal(put.headers.get("x-amz-server-side-encryption"), "AES256");

  const head = await storage.client.send(new HeadObjectCommand({ Bucket, Key: key }));
  assert.equal(head.ServerSideEncryption, "AES256");
  // The backend still reads the real content: MinIO decrypts it.
  const sha256 = crypto.createHash("sha256").update("secret thesis").digest("hex");
  assert.equal(await storage.getFileChecksum(key), sha256);
});
