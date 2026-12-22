export function randomCode() {
  return String(Math.floor(Math.random() * 10000)).padStart(4, '0')
}

export function extractCode(raw) {
  const text = String(raw || '').trim()
  if (!text) return ''

  try {
    const url = new URL(text)
    const fromQuery = url.searchParams.get('code') || url.hash.split('code=')[1]
    if (fromQuery) return extractCode(fromQuery)
  } catch {
    // Not a URL.
  }

  const hashMatch = text.match(/code=(\d{4})/)
  if (hashMatch) return hashMatch[1]

  const digits = text.replace(/\D/g, '')
  if (digits.length === 4) return digits
  if (/^\d{4}$/.test(text)) return text
  return ''
}

export function passUrl(code) {
  const base = `${window.location.origin}${window.location.pathname}`
  return `${base}#/pass?code=${code}`
}
