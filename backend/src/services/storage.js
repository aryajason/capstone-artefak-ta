const crypto = require("node:crypto");
const {
  S3Client,
  HeadBucketCommand,
  CreateBucketCommand,
  PutObjectCommand,
  HeadObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

const UPLOAD_LINK_SECONDS = 600; // 10 minutes
const DOWNLOAD_LINK_SECONDS = 600;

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
// Upload and download links are opened by the browser, and the address is part of their signature.
// Inside Docker the backend uses minio:9000 but the browser needs localhost:9000, so links are signed
// for MINIO_PUBLIC_URL. Outside Docker both are the same.
const linkClient = createClient(process.env.MINIO_PUBLIC_URL || process.env.MINIO_ENDPOINT);

function isNotFound(err) {
  return err.$metadata?.httpStatusCode === 404;
}

async function ensureBucket() {
  const Bucket = process.env.MINIO_BUCKET;
  try {
    await client.send(new HeadBucketCommand({ Bucket }));
  } catch (err) {
    if (!isNotFound(err)) throw err;
    await client.send(new CreateBucketCommand({ Bucket }));
  }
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

// What both download endpoints answer. The link makes the browser save the file under its original name.
async function createDownloadLink(file) {
  const command = new GetObjectCommand({
    Bucket: process.env.MINIO_BUCKET,
    Key: file.storageKey,
    ResponseContentDisposition: `attachment; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
  });
  return {
    url: await getSignedUrl(linkClient, command, { expiresIn: DOWNLOAD_LINK_SECONDS }),
    fileName: file.fileName,
    expiresAt: new Date(Date.now() + DOWNLOAD_LINK_SECONDS * 1000),
  };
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
  createDownloadLink,
  deleteFile,
};
