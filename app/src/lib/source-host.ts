// Host of an http(s) source for badges and tag hints. Never throws:
// half-typed input such as "https://" must not crash the Add dialog.
export const sourceHost = (source: string): string => {
  if (!/^https?:\/\//.test(source)) return ''
  let host = ''
  try { host = new URL(source).hostname.replace(/^(www|m)\./, '') } catch { return '' }
  if (!host) return ''
  if (/^(localhost|127\.0\.0\.1)$/.test(host)) return ''
  return host === 'youtu.be' ? 'youtube.com' : host === 'pin.it' ? 'pinterest.com' : host === 'twitter.com' ? 'x.com' : host
}
