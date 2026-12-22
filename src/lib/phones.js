export function normalizePhone(value) {
  return String(value || '').replace(/\D/g, '')
}

export function formatPhone(value) {
  const digits = normalizePhone(value)
  return digits || String(value || '').trim()
}
