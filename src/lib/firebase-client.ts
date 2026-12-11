import { initializeApp, getApps } from 'firebase/app'
import { getMessaging, getToken, onMessage, type MessagePayload } from 'firebase/messaging'

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY!,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN!,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID!,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET!,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID!,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID!,
  measurementId: process.env.NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID,
}

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0]
const messaging = typeof window !== 'undefined' ? getMessaging(app) : null

const VAPID_KEY = (process.env.NEXT_PUBLIC_VAPID_KEY || '').trim()

export async function requestFcmToken(registration?: ServiceWorkerRegistration): Promise<string | null> {
  if (!messaging) return null
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return null

  try {
    return await getToken(messaging, {
      vapidKey: VAPID_KEY,
      serviceWorkerRegistration: registration,
    })
  } catch (err) {
    console.error('FCM token registration failed:', err)
    return null
  }
}

export function onForegroundMessage(cb: (payload: MessagePayload) => void) {
  if (!messaging) return
  onMessage(messaging, cb)
}
