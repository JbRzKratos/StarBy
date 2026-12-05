import fs from 'fs';
import path from 'path';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import dotenv from 'dotenv';
import { prisma } from '../lib/prisma';

dotenv.config();

const ACCOUNT_ID = process.env.R2_ACCOUNT_ID;
const ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const SECRET_KEY = process.env.R2_SECRET_ACCESS_KEY;
const BUCKET = process.env.R2_BUCKET_NAME || 'fregorostudios';
const ENDPOINT = process.env.R2_ENDPOINT || `https://${ACCOUNT_ID}.r2.cloudflarestorage.com`;
const PUBLIC_BASE = process.env.NEXT_PUBLIC_R2_PUBLIC_URL || `https://pub-${ACCOUNT_ID}.r2.dev`;

const client = new S3Client({
  region: 'auto',
  endpoint: ENDPOINT,
  credentials: {
    accessKeyId: ACCESS_KEY_ID!,
    secretAccessKey: SECRET_KEY!,
  },
});

const filesToUpload = [
  {
    localFile: 'public/images/split-posters/stepped-5-split-poster.webp',
    r2Key: 'posters/stepped-5-split-poster.webp',
    slug: 'stepped-5-split-poster',
  },
  {
    localFile: 'public/images/split-posters/stepped-3-split-poster.webp',
    r2Key: 'posters/stepped-3-split-poster.webp',
    slug: 'stepped-3-split-poster',
  },
  {
    localFile: 'public/images/split-posters/grid-matrix-split-poster.webp',
    r2Key: 'posters/grid-matrix-split-poster.webp',
    slug: 'grid-matrix-split-poster',
  },
  {
    localFile: 'public/images/split-posters/classic-horizon-split-poster.webp',
    r2Key: 'posters/classic-horizon-split-poster.webp',
    slug: 'classic-horizon-split-poster',
  },
];

async function main() {
  for (const item of filesToUpload) {
    const fileBytes = fs.readFileSync(item.localFile);
    console.log(`Uploading ${item.localFile} to R2 (${item.r2Key})...`);
    await client.send(
      new PutObjectCommand({
        Bucket: BUCKET,
        Key: item.r2Key,
        Body: fileBytes,
        ContentType: 'image/webp',
        CacheControl: 'public, max-age=31536000',
      })
    );
    const publicUrl = `${PUBLIC_BASE}/${item.r2Key}`;
    console.log(`Uploaded! Public URL: ${publicUrl}`);

    // Update database variants for this product
    console.log(`Updating database variants for ${item.slug}...`);
    const product = await prisma.product.findUnique({
      where: { slug: item.slug },
      include: { variants: true },
    });

    if (product) {
      for (const variant of product.variants) {
        await prisma.productVariant.update({
          where: { id: variant.id },
          data: {
            images: [publicUrl],
          },
        });
      }
      console.log(`Updated ${product.variants.length} variants for ${product.name}`);
    } else {
      console.warn(`Product ${item.slug} not found in DB!`);
    }
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
