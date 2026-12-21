export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const UA = 'little-internet/1.0'
const NO_STORE = { 'Cache-Control': 'no-store' }

export async function GET() {
  try {
    const res = await fetch('https://catfact.ninja/fact', {
      cache: 'no-store',
      headers: { Accept: 'application/json', 'User-Agent': UA },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      return Response.json(
        { error: 'Failed to fetch cat fact' },
        { status: 502, headers: NO_STORE },
      )
    }
    const json = (await res.json()) as { fact?: string }
    const fact = json.fact?.trim()
    if (!fact) {
      return Response.json(
        { error: 'No fact returned' },
        { status: 502, headers: NO_STORE },
      )
    }
    return Response.json({ fact }, { headers: NO_STORE })
  } catch {
    return Response.json(
      { error: 'Failed to fetch cat fact' },
      { status: 502, headers: NO_STORE },
    )
  }
}