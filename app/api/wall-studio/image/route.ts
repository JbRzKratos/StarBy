import { NextResponse } from 'next/server';

const MAX_IMAGE_BYTES = 16 * 1024 * 1024;

export async function GET(request: Request) {
  const source = new URL(request.url).searchParams.get('src');
  if (!source) return new NextResponse('Missing image', { status: 400 });
  try {
    const url = new URL(source);
    const allowedOrigins = new Set([
      'https://pub-911817f7f441483a9ef72eecab9dbf49.r2.dev',
      ...(process.env.NEXT_PUBLIC_R2_PUBLIC_URL
        ? [new URL(process.env.NEXT_PUBLIC_R2_PUBLIC_URL).origin]
        : []),
    ]);
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      !allowedOrigins.has(url.origin)
    ) {
      return new NextResponse('Unsupported image source', { status: 400 });
    }
    const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(15000) });
    const contentType = response.headers.get('content-type')?.split(';')[0] || '';
    if (
      !response.ok ||
      !['image/jpeg', 'image/png', 'image/webp', 'image/avif'].includes(contentType)
    ) {
      return new NextResponse('Image unavailable', { status: 502 });
    }
    if (Number(response.headers.get('content-length')) > MAX_IMAGE_BYTES) {
      await response.body?.cancel();
      return new NextResponse('Image too large', { status: 413 });
    }
    // Bound streamed responses too, rather than trusting the upstream Content-Length.
    const reader = response.body?.getReader();
    if (!reader) return new NextResponse('Empty image', { status: 502 });
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_IMAGE_BYTES) {
        await reader.cancel();
        return new NextResponse('Image too large', { status: 413 });
      }
      chunks.push(value);
    }
    return new NextResponse(Buffer.concat(chunks), {
      headers: {
        'Content-Type': contentType,
        // Poster derivatives are public and versioned in R2. Let Vercel's edge
        // share one copy between visitors instead of re-streaming the file
        // through this function for every Wall Studio session.
        'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=604800',
        'CDN-Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
        'Vercel-CDN-Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=604800',
        'X-Content-Type-Options': 'nosniff',
      },
    });
  } catch {
    return new NextResponse('Image unavailable', { status: 502 });
  }
}
