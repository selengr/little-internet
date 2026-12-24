'use client'

import { useEffect } from 'react'

const SESSION_KEY = 'li-visitor-logged'

function detectOs(ua: string, platform: string): string {
  if (/Android/i.test(ua)) return 'Android'
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iOS'
  if (/Mac OS X|Macintosh/i.test(ua) || platform === 'MacIntel') return 'macOS'
  if (/Windows/i.test(ua)) return 'Windows'
  if (/CrOS/i.test(ua)) return 'Chrome OS'
  if (/Linux/i.test(ua)) return 'Linux'
  return platform || 'unknown'
}

function detectBrowser(ua: string): string {
  if (/Edg\//i.test(ua)) return 'Edge'
  if (/OPR\/|Opera/i.test(ua)) return 'Opera'
  if (/SamsungBrowser/i.test(ua)) return 'Samsung Internet'
  if (/Firefox\//i.test(ua)) return 'Firefox'
  if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) return 'Chrome'
  if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) return 'Safari'
  return 'other'
}

function detectDevice(ua: string, mobileHint: boolean | null, width: number): string {
  if (/iPad|Tablet|Android(?!.*Mobile)/i.test(ua)) return 'tablet'
  if (mobileHint === true || /Mobi|iPhone|Android.*Mobile/i.test(ua)) return 'mobile'
  if (width > 0 && width < 768) return 'mobile'
  return 'desktop'
}

function collectSnapshot() {
  const ua = navigator.userAgent
  const uaData = (
    navigator as Navigator & {
      userAgentData?: { mobile?: boolean; platform?: string }
    }
  ).userAgentData

  const width = window.screen.width
  const height = window.screen.height

  return {
    device: detectDevice(ua, uaData?.mobile ?? null, width),
    os: uaData?.platform || detectOs(ua, navigator.platform),
    browser: detectBrowser(ua),
    screen: `${width}×${height}`,
    language: navigator.language || null,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || null,
    path: (window.location.pathname + window.location.search).slice(0, 300),
    referrer: document.referrer ? document.referrer.slice(0, 300) : null,
  }
}

export function VisitorLogger() {
  useEffect(() => {
    if (typeof window === 'undefined') return
    if (window.self !== window.top) return
    if (window.location.pathname.startsWith('/_next')) return
    const saveData = (
      navigator as Navigator & { connection?: { saveData?: boolean } }
    ).connection?.saveData
    if (saveData) return
    if (navigator.webdriver) return
    if ((document as Document & { prerendering?: boolean }).prerendering) return
    try {
      if (sessionStorage.getItem(SESSION_KEY) === '1') return
    } catch {
      /* still try once */
    }

    let controller: AbortController | null = null

    const send = () => {
      const client = collectSnapshot()
      controller = new AbortController()
      fetch('/api/visitor-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ client }),
        keepalive: true,
        signal: controller.signal,
      })
        .then(res => {
          if (!res.ok) return
          try {
            sessionStorage.setItem(SESSION_KEY, '1')
          } catch {
            /* ignore */
          }
        })
        .catch(err => {
          if (err instanceof DOMException && err.name === 'AbortError') return
        })
    }

    let idleId: number | undefined
    if ('requestIdleCallback' in window) {
      idleId = window.requestIdleCallback(send, { timeout: 5000 })
    } else {
      send()
    }

    return () => {
      if (idleId !== undefined) window.cancelIdleCallback(idleId)
      controller?.abort()
    }
  }, [])

  return null
}
