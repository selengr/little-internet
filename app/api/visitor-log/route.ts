import { NextRequest, NextResponse } from 'next/server'
import {
  appendVisitorEntry,
  formatVisitorEntry,
  type VisitorSnapshot,
} from '@/lib/visitor-log'
import { checkRateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const NO_STORE = { 'Cache-Control': 'no-store' }

function pickIp(req: NextRequest): string | null {
  const forwarded = req.headers.get('x-forwarded-for')
  if (forwarded) return forwarded.split(',')[0]?.trim() || null
  return req.headers.get('x-real-ip')?.trim() || null
}

function pickSnapshot(raw: unknown): VisitorSnapshot {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
  const o = raw as Record<string, unknown>
  const str = (k: string) =>
    typeof o[k] === 'string' ? (o[k] as string).slice(0, 300) : null
  return {
    device: str('device'),
    os: str('os'),
    browser: str('browser'),
    screen: str('screen'),
    language: str('language'),
    timezone: str('timezone'),
    path: str('path'),
    referrer: str('referrer'),
  }
}

export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed' },
    { status: 405, headers: NO_STORE },
  )
}

export async function POST(req: NextRequest) {
  const limited = checkRateLimit(req, { key: 'visitor-log', limit: 30, windowMs: 60_000 })
  if (limited) return limited

  let body: { client?: unknown } = {}
  try {
    body = await req.json()
  } catch {
    body = {}
  }

  const snap = pickSnapshot(body.client)
  if (!snap.path) {
    const referer = req.headers.get('referer')
    if (referer) {
      try {
        snap.path = new URL(referer).pathname.slice(0, 300)
      } catch {
        /* ignore bad referer URL */
      }
    }
  }
  if (!snap.path) snap.path = '/'

  if (!snap.referrer) {
    const referer = req.headers.get('referer')
    snap.referrer = referer ? referer.slice(0, 300) : null
  }

  const server = {
    at: new Date().toISOString(),
    ip: pickIp(req),
    country: req.headers.get('x-vercel-ip-country'),
    city: req.headers.get('x-vercel-ip-city'),
  }

  try {
    const file = await appendVisitorEntry(formatVisitorEntry(server, snap))
    return NextResponse.json({ ok: true, file }, { headers: NO_STORE })
  } catch (err) {
    console.error('[visitor-log]', err)
    return NextResponse.json(
      { ok: false, error: 'Could not write visitor log' },
      { status: 500, headers: NO_STORE },
    )
  }
}
