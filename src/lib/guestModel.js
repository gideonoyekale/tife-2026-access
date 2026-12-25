import { passUrl } from './codes'
import { normalizePhone } from './phones'

export const ACCESS_TYPES = ['none', 'digital', 'physical']

export function emptyGuest() {
  return {
    name: '',
    phone: '',
    location: '',
    type: 'individual',
    count: 1,
    accessType: 'none',
    accessCardGiven: false,
    digitalIssued: false,
  }
}

export function parseBool(value) {
  if (typeof value === 'boolean') return value
  const text = String(value ?? '').trim().toLowerCase()
  return ['true', 'yes', '1', 'given', 'y'].includes(text)
}

export function resolveAccessType(guest = {}) {
  const value = String(guest.accessType || '')
    .trim()
    .toLowerCase()
  if (ACCESS_TYPES.includes(value)) return value
  if (guest.accessCardGiven) return 'physical'
  if (guest.digitalIssued) return 'digital'
  return 'none'
}

export function parseAccessType(value, fallbackGiven) {
  if (typeof value === 'boolean') return value ? 'physical' : 'none'
  const text = String(value ?? '')
    .trim()
    .toLowerCase()
  if (['physical', 'printed', 'card given', 'physical card'].includes(text)) return 'physical'
  if (['digital', 'online', 'pass', 'digital pass'].includes(text)) return 'digital'
  if (['none', 'no card', 'neither'].includes(text)) return 'none'
  if (fallbackGiven !== undefined && fallbackGiven !== '') {
    return parseBool(fallbackGiven) ? 'physical' : 'none'
  }
  return 'none'
}

export function accessTypeLabel(guestOrType) {
  const type = typeof guestOrType === 'string' ? guestOrType : resolveAccessType(guestOrType)
  if (type === 'physical') return 'Physical'
  if (type === 'digital') return 'Digital'
  return 'None'
}

export function canCollectDigital(guest) {
  return resolveAccessType(guest) !== 'physical'
}

export function normalizeGuest(guest) {
  if (!guest) return null
  const accessType = resolveAccessType(guest)
  return {
    ...guest,
    accessType,
    accessCardGiven: accessType === 'physical',
    digitalIssued: Boolean(guest.digitalIssued) || accessType === 'digital',
  }
}

export function sanitizeGuestInput(input) {
  const type = input.type === 'group' ? 'group' : 'individual'
  const count = type === 'individual' ? 1 : Math.max(1, Number.parseInt(input.count, 10) || 1)
  const accessType = resolveAccessType(input)
  return {
    name: String(input.name || '').trim(),
    phone: String(input.phone || '').trim(),
    phoneKey: normalizePhone(input.phone),
    location: String(input.location || '').trim(),
    type,
    count,
    accessType,
    accessCardGiven: accessType === 'physical',
    digitalIssued: Boolean(input.digitalIssued) || accessType === 'digital',
  }
}

export function validateGuest(guest) {
  if (!guest.name) return 'Name is required.'
  if (!guest.phoneKey) return 'Phone number is required.'
  if (!guest.location) return 'Location is required.'
  if (guest.type === 'group' && guest.count < 1) return 'Group count must be at least 1.'
  if (!ACCESS_TYPES.includes(guest.accessType)) return 'Access status must be none, digital, or physical.'
  return ''
}

export function guestPassText(guest) {
  return [
    "TiFe '26 Access Pass",
    `Name: ${guest.name}`,
    `Phone: ${guest.phone}`,
    `Location: ${guest.location}`,
    `Type: ${guest.type === 'group' ? 'Group' : 'Individual'}`,
    `Count: ${guest.count}`,
    `Code: ${guest.code}`,
  ].join('\n')
}

export function whatsappCaption(guest) {
  const handover =
    guest.type === 'group'
      ? `At the venue, show this card or tell the gate staff your code. They will give you ${guest.count} physical cards for your group.`
      : 'At the venue, show this card or tell the gate staff your code. They will give you your physical access card.'
  return [
    `Hello ${guest.name},`,
    '',
    "This is your temporary TiFe '26 digital access card. You are receiving this because your physical card could not be given to you before the day.",
    '',
    `Access code: ${guest.code}`,
    '',
    handover,
    'Once the physical card is given, this online pass stops working, and the physical card is the one you use.',
    '',
    `Open your pass: ${passUrl(guest.code)}`,
  ].join('\n')
}

export function expectedGuests(guests) {
  return guests.reduce((sum, guest) => sum + (Number(guest.count) || 0), 0)
}

export function guestsWithAccess(guests, accessType) {
  return guests.filter((guest) => resolveAccessType(guest) === accessType)
}
