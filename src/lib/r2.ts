import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * Cloudflare R2 access via the S3-compatible API.
 *
 * R2 exposes an S3 endpoint at `https://<account-id>.r2.cloudflarestorage.com`
 * with `region: "auto"`. The client is created lazily so the module can be
 * imported during `next build` without credentials present.
 */
let _client: S3Client | null = null;

function getClient(): S3Client {
  if (!_client) {
    _client = new S3Client({
      region: "auto",
      endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
        secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
      },
    });
  }
  return _client;
}

function bucket(): string {
  const b = process.env.R2_BUCKET;
  if (!b) throw new Error("R2_BUCKET is not configured");
  return b;
}

export async function uploadToR2(
  key: string,
  body: Buffer | Uint8Array,
  contentType?: string,
): Promise<void> {
  await getClient().send(
    new PutObjectCommand({
      Bucket: bucket(),
      Key: key,
      Body: body,
      ContentType: contentType,
    }),
  );
}

export async function deleteFromR2(key: string): Promise<void> {
  await getClient().send(
    new DeleteObjectCommand({ Bucket: bucket(), Key: key }),
  );
}

/**
 * Resolve a browser-usable URL for an object.
 *
 * If `R2_PUBLIC_URL` (public bucket or custom domain) is configured we return a
 * stable public URL; otherwise we mint a short-lived presigned GET URL.
 */
export async function resolveFileUrl(key: string): Promise<string> {
  const base = process.env.R2_PUBLIC_URL?.replace(/\/$/, "");
  if (base) return `${base}/${key}`;

  return getSignedUrl(
    getClient(),
    new GetObjectCommand({ Bucket: bucket(), Key: key }),
    { expiresIn: 60 * 60 }, // 1 hour
  );
}
