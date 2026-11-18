const crypto = require("node:crypto");
const { pipeline } = require("node:stream/promises");
const {
  S3Client,
  HeadBucketCommand,
  CreateBucketCommand,
  PutBucketEncryptionCommand,
  PutObjectCommand,
  HeadObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");
const { AppError } = require("../lib/errors");

const UPLOAD_LINK_SECONDS = 600; // 10 minutes

function createClient(endpoint) {
  return new S3Client({
    region: "us-east-1",
    endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.MINIO_ACCESS_KEY,
      secretAccessKey: process.env.MINIO_SECRET_KEY,
    },
    // Otherwise upload links expect a checksum that the browser's PUT doesn't send.
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
}

// The backend's own connection to MinIO.
const client = createClient(process.env.MINIO_ENDPOINT);
// Upload links are opened by the browser, and the address is part of their signature.
// Inside Docker the backend uses minio:9000 but the browser needs localhost:9000, so links are signed
// for MINIO_PUBLIC_URL. Outside Docker both are the same.
const linkClient = createClient(process.env.MINIO_PUBLIC_URL || process.env.MINIO_ENDPOINT);

function isNotFound(err) {
  return err.$metadata?.httpStatusCode === 404;
}

// Creates the bucket if it's missing, and turns on default encryption: MinIO encrypts every file
// stored in it (SSE-S3, AES-256) with MINIO_KMS_SECRET_KEY, and decrypts it when it's read.
// Runs at every start; setting it again changes nothing.
async function ensureBucket() {
  const Bucket = process.env.MINIO_BUCKET;
  try {
    await client.send(new HeadBucketCommand({ Bucket }));
  } catch (err) {
    if (!isNotFound(err)) throw err;
    await client.send(new CreateBucketCommand({ Bucket }));
  }
  await client.send(
    new PutBucketEncryptionCommand({
      Bucket,
      ServerSideEncryptionConfiguration: {
        Rules: [{ ApplyServerSideEncryptionByDefault: { SSEAlgorithm: "AES256" } }],
      },
    }),
  );
}

function createUploadUrl(key, contentType) {
  const command = new PutObjectCommand({
    Bucket: process.env.MINIO_BUCKET,
    Key: key,
    ContentType: contentType,
  });
  return getSignedUrl(linkClient, command, { expiresIn: UPLOAD_LINK_SECONDS });
}

// The real size in MinIO, or null if the file never arrived.
async function getFileSize(key) {
  try {
    const file = await client.send(new HeadObjectCommand({ Bucket: process.env.MINIO_BUCKET, Key: key }));
    return file.ContentLength;
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

// Reads the file piece by piece, so a 100 MB file isn't held in memory.
async function getFileChecksum(key) {
  const file = await client.send(new GetObjectCommand({ Bucket: process.env.MINIO_BUCKET, Key: key }));
  const hash = crypto.createHash("sha256");
  for await (const chunk of file.Body) hash.update(chunk);
  return hash.digest("hex");
}

// Sends the file from MinIO through the backend to the browser, piece by piece, so no link to MinIO
// is ever given out. "inline" shows a PDF in the page; "attachment" saves the file under its name.
// no-store: the browser doesn't keep a copy.
async function streamFile(res, file, { inline }) {
  let object;
  try {
    object = await client.send(new GetObjectCommand({ Bucket: process.env.MINIO_BUCKET, Key: file.storageKey }));
  } catch (err) {
    // A draft's file whose upload never finished.
    if (isNotFound(err)) throw new AppError(404, "NOT_FOUND", "This file hasn't been uploaded yet.");
    throw err;
  }
  const disposition = inline ? "inline" : "attachment";
  res.set({
    "Content-Type": inline ? "application/pdf" : file.mimeType || "application/octet-stream",
    "Content-Length": object.ContentLength,
    "Content-Disposition": `${disposition}; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
    "Cache-Control": "no-store",
  });
  await pipeline(object.Body, res);
}

function deleteFile(key) {
  return client.send(new DeleteObjectCommand({ Bucket: process.env.MINIO_BUCKET, Key: key }));
}

module.exports = {
  client,
  UPLOAD_LINK_SECONDS,
  ensureBucket,
  createUploadUrl,
  getFileSize,
  getFileChecksum,
  streamFile,
  deleteFile,
};
