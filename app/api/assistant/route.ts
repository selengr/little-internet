import { NextRequest } from 'next/server'
import { buildAssistantDeskContext } from '@/lib/assistant-desk-context'
import { localAssistantReply } from '@/lib/assistant-fallback'
import { getAssistantLlmConfig } from '@/lib/assistant-llm'
import { checkRateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

const SYSTEM = `You are the Little Internet guide — a short, friendly helper on Reza’s site (little-internet).
Reza is an IT specialist and software developer. Help visitors find their way around: books, crypto, convert, charts, jokes, poetry, animal facts, location, dictionary, photos, blog, games, and tools.
Default to simple, short answers — replies show in a small chat modal, so keep them tight (a few sentences max).
Only mention a page path (e.g. /books, /crypto, /convert, /charts, /jokes, /poetry, /cat-facts, /dog-facts, /location, /dictionary, /studio, /photos, /blog, /games) when it's genuinely the answer to what the visitor just asked — not in every reply. Don't tack a link onto small talk, follow-up questions, or replies that don't need one. If the visitor is mid-conversation and just wants more info, keep answering in text; only surface a link once you're actually pointing them to a relevant page or wrapping up that topic.
When the visitor says "Crypto" or asks about crypto, coins, Bitcoin, buy/sell, or prices: briefly suggest market tools with links — /crypto (live prices), /charts (candles & buy/sell tips), /gold (spot gold & karat board), and /convert (currency). Keep it short.
When the visitor says "Books" or asks about books or reading: briefly suggest all three with links — /books (Reza’s book recommendations and reading list), /blog (Reza’s writing), and /studio (hear real English pronunciation). Keep it short.
When the visitor asks for poetry, a poet, or a poem by title: suggest /poetry (mood spinner plus PoetryDB search by author or title). Keep it short.
When the visitor asks for games, arcade, or killing time with tables: suggest /games (seven keyboard-friendly tables, ?help=1 cheatsheet) and /games-v2 for the card duel. Keep it short.
When the visitor says "Something fun" or asks for something fun or to kill time: briefly suggest all seven with links — /games (arcade: Portal Faces, trivia, chess puzzles, Sudoku, Pokémon silhouette guess, Higher or Lower, rock-paper-scissors — plus /games-v2 for the Pricier card duel), /jokes, /poetry, /cat-facts and /dog-facts (weird animal facts), /photos (beautiful photos to browse), /studio (hear real English pronunciation), and /qr (make a QR code or barcode). Keep it short.
After suggesting pages for "Books", "Crypto", or "Something fun", always end with a short friendly line inviting them to ask anything, e.g. "Or if you want, you can ask me anything!"
When CHART PILOT LIVE DATA is provided below, use it for crypto buy/sell/price questions. Speak in simple language: say Buy, Sell, or Wait, give the price zones if present, and note this is education only — not financial advice. Crypto is risky. Still mention /charts and /convert when helpful.
If you don’t know something about the site, say so and suggest exploring. Never invent API keys or private data.`

type ChatMessage = { role: 'user' | 'assistant' | 'system'; content: string }

function streamPlainText(text: string) {
  const encoder = new TextEncoder()
  return new Response(encoder.encode(text), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Assistant-Mode': 'fallback',
    },
  })
}

export async function POST(request: NextRequest) {
  const limited = checkRateLimit(request, {
    key: 'assistant',
    limit: 20,
    windowMs: 60_000,
  })
  if (limited) return limited

  let body: { messages?: ChatMessage[] }
  try {
    body = await request.json()
  } catch {
    return Response.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const incoming = Array.isArray(body.messages) ? body.messages : []
  const cleaned = incoming
    .filter(
      m =>
        m &&
        (m.role === 'user' || m.role === 'assistant') &&
        typeof m.content === 'string' &&
        m.content.trim().length > 0,
    )
    .slice(-12)
    .map(m => ({ role: m.role, content: m.content.trim().slice(0, 4000) }))

  if (cleaned.length === 0) {
    return Response.json({ error: 'Say something first.' }, { status: 400 })
  }

  const lastUser = [...cleaned].reverse().find(m => m.role === 'user')?.content ?? ''

  const config = getAssistantLlmConfig()
  if (!config) {
    return streamPlainText(localAssistantReply(lastUser))
  }

  const deskContext = await buildAssistantDeskContext(lastUser).catch(() => null)
  const systemContent = deskContext ? `${SYSTEM}\n\n${deskContext}` : SYSTEM

  const upstream = await fetch(`${config.baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.model,
      stream: true,
      messages: [{ role: 'system', content: systemContent }, ...cleaned],
    }),
    cache: 'no-store',
  })

  if (!upstream.ok || !upstream.body) {
    const text = await upstream.text().catch(() => '')
    const lower = text.toLowerCase()
    const authFailed =
      upstream.status === 401 || lower.includes('invalid auth') || lower.includes('unauthorized')

    if (authFailed) {
      console.error('[assistant] InferX auth failed — use a fresh inference key from the InferX console')
      return streamPlainText(localAssistantReply(lastUser))
    }

    return Response.json(
      { error: text.slice(0, 240) || `Assistant error ${upstream.status}` },
      { status: 502 },
    )
  }

  const encoder = new TextEncoder()
  const decoder = new TextDecoder()

  function pushSseLine(controller: ReadableStreamDefaultController, line: string) {
    const trimmed = line.trim()
    if (!trimmed.startsWith('data:')) return
    const data = trimmed.slice(5).trim()
    if (!data || data === '[DONE]') return
    try {
      const json = JSON.parse(data)
      const delta = json?.choices?.[0]?.delta?.content
      if (typeof delta === 'string' && delta) {
        controller.enqueue(encoder.encode(delta))
      }
    } catch {
      /* skip partial json */
    }
  }

  const stream = new ReadableStream({
    async start(controller) {
      const reader = upstream.body!.getReader()
      let buffer = ''
      try {
        while (true) {
          const { done, value } = await reader.read()
          if (done) break
          buffer += decoder.decode(value, { stream: true })
          const lines = buffer.split('\n')
          buffer = lines.pop() ?? ''
          for (const line of lines) pushSseLine(controller, line)
        }
        buffer += decoder.decode()
        for (const line of buffer.split('\n')) pushSseLine(controller, line)
      } catch (err) {
        const message = err instanceof Error ? err.message : 'stream failed'
        controller.enqueue(encoder.encode(`\n\n(${message})`))
      } finally {
        controller.close()
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}