'use client'

import { useCallback, useState } from 'react'
import { Check, Link2 } from 'lucide-react'
import type { GameMood } from '@/lib/games-catalog'
import { absoluteGamesPickerUrl } from '@/lib/games/picker-link'

export function GamesCopyPickerLink({
  mood,
  q,
  pins,
}: {
  mood: GameMood | null
  q: string
  pins: boolean
}) {
  const [copied, setCopied] = useState(false)

  const copy = useCallback(async () => {
    const url = absoluteGamesPickerUrl({ mood, q, pins })
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }, [mood, q, pins])

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="inline-flex items-center gap-1.5 rounded-full border border-border bg-transparent px-3.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-foreground/20 hover:text-foreground"
      title="Copy URL with your current mood, search, and pin filter"
    >
      {copied ? <Check className="size-3.5 text-emerald-600" /> : <Link2 className="size-3.5" />}
      {copied ? 'Copied' : 'Copy picker link'}
    </button>
  )
}