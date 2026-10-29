const { S3Client, PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

const s3Client = new S3Client({
  region: "us-east-1",
  credentials: {
    accessKeyId: process.env.MINIO_ACCESS_KEY || "admin",
    secretAccessKey: process.env.MINIO_SECRET_KEY || "password123",
  },
  endpoint: process.env.MINIO_ENDPOINT || "http://localhost:9000",
  forcePathStyle: true,
});

const BUCKET_NAME = "ta-artifacts";

const getUploadPresignedUrl = async (fileName, fileType) => {
  const command = new PutObjectCommand({
    Bucket: BUCKET_NAME,
    Key: fileName,
    ContentType: fileType,
  });
  return await getSignedUrl(s3Client, command, { expiresIn: 3600 });
};

const getDownloadPresignedUrl = async (fileKey) => {
  const command = new GetObjectCommand({ Bucket: BUCKET_NAME, Key: fileKey });
  return await getSignedUrl(s3Client, command, { expiresIn: 3600 }); 
};

module.exports = { getUploadPresignedUrl, getDownloadPresignedUrl }; 