import * as XLSX from 'xlsx'
import { parseAccessType, resolveAccessType } from './guestModel'

const GUEST_COLUMNS = ['name', 'phone', 'location', 'type', 'count', 'accessType']

const HEADER_MAP = {
  name: 'name',
  fullname: 'name',
  'full name': 'name',
  phone: 'phone',
  'phone number': 'phone',
  location: 'location',
  type: 'type',
  count: 'count',
  members: 'count',
  accesstype: 'accessType',
  'access type': 'accessType',
  access: 'accessType',
  status: 'accessType',
  accesscardgiven: 'accessCardGiven',
  'access card given': 'accessCardGiven',
}

function normalizeHeader(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
}

export function parseGuestWorkbook(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Could not read the Excel file.'))
    reader.onload = () => {
      try {
        const workbook = XLSX.read(reader.result, { type: 'array' })
        const sheet = workbook.Sheets[workbook.SheetNames[0]]
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' })
        const guests = rows.map((row, index) => {
          const mapped = {}
          Object.entries(row).forEach(([key, value]) => {
            const field = HEADER_MAP[normalizeHeader(key)]
            if (field) mapped[field] = value
          })
          const type = String(mapped.type || 'individual').trim().toLowerCase() === 'group' ? 'group' : 'individual'
          const accessType = parseAccessType(mapped.accessType, mapped.accessCardGiven)
          return {
            row: index + 2,
            name: String(mapped.name || '').trim(),
            phone: String(mapped.phone || '').trim(),
            location: String(mapped.location || '').trim(),
            type,
            count: type === 'group' ? Number.parseInt(mapped.count, 10) || 1 : 1,
            accessType,
            accessCardGiven: accessType === 'physical',
            digitalIssued: accessType === 'digital',
          }
        })
        resolve(guests)
      } catch (error) {
        reject(error)
      }
    }
    reader.readAsArrayBuffer(file)
  })
}

function guestToRow(guest) {
  const type = String(guest.type || 'individual').trim().toLowerCase() === 'group' ? 'group' : 'individual'
  return {
    name: String(guest.name || '').trim(),
    phone: String(guest.phone || '').trim(),
    location: String(guest.location || '').trim(),
    type,
    count: type === 'group' ? Number.parseInt(guest.count, 10) || 1 : 1,
    accessType: resolveAccessType(guest),
  }
}

function forcePhoneAsText(sheet) {
  if (!sheet['!ref']) return
  const range = XLSX.utils.decode_range(sheet['!ref'])
  for (let row = range.s.r + 1; row <= range.e.r; row += 1) {
    const cell = sheet[XLSX.utils.encode_cell({ r: row, c: 1 })]
    if (!cell) continue
    cell.t = 's'
    cell.v = String(cell.v ?? '')
    cell.z = '@'
  }
}

function writeGuestWorkbook(guests, filename) {
  const rows = guests.map(guestToRow)
  const sheet = rows.length
    ? XLSX.utils.json_to_sheet(rows, { header: GUEST_COLUMNS })
    : XLSX.utils.aoa_to_sheet([GUEST_COLUMNS])
  forcePhoneAsText(sheet)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, 'Guests')
  XLSX.writeFile(workbook, filename)
}

export function downloadGuestTemplate() {
  writeGuestWorkbook(
    [
      {
        name: 'Ada Okonkwo',
        phone: '08031234567',
        location: 'Lagos',
        type: 'individual',
        count: 1,
        accessType: 'none',
      },
      {
        name: 'Live Band',
        phone: '08059876543',
        location: 'Abuja',
        type: 'group',
        count: 10,
        accessType: 'digital',
      },
    ],
    'tife-2026-guest-template.xlsx',
  )
}

export function downloadGuestList(guests) {
  writeGuestWorkbook(guests, 'tife-2026-guest-list.xlsx')
}
