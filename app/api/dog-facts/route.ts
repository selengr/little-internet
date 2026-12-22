// dogapi.dog is the live source. The Heroku "dog-facts-api" this route used to try first has been
// retired (it answers 404 after several seconds), so it only made every request slower.
export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const UA = 'little-internet/1.0'
const NO_STORE = { 'Cache-Control': 'no-store' }

export async function GET() {
  try {
    const res = await fetch('https://dogapi.dog/api/v2/facts', {
      cache: 'no-store',
      headers: { Accept: 'application/json', 'User-Agent': UA },
      signal: AbortSignal.timeout(8000),
    })
    if (!res.ok) {
      return Response.json(
        { error: 'Failed to fetch dog fact' },
        { status: 502, headers: NO_STORE },
      )
    }
    const json = await res.json()
    const fact: string | undefined = json?.data?.[0]?.attributes?.body?.trim()
    if (!fact) {
      return Response.json(
        { error: 'Failed to fetch dog fact' },
        { status: 502, headers: NO_STORE },
      )
    }
    return Response.json([{ fact }], { headers: NO_STORE })
  } catch {
    return Response.json(
      { error: 'Failed to fetch dog fact' },
      { status: 502, headers: NO_STORE },
    )
  }
}
