import * as XLSX from 'xlsx'
import { parseBool } from './guestModel'

const HEADER_MAP = {
  name: 'name',
  fullname: 'name',
  'full name': 'name',
  phone: 'phone',
  'phone number': 'phone',
  location: 'location',
  photo: 'photo',
  type: 'type',
  count: 'count',
  members: 'count',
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
          return {
            row: index + 2,
            name: String(mapped.name || '').trim(),
            phone: String(mapped.phone || '').trim(),
            location: String(mapped.location || '').trim(),
            photo: String(mapped.photo || '').trim(),
            type,
            count: type === 'group' ? Number.parseInt(mapped.count, 10) || 1 : 1,
            accessCardGiven: parseBool(mapped.accessCardGiven),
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

export function downloadGuestTemplate() {
  const rows = [
    {
      name: 'Ada Okonkwo',
      phone: '08031234567',
      location: 'Lagos',
      photo: '',
      type: 'individual',
      count: 1,
      accessCardGiven: false,
    },
    {
      name: 'Live Band',
      phone: '08059876543',
      location: 'Abuja',
      photo: '',
      type: 'group',
      count: 10,
      accessCardGiven: false,
    },
  ]
  const sheet = XLSX.utils.json_to_sheet(rows)
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, 'Guests')
  XLSX.writeFile(workbook, 'tife-2026-guest-template.xlsx')
}
