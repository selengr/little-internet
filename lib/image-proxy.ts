const PROXY_HOSTS = new Set([
  'images.unsplash.com',
  'plus.unsplash.com',
  'flagcdn.com',
])

/** Same-origin proxy for CDN images that are often blocked without VPN. */
export function proxyImageUrl(url: string | null | undefined): string {
  const raw = url?.trim()
  if (!raw) return ''
  if (raw.startsWith('/')) return raw
  try {
    const { hostname } = new URL(raw)
    if (PROXY_HOSTS.has(hostname)) {
      return `/api/image-proxy?url=${encodeURIComponent(raw)}`
    }
  } catch {
    /* ignore */
  }
  return raw
}

export function isProxyableImageHost(hostname: string): boolean {
  return PROXY_HOSTS.has(hostname)
}