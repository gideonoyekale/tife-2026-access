import { LOCAL_DB_KEY, LOCAL_SESSION_KEY } from './constants'
import { randomCode } from './codes'
import { canCollectDigital, normalizeGuest, resolveAccessType, sanitizeGuestInput, validateGuest } from './guestModel'
import { normalizePhone } from './phones'

function emptyDb() {
  return {
    setupComplete: false,
    users: [],
    guests: [],
  }
}

function readDb() {
  try {
    return { ...emptyDb(), ...JSON.parse(localStorage.getItem(LOCAL_DB_KEY) || 'null') }
  } catch {
    return emptyDb()
  }
}

function writeDb(db) {
  localStorage.setItem(LOCAL_DB_KEY, JSON.stringify(db))
}

function uid() {
  return crypto.randomUUID()
}

function uniqueCode(guests) {
  const used = new Set(guests.map((guest) => guest.code))
  for (let i = 0; i < 20000; i += 1) {
    const code = randomCode()
    if (!used.has(code)) return code
  }
  throw new Error('Could not generate a unique access code.')
}

function assertUniquePhone(guests, phoneKey, ignoreId) {
  const clash = guests.find((guest) => guest.phoneKey === phoneKey && guest.id !== ignoreId)
  if (clash) throw new Error('That phone number is already on the guest list.')
}

export const localStore = {
  mode: 'local',

  async getSetupState() {
    const db = readDb()
    return { setupComplete: db.setupComplete, hasStaff: db.users.length > 0 }
  },

  async createFirstAdmin({ name, email, password }) {
    const db = readDb()
    if (db.users.length) throw new Error('An admin already exists.')
    const user = {
      id: uid(),
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role: 'admin',
    }
    db.users.push(user)
    db.setupComplete = true
    writeDb(db)
    localStorage.setItem(LOCAL_SESSION_KEY, user.id)
    return { id: user.id, name: user.name, email: user.email, role: user.role }
  },

  async login(email, password) {
    const db = readDb()
    const user = db.users.find(
      (item) => item.email === email.trim().toLowerCase() && item.password === password,
    )
    if (!user) throw new Error('Email or password is incorrect.')
    localStorage.setItem(LOCAL_SESSION_KEY, user.id)
    return { id: user.id, name: user.name, email: user.email, role: user.role }
  },

  async logout() {
    localStorage.removeItem(LOCAL_SESSION_KEY)
  },

  async currentUser() {
    const db = readDb()
    const id = localStorage.getItem(LOCAL_SESSION_KEY)
    const user = db.users.find((item) => item.id === id)
    if (!user) return null
    return { id: user.id, name: user.name, email: user.email, role: user.role }
  },

  async listStaff() {
    return readDb().users.map(({ password: _password, ...user }) => user)
  },

  async addStaff({ name, email, password, role }) {
    const db = readDb()
    const cleanEmail = email.trim().toLowerCase()
    if (db.users.some((user) => user.email === cleanEmail)) {
      throw new Error('That email is already in use.')
    }
    const user = {
      id: uid(),
      name: name.trim(),
      email: cleanEmail,
      password,
      role: role === 'gate' ? 'gate' : 'admin',
    }
    db.users.push(user)
    writeDb(db)
    return { id: user.id, name: user.name, email: user.email, role: user.role }
  },

  async removeStaff(id) {
    const db = readDb()
    const target = db.users.find((user) => user.id === id)
    if (!target) return
    const admins = db.users.filter((user) => user.role === 'admin')
    if (target.role === 'admin' && admins.length === 1) {
      throw new Error('Keep at least one admin.')
    }
    db.users = db.users.filter((user) => user.id !== id)
    writeDb(db)
  },

  async listGuests() {
    return readDb()
      .guests.map((guest) => normalizeGuest(guest))
      .sort((a, b) => a.name.localeCompare(b.name))
  },

  async getGuest(id) {
    return normalizeGuest(readDb().guests.find((guest) => guest.id === id) || null)
  },

  async findByCode(code) {
    return normalizeGuest(readDb().guests.find((guest) => guest.code === code) || null)
  },

  async findByPhone(phone) {
    const key = normalizePhone(phone)
    return normalizeGuest(readDb().guests.find((guest) => guest.phoneKey === key) || null)
  },

  async createGuest(input) {
    const db = readDb()
    const guest = sanitizeGuestInput(input)
    const error = validateGuest(guest)
    if (error) throw new Error(error)
    assertUniquePhone(db.guests, guest.phoneKey)
    const record = {
      ...guest,
      id: uid(),
      code: uniqueCode(db.guests),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    }
    db.guests.push(record)
    writeDb(db)
    return normalizeGuest(record)
  },

  async updateGuest(id, input) {
    const db = readDb()
    const index = db.guests.findIndex((guest) => guest.id === id)
    if (index < 0) throw new Error('Guest not found.')
    const current = db.guests[index]
    const guest = sanitizeGuestInput({ ...current, ...input })
    const error = validateGuest(guest)
    if (error) throw new Error(error)
    assertUniquePhone(db.guests, guest.phoneKey, id)
    db.guests[index] = {
      ...current,
      ...guest,
      code: current.code,
      updatedAt: Date.now(),
    }
    writeDb(db)
    return normalizeGuest(db.guests[index])
  },

  async setAccessType(id, accessType) {
    const current = await this.getGuest(id)
    if (!current) throw new Error('Guest not found.')
    const next = resolveAccessType({ accessType })
    const digitalIssued =
      next === 'digital' ? true : next === 'none' ? false : Boolean(current.digitalIssued) || current.accessType === 'digital'
    return this.updateGuest(id, { ...current, accessType: next, digitalIssued })
  },

  async setCardGiven(id, accessCardGiven) {
    return this.setAccessType(id, accessCardGiven ? 'physical' : 'none')
  },

  async collectDigital(id) {
    const current = await this.getGuest(id)
    if (!current) throw new Error('Guest not found.')
    if (!canCollectDigital(current)) {
      throw new Error('Physical card already given. This online pass is closed.')
    }
    if (current.accessType === 'digital') return current
    return this.setAccessType(id, 'digital')
  },

  async deleteGuests(ids) {
    const db = readDb()
    const remove = new Set(ids)
    db.guests = db.guests.filter((guest) => !remove.has(guest.id))
    writeDb(db)
  },
}
