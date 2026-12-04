import { Suspense } from 'react'
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { GamesHub } from '@/components/games/games-hub'
import GamesLoading from '@/app/games/loading'
import { ThemeToggle } from '@/components/theme-toggle'
import { NAV_GLASS, NAV_GLASS_CLASS } from '@/lib/nav-glass'
import {
  GAMES_PAGE_DESCRIPTION,
  gamesArcadeItemListJsonLd,
  gamesBreadcrumbJsonLd,
  gamesPageJsonLd,
} from '@/lib/games-seo'

const description = GAMES_PAGE_DESCRIPTION

// The selected game depends on the request's ?mode= — must render per-request,
// not be baked into one static snapshot, or the server HTML can mismatch what
// the client hydrates against (a stale cached shell vs a live ?mode= link).
export const dynamic = 'force-dynamic'

const jsonLd = gamesPageJsonLd()
const arcadeListJsonLd = gamesArcadeItemListJsonLd()
const breadcrumbJsonLd = gamesBreadcrumbJsonLd()

export const metadata = {
  title: 'Games',
  description,
  keywords: [
    'browser games',
    'trivia',
    'Sudoku',
    'chess puzzle',
    'Little Internet',
    'no install games',
    'arcade',
    'free online games',
    'keyboard shortcuts',
    'share score',
    'pin favorites',
    'arcade picker',
  ],
  alternates: { canonical: '/games' },
  openGraph: {
    title: 'Games — Little Internet arcade',
    description,
    url: '/games',
    type: 'website',
  },
  twitter: { title: 'Games', description, card: 'summary_large_image' },
}

export default function GamesPage() {
  return (
    <main className="relative min-h-screen bg-background">
      <a
        href="#games-main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-20 focus:z-[60] focus:rounded-lg focus:bg-card focus:px-3 focus:py-2 focus:text-sm focus:shadow-md"
      >
        Skip to games
      </a>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(arcadeListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />
      <div className="pointer-events-none fixed inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_70%_50%_at_50%_-5%,oklch(0.7_0.04_280_/0.1),transparent_55%)] dark:bg-[radial-gradient(ellipse_70%_50%_at_50%_-5%,oklch(0.4_0.04_280_/0.18),transparent_55%)]" />
      </div>

      <div className="pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-center px-4">
        <div
          className={`pointer-events-auto relative flex w-full max-w-3xl items-center justify-between rounded-2xl border border-black/[0.06] px-4 py-2.5 dark:border-white/[0.08] ${NAV_GLASS_CLASS}`}
          style={NAV_GLASS}
        >
          <ThemeToggle />
          <p className="font-pixel pointer-events-none absolute left-1/2 -translate-x-1/2 text-[10px] tracking-[0.32em] text-black/45 dark:text-white/45">
            GAMES
          </p>
          <div className="flex items-center gap-2">
            <Link
              href="/games?help=1"
              className="hidden rounded-xl border border-black/10 px-3 py-2 text-[11px] tracking-wide text-black/55 transition-all hover:border-black/20 hover:text-black dark:border-white/15 dark:text-white/55 dark:hover:text-white sm:inline-flex"
            >
              Help
            </Link>
            <Link
              href="/games-v2"
              className="hidden rounded-xl border border-black/10 px-3 py-2 text-[11px] tracking-wide text-black/55 transition-all hover:border-black/20 hover:text-black dark:border-white/15 dark:text-white/55 dark:hover:text-white sm:inline-flex"
            >
              V2 table
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-xl border border-black/10 px-3 py-2 text-[11px] tracking-wide text-black/70 transition-all duration-200 hover:border-black/20 hover:bg-black/[0.03] hover:text-black dark:border-white/20 dark:text-white/70 dark:hover:border-white/30 dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              Back home
              <ArrowRight className="size-3.5" />
            </Link>
          </div>
        </div>
      </div>

      <div id="games-main" className="mx-auto max-w-3xl px-5 pb-24 pt-28 md:px-8 md:pt-32 lg:max-w-[56rem]">
        <Suspense fallback={<GamesLoading />}>
          <GamesHub />
        </Suspense>
      </div>
    </main>
  )
}
