import { normalizePhone } from './phones'

export function emptyGuest() {
  return {
    name: '',
    phone: '',
    location: '',
    photoUrl: '',
    type: 'individual',
    count: 1,
    accessCardGiven: false,
  }
}

export function sanitizeGuestInput(input) {
  const type = input.type === 'group' ? 'group' : 'individual'
  const count = type === 'individual' ? 1 : Math.max(1, Number.parseInt(input.count, 10) || 1)
  return {
    name: String(input.name || '').trim(),
    phone: String(input.phone || '').trim(),
    phoneKey: normalizePhone(input.phone),
    location: String(input.location || '').trim(),
    photoUrl: input.photoUrl || '',
    type,
    count,
    accessCardGiven: Boolean(input.accessCardGiven),
  }
}

export function validateGuest(guest) {
  if (!guest.name) return 'Name is required.'
  if (!guest.phoneKey) return 'Phone number is required.'
  if (!guest.location) return 'Location is required.'
  if (guest.type === 'group' && guest.count < 1) return 'Group count must be at least 1.'
  return ''
}

export function parseBool(value) {
  if (typeof value === 'boolean') return value
  const text = String(value ?? '').trim().toLowerCase()
  return ['true', 'yes', '1', 'given', 'y'].includes(text)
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

export function expectedGuests(guests) {
  return guests.reduce((sum, guest) => sum + (Number(guest.count) || 0), 0)
}
