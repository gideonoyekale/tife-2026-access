import { initializeApp, getApps } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'
import { getStorage } from 'firebase/storage'
import { FIREBASE_CONFIG_KEY } from './constants'
import { firebaseConfig } from '../firebaseConfig'

export function readFirebaseConfig() {
  const fromEnv = {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
  }
  if (fromEnv.apiKey && fromEnv.projectId && fromEnv.appId) return fromEnv
  if (firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.appId) return firebaseConfig

  try {
    const saved = JSON.parse(localStorage.getItem(FIREBASE_CONFIG_KEY) || 'null')
    if (saved?.apiKey && saved?.projectId && saved?.appId) return saved
  } catch {
    return null
  }
  return null
}

export function saveFirebaseConfig(config) {
  localStorage.setItem(FIREBASE_CONFIG_KEY, JSON.stringify(config))
}

export function getFirebase() {
  const config = readFirebaseConfig()
  if (!config) return null
  const app = getApps()[0] || initializeApp(config)
  return {
    app,
    auth: getAuth(app),
    db: getFirestore(app),
    storage: getStorage(app),
  }
}
