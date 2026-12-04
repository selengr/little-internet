import { absoluteUrl } from '@/lib/site'
import type { GameId, GameMood } from '@/lib/games-catalog'
import { buildGamesPickerPath } from '@/lib/games/build-picker-url'

/** Absolute URL for the current picker filters (share mood, search, pins, or a table). */
export function absoluteGamesPickerUrl(opts: {
  mode?: GameId | null
  mood?: GameMood | null
  q?: string | null
  pins?: boolean
  help?: boolean
}) {
  return absoluteUrl(buildGamesPickerPath(opts))
}