import { existsSync, readFileSync } from 'fs'
import { join } from 'path'

const LOCAL_KEYS = [
  'ASSISTANT_API_KEY',
  'ASSISTANT_BASE_URL',
  'ASSISTANT_MODEL',
  'INFERX_API_KEY',
  'INFERX_BASE_URL',
  'INFERX_MODEL',
] as const

/** Strip common copy-paste mistakes from inference keys. */
export function normalizeAssistantApiKey(raw: string | undefined): string {
  if (!raw) return ''
  let key = raw.trim()
  if (
    (key.startsWith('"') && key.endsWith('"')) ||
    (key.startsWith("'") && key.endsWith("'"))
  ) {
    key = key.slice(1, -1).trim()
  }
  if (/^bearer\s+/i.test(key)) key = key.replace(/^bearer\s+/i, '').trim()
  return key.replace(/\s+/g, '')
}

function parseEnvFile(path: string): Record<string, string> {
  const out: Record<string, string> = {}
  if (!existsSync(path)) return out
  try {
    for (const raw of readFileSync(path, 'utf8').split(/\r?\n/)) {
      const line = raw.trim()
      if (!line || line.startsWith('#')) continue
      const eq = line.indexOf('=')
      if (eq <= 0) continue
      const k = line.slice(0, eq).trim()
      let v = line.slice(eq + 1).trim()
      if (
        (v.startsWith('"') && v.endsWith('"')) ||
        (v.startsWith("'") && v.endsWith("'"))
      ) {
        v = v.slice(1, -1)
      }
      if (v) out[k] = v
    }
  } catch {
    /* ignore */
  }
  return out
}

/**
 * Load assistant LLM env. In development, .env.local wins so a new INFERX key
 * applies without restarting `next dev`.
 */
export function hydrateAssistantEnv() {
  const path = join(process.cwd(), '.env.local')
  const file = parseEnvFile(path)
  const overlay = process.env.NODE_ENV !== 'production'

  for (const key of LOCAL_KEYS) {
    const fromFile = file[key]
    if (!fromFile) continue
    if (overlay || !process.env[key]?.trim()) {
      process.env[key] = fromFile
    }
  }
}

export type AssistantLlmConfig = {
  apiKey: string
  baseUrl: string
  model: string
  source: 'assistant' | 'inferx'
}

export function getAssistantLlmConfig(): AssistantLlmConfig | null {
  hydrateAssistantEnv()

  const assistantKey = normalizeAssistantApiKey(process.env.ASSISTANT_API_KEY)
  if (assistantKey) {
    const baseUrl = (
      process.env.ASSISTANT_BASE_URL || 'https://model.inferx.net/endpoints/v1'
    ).replace(/\/$/, '')
    const model = process.env.ASSISTANT_MODEL?.trim() || 'gemma-4-31B-it-fp8'
    return { apiKey: assistantKey, baseUrl, model, source: 'assistant' }
  }

  const inferxKey = normalizeAssistantApiKey(process.env.INFERX_API_KEY)
  if (!inferxKey) return null

  const baseUrl = (
    process.env.INFERX_BASE_URL || 'https://model.inferx.net/endpoints/v1'
  ).replace(/\/$/, '')
  const model = process.env.INFERX_MODEL?.trim() || 'gpt-oss-20b'

  return { apiKey: inferxKey, baseUrl, model, source: 'inferx' }
}