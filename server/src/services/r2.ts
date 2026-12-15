import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  ListObjectsV2Command,
  DeleteObjectsCommand,
  type ListObjectsV2CommandOutput,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { appConfig } from '../config/env';
import { db } from '../db';
import { uploadedAssets } from '../db/schema';

let s3Client: S3Client | null = null;

export function isR2Configured(): boolean {
  return Boolean(
    process.env.R2_ACCOUNT_ID &&
      process.env.R2_ACCESS_KEY_ID &&
      process.env.R2_SECRET_ACCESS_KEY &&
      process.env.R2_BUCKET_NAME,
  );
}

export function getR2PublicUrl(objectKey: string): string {
  const base =
    appConfig.r2.publicUrl ||
    process.env.R2_PUBLIC_URL ||
    process.env.PUBLIC_R2_PUBLIC_URL ||
    process.env.NEXT_PUBLIC_R2_PUBLIC_URL ||
    'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev';
  return `${base.replace(/\/+$/, '')}/${objectKey.replace(/^\/+/, '')}`;
}

function getR2Client(): S3Client {
  if (s3Client) return s3Client;

  const accountId = process.env.R2_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

  if (!accountId || !accessKeyId || !secretAccessKey) {
    throw new Error(
      'R2 storage credentials not configured (R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY)',
    );
  }

  s3Client = new S3Client({
    region: 'auto',
    endpoint: process.env.R2_ENDPOINT || `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId,
      secretAccessKey,
    },
  });

  return s3Client;
}

function getBucketName(): string {
  const bucket = process.env.R2_BUCKET_NAME;
  if (!bucket) throw new Error('R2_BUCKET_NAME not configured');
  return bucket;
}

export interface PresignedUploadResult {
  uploadUrl: string;
  objectKey: string;
  expiresIn: number;
}

export async function generatePresignedUploadUrl(
  folderPrefix: string,
  fileName: string,
  contentType: string,
  expiresIn = 180,
): Promise<PresignedUploadResult> {
  const client = getR2Client();
  const bucket = getBucketName();

  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 10);
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').substring(0, 100);
  const objectKey = `designs/${folderPrefix}/${timestamp}_${randomSuffix}_${sanitizedFileName}`;

  const command = new PutObjectCommand({
    Bucket: bucket,
    Key: objectKey,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn });
  return { uploadUrl, objectKey, expiresIn };
}

export async function generatePresignedDownloadUrl(
  objectKey: string,
  expiresIn = 3600,
): Promise<{ downloadUrl: string; expiresIn: number }> {
  const client = getR2Client();
  const bucket = getBucketName();

  const command = new GetObjectCommand({
    Bucket: bucket,
    Key: objectKey,
  });

  const downloadUrl = await getSignedUrl(client, command, { expiresIn });
  return { downloadUrl, expiresIn };
}

export async function uploadBufferToR2(
  buffer: Buffer,
  fileName: string,
  contentType: string,
  prefix = 'checkout',
): Promise<{ objectKey: string; publicUrl: string }> {
  const client = getR2Client();
  const bucket = getBucketName();

  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 10);
  const sanitizedFileName = fileName.replace(/[^a-zA-Z0-9._-]/g, '_').substring(0, 100);
  const objectKey = `designs/${prefix}/${timestamp}_${randomSuffix}_${sanitizedFileName}`;

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: objectKey,
      Body: buffer,
      ContentType: contentType,
    }),
  );

  return { objectKey, publicUrl: getR2PublicUrl(objectKey) };
}

/**
 * Saves an uploaded buffer to R2 if configured, or falls back safely into PGlite `uploaded_assets`.
 */
export async function uploadWithLocalFallback(opts: {
  buffer: Buffer;
  fileName: string;
  mimeType: string;
  sessionId?: string;
  prefix?: string;
}): Promise<{ publicUrl: string; objectKey: string | null; storage: 'r2' | 'local' }> {
  const { buffer, fileName, mimeType, sessionId = 'guest-default', prefix = 'checkout' } = opts;

  if (isR2Configured()) {
    try {
      const { objectKey, publicUrl } = await uploadBufferToR2(buffer, fileName, mimeType, prefix);
      return { publicUrl, objectKey, storage: 'r2' };
    } catch (err) {
      console.warn('[R2] Upload failed, falling back to DB asset storage:', err);
    }
  }

  const assetId = `asset_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const dataUrl = `data:${mimeType};base64,${buffer.toString('base64')}`;
  await db.insert(uploadedAssets).values({
    assetId,
    sessionId,
    fileName,
    mimeType,
    dataUrl,
  });

  return {
    publicUrl: `/api/uploads/${assetId}/raw`,
    objectKey: null,
    storage: 'local',
  };
}

export async function deleteR2Object(objectKey: string): Promise<void> {
  const client = getR2Client();
  const bucket = getBucketName();
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: objectKey }));
}

export async function listR2Objects(prefix?: string) {
  const client = getR2Client();
  const bucket = getBucketName();
  const res = await client.send(new ListObjectsV2Command({ Bucket: bucket, Prefix: prefix }));
  return res.Contents || [];
}

export async function deleteR2Objects(keys: string[]) {
  if (!keys.length) return;
  const client = getR2Client();
  const bucket = getBucketName();
  for (let i = 0; i < keys.length; i += 1000) {
    const chunk = keys.slice(i, i + 1000);
    await client.send(
      new DeleteObjectsCommand({
        Bucket: bucket,
        Delete: { Objects: chunk.map((key) => ({ Key: key })) },
      }),
    );
  }
}

export async function getR2StorageUsage(): Promise<{ totalBytes: number; fileCount: number }> {
  if (!isR2Configured()) return { totalBytes: 0, fileCount: 0 };
  try {
    const client = getR2Client();
    const bucket = getBucketName();
    let totalBytes = 0;
    let fileCount = 0;
    let token: string | undefined;

    do {
      const response: ListObjectsV2CommandOutput = await client.send(
        new ListObjectsV2Command({ Bucket: bucket, ContinuationToken: token }),
      );
      if (response.Contents) {
        for (const item of response.Contents) {
          totalBytes += item.Size || 0;
          fileCount++;
        }
      }
      token = response.NextContinuationToken;
    } while (token);

    return { totalBytes, fileCount };
  } catch (err) {
    console.warn('[R2] Failed calculating usage:', err);
    return { totalBytes: 0, fileCount: 0 };
  }
}
