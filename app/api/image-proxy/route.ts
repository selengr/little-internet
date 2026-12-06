import { NextRequest, NextResponse } from 'next/server'
import { isProxyableImageHost } from '@/lib/image-proxy'

export const runtime = 'nodejs'

const MAX_BYTES = 12 * 1024 * 1024

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get('url')?.trim()
  if (!raw) {
    return NextResponse.json({ error: 'Missing url' }, { status: 400 })
  }

  let target: URL
  try {
    target = new URL(raw)
  } catch {
    return NextResponse.json({ error: 'Invalid url' }, { status: 400 })
  }

  if (target.protocol !== 'https:' || !isProxyableImageHost(target.hostname)) {
    return NextResponse.json({ error: 'Host not allowed' }, { status: 403 })
  }

  try {
    const upstream = await fetch(target.toString(), {
      headers: { Accept: 'image/*' },
      cache: 'force-cache',
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15_000),
    })

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream ${upstream.status}` },
        { status: 502 },
      )
    }

    const contentLength = Number(upstream.headers.get('content-length') || 0)
    if (contentLength > MAX_BYTES) {
      return NextResponse.json({ error: 'Image too large' }, { status: 413 })
    }

    const contentType = upstream.headers.get('content-type') || 'image/jpeg'
    const body = await upstream.arrayBuffer()
    if (body.byteLength > MAX_BYTES) {
      return NextResponse.json({ error: 'Image too large' }, { status: 413 })
    }

    return new NextResponse(body, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
      },
    })
  } catch {
    return NextResponse.json({ error: 'Fetch failed' }, { status: 502 })
  }
}