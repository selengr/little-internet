import { NextRequest, NextResponse } from 'next/server'
import { isProxyableImageHost } from '@/lib/image-proxy'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const MAX_BYTES = 12 * 1024 * 1024
const UA = 'little-internet/1.0'
const NO_STORE = { 'Cache-Control': 'no-store' }

export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get('url')?.trim()
  if (!raw) {
    return NextResponse.json({ error: 'Missing url' }, { status: 400, headers: NO_STORE })
  }

  let target: URL
  try {
    target = new URL(raw)
  } catch {
    return NextResponse.json({ error: 'Invalid url' }, { status: 400, headers: NO_STORE })
  }

  if (target.protocol !== 'https:' || !isProxyableImageHost(target.hostname)) {
    return NextResponse.json({ error: 'Host not allowed' }, { status: 403, headers: NO_STORE })
  }

  try {
    const upstream = await fetch(target.toString(), {
      headers: { Accept: 'image/*', 'User-Agent': UA },
      cache: 'force-cache',
      next: { revalidate: 86400 },
      signal: AbortSignal.timeout(15_000),
    })

    if (!upstream.ok) {
      return NextResponse.json(
        { error: `Upstream ${upstream.status}` },
        { status: 502, headers: NO_STORE },
      )
    }

    const contentLength = Number(upstream.headers.get('content-length') || 0)
    if (contentLength > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Image too large' },
        { status: 413, headers: NO_STORE },
      )
    }

    const contentType = (upstream.headers.get('content-type') || '').split(';')[0].trim()
    if (!contentType.startsWith('image/')) {
      return NextResponse.json(
        { error: 'Upstream did not return an image' },
        { status: 502, headers: NO_STORE },
      )
    }
    const body = await upstream.arrayBuffer()
    if (body.byteLength > MAX_BYTES) {
      return NextResponse.json(
        { error: 'Image too large' },
        { status: 413, headers: NO_STORE },
      )
    }

    return new NextResponse(body, {
      headers: {
        'Content-Type': contentType,
        'Cache-Control': 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400',
      },
    })
  } catch {
    return NextResponse.json(
      { error: 'Fetch failed' },
      { status: 502, headers: NO_STORE },
    )
  }
}