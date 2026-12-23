import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth'
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore'
import { initializeApp, deleteApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirebase, readFirebaseConfig } from './firebaseApp'
import { randomCode } from './codes'
import { canCollectDigital, normalizeGuest, resolveAccessType, sanitizeGuestInput, validateGuest } from './guestModel'
import { normalizePhone } from './phones'

function fb() {
  const client = getFirebase()
  if (!client) throw new Error('Firebase is not configured.')
  return client
}

async function uniqueCode(db) {
  for (let i = 0; i < 50; i += 1) {
    const code = randomCode()
    const snap = await getDoc(doc(db, 'codes', code))
    if (!snap.exists()) return code
  }
  throw new Error('Could not generate a unique access code.')
}

async function assertUniquePhone(db, phoneKey, ignoreId) {
  const snap = await getDoc(doc(db, 'phones', phoneKey))
  if (snap.exists() && snap.data().guestId !== ignoreId) {
    throw new Error('That phone number is already on the guest list.')
  }
}

async function staffProfile(uid) {
  const { db } = fb()
  const snap = await getDoc(doc(db, 'admins', uid))
  if (!snap.exists()) return null
  return { id: uid, ...snap.data() }
}

export const firebaseStore = {
  mode: 'firebase',

  async getSetupState() {
    const { db } = fb()
    const snap = await getDoc(doc(db, 'meta', 'setup'))
    return { setupComplete: snap.exists(), hasStaff: snap.exists() }
  },

  async createFirstAdmin({ name, email, password }) {
    const { auth, db } = fb()
    const setup = await getDoc(doc(db, 'meta', 'setup'))
    if (setup.exists()) throw new Error('An admin already exists.')
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password)
    await setDoc(doc(db, 'admins', cred.user.uid), {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      role: 'admin',
    })
    await setDoc(doc(db, 'meta', 'setup'), { initialized: true, createdAt: Date.now() })
    return staffProfile(cred.user.uid)
  },

  async login(email, password) {
    const { auth } = fb()
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password)
    const profile = await staffProfile(cred.user.uid)
    if (!profile) {
      await signOut(auth)
      throw new Error('This account is not authorised for TiFe access.')
    }
    return profile
  },

  async logout() {
    await signOut(fb().auth)
  },

  async currentUser() {
    const { auth } = fb()
    if (auth.currentUser) return staffProfile(auth.currentUser.uid)
    return new Promise((resolve) => {
      const stop = onAuthStateChanged(auth, async (user) => {
        stop()
        resolve(user ? staffProfile(user.uid) : null)
      })
    })
  },

  async listStaff() {
    const snap = await getDocs(collection(fb().db, 'admins'))
    return snap.docs.map((item) => ({ id: item.id, ...item.data() }))
  },

  async addStaff({ name, email, password, role }) {
    const config = readFirebaseConfig()
    const secondary = initializeApp(config, `staff-${Date.now()}`)
    try {
      const cred = await createUserWithEmailAndPassword(getAuth(secondary), email.trim(), password)
      await setDoc(doc(fb().db, 'admins', cred.user.uid), {
        name: name.trim(),
        email: email.trim().toLowerCase(),
        role: role === 'gate' ? 'gate' : 'admin',
      })
      return { id: cred.user.uid, name: name.trim(), email: email.trim().toLowerCase(), role }
    } finally {
      await signOut(getAuth(secondary)).catch(() => {})
      await deleteApp(secondary)
    }
  },

  async removeStaff(id) {
    const staff = await this.listStaff()
    const target = staff.find((item) => item.id === id)
    const admins = staff.filter((item) => item.role === 'admin')
    if (target?.role === 'admin' && admins.length === 1) {
      throw new Error('Keep at least one admin.')
    }
    await deleteDoc(doc(fb().db, 'admins', id))
  },

  async listGuests() {
    const snap = await getDocs(collection(fb().db, 'guests'))
    return snap.docs
      .map((item) => normalizeGuest({ id: item.id, ...item.data() }))
      .sort((a, b) => a.name.localeCompare(b.name))
  },

  async getGuest(id) {
    const snap = await getDoc(doc(fb().db, 'guests', id))
    return snap.exists() ? normalizeGuest({ id: snap.id, ...snap.data() }) : null
  },

  async findByCode(code) {
    const snap = await getDoc(doc(fb().db, 'codes', code))
    if (!snap.exists()) return null
    return this.getGuest(snap.data().guestId)
  },

  async findByPhone(phone) {
    const snap = await getDoc(doc(fb().db, 'phones', normalizePhone(phone)))
    if (!snap.exists()) return null
    return this.getGuest(snap.data().guestId)
  },

  async createGuest(input) {
    const { db } = fb()
    const guest = sanitizeGuestInput(input)
    const error = validateGuest(guest)
    if (error) throw new Error(error)
    await assertUniquePhone(db, guest.phoneKey)
    const id = crypto.randomUUID()
    const code = await uniqueCode(db)
    const record = { ...guest, code, createdAt: Date.now(), updatedAt: Date.now() }
    const batch = writeBatch(db)
    batch.set(doc(db, 'guests', id), record)
    batch.set(doc(db, 'codes', code), { guestId: id })
    batch.set(doc(db, 'phones', guest.phoneKey), { guestId: id })
    await batch.commit()
    return { id, ...record }
  },

  async updateGuest(id, input) {
    const { db } = fb()
    const current = await this.getGuest(id)
    if (!current) throw new Error('Guest not found.')
    const guest = sanitizeGuestInput({ ...current, ...input })
    const error = validateGuest(guest)
    if (error) throw new Error(error)
    await assertUniquePhone(db, guest.phoneKey, id)

    const batch = writeBatch(db)
    batch.update(doc(db, 'guests', id), {
      ...guest,
      code: current.code,
      updatedAt: Date.now(),
    })
    if (current.phoneKey !== guest.phoneKey) {
      batch.delete(doc(db, 'phones', current.phoneKey))
      batch.set(doc(db, 'phones', guest.phoneKey), { guestId: id })
    }
    await batch.commit()
    return { ...current, ...guest, code: current.code }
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
    const { db } = fb()
    const current = await this.getGuest(id)
    if (!current) throw new Error('Guest not found.')
    if (!canCollectDigital(current)) {
      throw new Error('Physical card already given. This online pass is closed.')
    }
    if (current.accessType === 'digital') return current
    await updateDoc(doc(db, 'guests', id), {
      accessType: 'digital',
      accessCardGiven: false,
      digitalIssued: true,
      updatedAt: Date.now(),
    })
    return this.getGuest(id)
  },

  async deleteGuests(ids) {
    const { db } = fb()
    for (const id of ids) {
      const guest = await this.getGuest(id)
      if (!guest) continue
      const batch = writeBatch(db)
      batch.delete(doc(db, 'guests', id))
      batch.delete(doc(db, 'codes', guest.code))
      if (guest.phoneKey) batch.delete(doc(db, 'phones', guest.phoneKey))
      await batch.commit()
    }
  },
}
