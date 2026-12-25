export function normalizePhone(value) {
  return String(value || '').replace(/\D/g, '')
}

export function formatPhone(value) {
  const digits = normalizePhone(value)
  return digits || String(value || '').trim()
}

export function whatsappPhone(value) {
  let digits = normalizePhone(value)
  if (digits.startsWith('234')) return digits
  if (digits.startsWith('0') && digits.length === 11) return `234${digits.slice(1)}`
  if (digits.length === 10) return `234${digits}`
  return digits
}
