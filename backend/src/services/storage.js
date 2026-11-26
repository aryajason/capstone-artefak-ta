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
const { stampPdf } = require("./pdf");

const UPLOAD_LINK_SECONDS = 600; // 10 menit

function createClient(endpoint) {
  return new S3Client({
    region: "us-east-1",
    endpoint,
    forcePathStyle: true,
    credentials: {
      accessKeyId: process.env.MINIO_ACCESS_KEY,
      secretAccessKey: process.env.MINIO_SECRET_KEY,
    },
    // Tanpa ini, upload link meminta checksum yang tidak dikirim oleh PUT dari browser.
    requestChecksumCalculation: "WHEN_REQUIRED",
  });
}

const client = createClient(process.env.MINIO_ENDPOINT);
// Upload link dibuka oleh browser, dan alamatnya ikut menjadi bagian dari signature.
// Di dalam Docker backend memakai minio:9000, tetapi browser butuh localhost:9000, jadi link ditandatangani
// untuk MINIO_PUBLIC_URL. Di luar Docker keduanya sama.
const linkClient = createClient(process.env.MINIO_PUBLIC_URL || process.env.MINIO_ENDPOINT);

function isNotFound(err) {
  return err.$metadata?.httpStatusCode === 404;
}

// Membuat bucket kalau belum ada, dan menyalakan default encryption: MinIO mengenkripsi setiap file yang
// disimpan (SSE-S3, AES-256) dengan MINIO_KMS_SECRET_KEY, dan mendekripsinya saat dibaca.
// Berjalan setiap kali start; mengaturnya lagi tidak mengubah apa pun.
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

// Ukuran sebenarnya di MinIO, atau null kalau file-nya tidak pernah sampai.
async function getFileSize(key) {
  try {
    const file = await client.send(new HeadObjectCommand({ Bucket: process.env.MINIO_BUCKET, Key: key }));
    return file.ContentLength;
  } catch (err) {
    if (isNotFound(err)) return null;
    throw err;
  }
}

// Membaca file sedikit demi sedikit, supaya file 100 MB tidak ditampung seluruhnya di memori.
async function getFileChecksum(key) {
  const file = await client.send(new GetObjectCommand({ Bucket: process.env.MINIO_BUCKET, Key: key }));
  const hash = crypto.createHash("sha256");
  for await (const chunk of file.Body) hash.update(chunk);
  return hash.digest("hex");
}

async function getObject(key) {
  try {
    return await client.send(new GetObjectCommand({ Bucket: process.env.MINIO_BUCKET, Key: key }));
  } catch (err) {
    // File milik draft yang upload-nya tidak pernah selesai.
    if (isNotFound(err)) throw new AppError(404, "NOT_FOUND", "This file hasn't been uploaded yet.");
    throw err;
  }
}

// Seluruh isi file di memori. Hanya untuk PDF skripsi (paling besar 30 MB), yang harus dibuka oleh pdf-lib.
async function readFile(key) {
  const object = await getObject(key);
  return Buffer.from(await object.Body.transformToByteArray());
}

// Mengirim file dari MinIO lewat backend ke browser untuk disimpan, sedikit demi sedikit, supaya link ke MinIO
// tidak pernah diberikan. no-store: browser tidak menyimpan salinannya.
async function streamFile(res, file) {
  const object = await getObject(file.storageKey);
  res.set({
    "Content-Type": file.mimeType || "application/octet-stream",
    "Content-Length": object.ContentLength,
    "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
    "Cache-Control": "no-store",
  });
  await pipeline(object.Body, res);
}

// Menampilkan PDF skripsi di halaman ("inline"), selalu dengan watermark berisi email yang melihat dan waktunya.
// Yang dikirim adalah salinan; file di MinIO tidak diubah, jadi checksum-nya tetap cocok.
// PDF yang tidak bisa dibuka tidak pernah dikirim tanpa watermark.
async function viewPdf(res, file, viewer) {
  const stamped = await stampPdf(await readFile(file.storageKey), viewer.email, new Date());
  if (!stamped) {
    throw new AppError(422, "INVALID_PDF", "This PDF can't be shown. Ask the student to upload it again.");
  }
  res.set({
    "Content-Type": "application/pdf",
    "Content-Length": stamped.length,
    "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.fileName)}`,
    "Cache-Control": "no-store",
  });
  res.end(stamped);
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
  readFile,
  streamFile,
  viewPdf,
  deleteFile,
};
