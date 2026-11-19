const { test, before } = require("node:test");
const assert = require("node:assert/strict");
const { PutObjectCommand } = require("@aws-sdk/client-s3");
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
