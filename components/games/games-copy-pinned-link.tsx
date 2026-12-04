'use client'

import { useCallback, useState } from 'react'
import { Check, Link2 } from 'lucide-react'
import { gamesArcadePinnedUrl } from '@/lib/games-catalog'

export function GamesCopyPinnedLink() {
  const [copied, setCopied] = useState(false)

  const copy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(gamesArcadePinnedUrl())
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }, [])

  return (
    <button
      type="button"
      onClick={() => void copy()}
      className="rounded-full border border-dashed border-border px-2.5 py-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
    >
      {copied ? (
        <span className="inline-flex items-center gap-1">
          <Check className="size-3 text-emerald-600" />
          Copied
        </span>
      ) : (
        <span className="inline-flex items-center gap-1">
          <Link2 className="size-3" />
          Share pins
        </span>
      )}
    </button>
  )
}