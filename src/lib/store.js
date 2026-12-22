import { MODE_KEY } from './constants'
import { readFirebaseConfig } from './firebaseApp'
import { firebaseStore } from './firebaseStore'
import { localStore } from './localStore'

export function getMode() {
  if (readFirebaseConfig()) return 'firebase'
  const saved = localStorage.getItem(MODE_KEY)
  if (saved === 'local' || saved === 'firebase') return saved
  return ''
}

export function setMode(mode) {
  localStorage.setItem(MODE_KEY, mode)
}

export function getStore() {
  return getMode() === 'firebase' ? firebaseStore : localStore
}
