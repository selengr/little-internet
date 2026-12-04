'use client'

import type { ReactNode } from 'react'

/** Card grid layout for the arcade picker (exit animation lives on the parent in the hub). */
export function GamesPickerGrid({ children }: { children: ReactNode }) {
  return (
    <div
      id="games-picker-grid"
      role="group"
      aria-label="Arcade tables"
      tabIndex={-1}
      className="grid grid-cols-2 gap-3 outline-none sm:grid-cols-3 sm:gap-4"
    >
      {children}
    </div>
  )
}
