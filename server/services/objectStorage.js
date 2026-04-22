const { S3Client, PutObjectCommand, GetObjectCommand } = require("@aws-sdk/client-s3");
const { getSignedUrl } = require("@aws-sdk/s3-request-presigner");

function getS3Client() {
  const accessKeyId = process.env.AWS_ACCESS_KEY;
  const secretAccessKey = process.env.AWS_SECRET_KEY;
  const region = process.env.AWS_REGION || "us-east-1";

  if (!accessKeyId || !secretAccessKey) {
    throw new Error("AWS_ACCESS_KEY and AWS_SECRET_KEY are required for object storage.");
  }

  const endpoint = process.env.OBJECT_STORAGE_ENDPOINT; // e.g. Cloudflare R2 endpoint

  return new S3Client({
    region,
    endpoint: endpoint || undefined,
    forcePathStyle: !!endpoint, // common for R2/minio
    credentials: { accessKeyId, secretAccessKey },
  });
}

function getBucket() {
  const bucket = process.env.AWS_S3_BUCKET;
  if (!bucket) throw new Error("AWS_S3_BUCKET is required.");
  return bucket;
}

async function putAudioObject({ key, body, contentType }) {
  const client = getS3Client();
  const bucket = getBucket();

  const cmd = new PutObjectCommand({
    Bucket: bucket,
    Key: key,
    Body: body,
    ContentType: contentType || "application/octet-stream",
    // AES-256 at rest (S3 SSE-S3). For R2, this field is ignored; R2 encrypts at rest by default.
    ServerSideEncryption: process.env.OBJECT_STORAGE_ENDPOINT ? undefined : "AES256",
  });

  await client.send(cmd);
  return { key };
}

async function getAudioPresignedUrl({ key, expiresInSeconds = 3600 }) {
  const client = getS3Client();
  const bucket = getBucket();
  const cmd = new GetObjectCommand({ Bucket: bucket, Key: key });
  return await getSignedUrl(client, cmd, { expiresIn: expiresInSeconds });
}

module.exports = { putAudioObject, getAudioPresignedUrl };

