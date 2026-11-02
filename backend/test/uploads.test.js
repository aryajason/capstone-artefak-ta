const { test, before, beforeEach, after } = require("node:test");
const assert = require("node:assert/strict");
const { HeadBucketCommand, DeleteBucketCommand } = require("@aws-sdk/client-s3");
const { prisma, resetDb } = require("./helpers");
const storage = require("../src/services/storage");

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
