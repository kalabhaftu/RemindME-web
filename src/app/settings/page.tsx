'use client'

import { M3SelectField } from '@/components/ui/M3SelectField'
import { CustomCheckbox } from '@/components/forms/CustomCheckbox'

import { useState, useEffect, useRef, useSyncExternalStore } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import type { User } from '@supabase/supabase-js'
import { Save, Send, Trash2, ShieldAlert, Mail, Bell, LogOut, Download, CalendarDays, Copy, ExternalLink, Upload, Share2, MessageSquare, ShieldCheck, Users, RefreshCw, Palette, ChevronRight } from '@/components/ui/MaterialIcons'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/Modal'
import { AppShell } from '@/components/AppShell'
import { M3TimeField } from '@/components/ui/M3TimeField'
import { M3TextField } from '@/components/ui/M3TextField'
import { M3Button } from '@/components/ui/Button'
import { M3Disclosure } from '@/components/ui/M3Disclosure'
import { M3Snackbar } from '@/components/ui/M3Snackbar'

type BulkContact = { name: string; birthdate?: string }
const TELEGRAM_STATUS_CACHE = 'remindme.telegram.status.v1'
const TELEGRAM_STATUS_TTL = 5 * 60 * 1000

type DeliveryLogEntry = {
  channel: string
  status: string
  created_at: string | null
  scheduled_for: string
}

type TelegramStatus =
  | {
      hasToken: true
      maskedToken: string
      botUsername: string | null
      hasChatId: boolean
      maskedChatId: string | null
    }
  | { hasToken: false; needsReconnect?: boolean; botUsername?: string | null }

type PushPermissionState = 'checking' | 'unsupported' | NotificationPermission

const pushPermissionListeners = new Set<() => void>()

function getPushPermissionSnapshot(): PushPermissionState {
  if (typeof window === 'undefined') return 'checking'
  if (!('serviceWorker' in navigator) || !('Notification' in window)) return 'unsupported'
  return Notification.permission
}

function subscribeToPushPermission(onChange: () => void) {
  if (typeof window === 'undefined') return () => {}
  pushPermissionListeners.add(onChange)
  window.addEventListener('focus', onChange)
  return () => {
    pushPermissionListeners.delete(onChange)
    window.removeEventListener('focus', onChange)
  }
}

function notifyPushPermissionChanged() {
  for (const listener of pushPermissionListeners) listener()
}

function getErrorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message
  if (typeof error === 'object' && error !== null && 'message' in error && typeof error.message === 'string') {
    return error.message
  }
  return fallback
}

function parseVCardDate(value: string): string | undefined {
  const normalized = value.trim().replace(/^[^:]*:/, '').replace(/T.*$/, '')
  if (/^\d{8}$/.test(normalized)) {
    return `${normalized.slice(0, 4)}-${normalized.slice(4, 6)}-${normalized.slice(6, 8)}`
  }
  return /^\d{4}-\d{2}-\d{2}$/.test(normalized) ? normalized : undefined
}

function parseVCard(source: string): BulkContact[] {
  const unfolded = source.replace(/\r?\n[ \t]/g, '')
  return unfolded.split(/BEGIN:VCARD/i).slice(1).map(block => {
    const fields = new Map<string, string>()
    block.split(/\r?\n/).forEach(line => {
      const separator = line.indexOf(':')
      if (separator < 1) return
      const key = line.slice(0, separator).split(';')[0].toUpperCase()
      const value = line.slice(separator + 1).replace(/\\n/gi, ' ').replace(/\\,/g, ',').trim()
      if (value) fields.set(key, value)
    })
    const name = fields.get('FN') || fields.get('N')?.split(';').filter(Boolean).reverse().join(' ')
    if (!name) return null
    const birthdate = fields.get('BDAY') ? parseVCardDate(fields.get('BDAY')!) : undefined
    return birthdate ? { name, birthdate } : { name }
  }).filter((contact): contact is BulkContact => Boolean(contact?.name.trim()))
}

export default function SettingsPage() {
  const router = useRouter()
  const [timezone, setTimezone] = useState(Intl.DateTimeFormat().resolvedOptions().timeZone)
  const [telegramToken, setTelegramToken] = useState('')
  const [hasTelegramToken, setHasTelegramToken] = useState(false)
  const [loadingTelegram, setLoadingTelegram] = useState(true)
  const [maskedTelegramToken, setMaskedTelegramToken] = useState('')
  const [botUsername, setBotUsername] = useState<string | null>(null)
  const [hasChatId, setHasChatId] = useState(false)
  const [maskedChatId, setMaskedChatId] = useState('')
  const [chatIdInput, setChatIdInput] = useState('')
  const [detectingChatId, setDetectingChatId] = useState(false)
  const [loading, setLoading] = useState(false)
  const [loadingAccountSettings, setLoadingAccountSettings] = useState(true)
  const [accountSettingsError, setAccountSettingsError] = useState(false)
  const [logs, setLogs] = useState<DeliveryLogEntry[]>([])
  const [nudgeDelayHours, setNudgeDelayHours] = useState(4)
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null)
  const [currentUser, setCurrentUser] = useState<User | null>(null)
  const [calendarUrl, setCalendarUrl] = useState<string | null>(null)
  const [loadingCalendar, setLoadingCalendar] = useState(false)
  const pushPermission = useSyncExternalStore(subscribeToPushPermission, getPushPermissionSnapshot, () => 'checking')
  const [registeringPush, setRegisteringPush] = useState(false)
  const [pushRegisteredHere, setPushRegisteredHere] = useState(false)
  const importInputRef = useRef<HTMLInputElement>(null)
  const contactInputRef = useRef<HTMLInputElement>(null)
  const [importingContacts, setImportingContacts] = useState(false)
  const [restoreImportedSettings, setRestoreImportedSettings] = useState(false)
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
    isDestructive?: boolean;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {},
  })

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type })
  }
  
  const [defaultChannels, setDefaultChannels] = useState<Record<string, boolean>>({
    email: true,
    push: false,
    telegram: false,
    in_app: true,
  });
  const [defaultLeadTime, setDefaultLeadTime] = useState('at_time');
  const [defaultCustomTime, setDefaultCustomTime] = useState('09:00');
  
  const supabaseRef = useRef(createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ))
  const registeredRef = useRef(false)

  useEffect(() => {
    if (registeredRef.current) return
    registeredRef.current = true

    const supabase = supabaseRef.current

    fetch('/api/calendar/feed-url')
      .then(res => res.ok ? res.json() : null)
      .then(data => setCalendarUrl(data?.webcalUrl ?? null))

    // Load delivery logs
    supabase.from('delivery_log').select('*').order('scheduled_for', { ascending: false }).limit(10)
      .then(({ data }) => {
        if (data) setLogs(data)
      })

    const applyTelegramStatus = (data: TelegramStatus) => {
        if (data.hasToken) {
          setHasTelegramToken(true)
          setMaskedTelegramToken(data.maskedToken)
          setBotUsername(data.botUsername ?? null)
          setHasChatId(data.hasChatId ?? false)
          setMaskedChatId(data.maskedChatId ?? '')
        } else {
          setHasTelegramToken(false)
          setHasChatId(false)
        }
    }
    const cachedTelegram = sessionStorage.getItem(TELEGRAM_STATUS_CACHE)
    let shouldFetchTelegram = true
    if (cachedTelegram) {
      try {
        const cached = JSON.parse(cachedTelegram)
        applyTelegramStatus(cached.data)
        shouldFetchTelegram = Date.now() - cached.at >= TELEGRAM_STATUS_TTL
      } catch {
        sessionStorage.removeItem(TELEGRAM_STATUS_CACHE)
      }
    }
    if (shouldFetchTelegram) {
      setLoadingTelegram(cachedTelegram === null)
      fetch('/api/settings/telegram')
        .then(res => res.json())
        .then(data => {
          applyTelegramStatus(data)
          sessionStorage.setItem(TELEGRAM_STATUS_CACHE, JSON.stringify({ at: Date.now(), data }))
        })
        .finally(() => setLoadingTelegram(false))
    } else {
      setLoadingTelegram(false)
    }

    // Load defaults from local storage (fallback), then from Supabase
    const storedChannels = localStorage.getItem('defaultChannels');
    if (storedChannels) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Restore client-persisted values before the async Supabase load overrides them; a client initializer would break SSR hydration parity.
      setDefaultChannels(JSON.parse(storedChannels));
    }
    const storedLeadTime = localStorage.getItem('defaultLeadTime');
    if (storedLeadTime) {
      setDefaultLeadTime(storedLeadTime);
    }
    const storedCustomTime = localStorage.getItem('defaultCustomTime');
    if (storedCustomTime) {
      setDefaultCustomTime(storedCustomTime);
    }

    // Load account values before allowing a save; fallback values must not overwrite a slow remote read.
    const loadAccountSettings = async () => {
      try {
        const { data: { user }, error: userError } = await supabase.auth.getUser()
        if (userError || !user) throw userError ?? new Error('No authenticated user')

        setCurrentUser(user)
        const { data, error } = await supabase
          .from('user_settings')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle()
        if (error) throw error

        if (data) {
          if (data.timezone) setTimezone(data.timezone)
          if (data.nudge_delay_hours != null) setNudgeDelayHours(data.nudge_delay_hours)
          if (data.default_channels) setDefaultChannels(data.default_channels)
          if (data.default_lead_time) setDefaultLeadTime(data.default_lead_time)
          if (data.default_custom_time) setDefaultCustomTime(data.default_custom_time)
        }
      } catch {
        setAccountSettingsError(true)
      } finally {
        setLoadingAccountSettings(false)
      }
    }
    void loadAccountSettings()
  }, [])

  const enablePushNotifications = async () => {
    if (!('serviceWorker' in navigator) || !('Notification' in window)) {
      notifyPushPermissionChanged()
      return
    }
    if (Notification.permission === 'denied') {
      notifyPushPermissionChanged()
      return
    }

    setRegisteringPush(true)
    try {
      // Request permission directly from this click, before any async setup.
      const permission = Notification.permission === 'granted'
        ? 'granted'
        : await Notification.requestPermission()
      notifyPushPermissionChanged()
      if (permission !== 'granted') return

      const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/' })
      await navigator.serviceWorker.ready
      const { requestFcmToken } = await import('@/lib/firebase-client')
      const token = await requestFcmToken(registration)
      if (!token) throw new Error('Push registration did not return a device token.')

      const { data: { user } } = await supabaseRef.current.auth.getUser()
      if (!user) throw new Error('Sign in again before enabling push notifications.')

      const { error } = await supabaseRef.current.from('notification_channels').insert({
        user_id: user.id,
        channel: 'push',
        encrypted_token: token,
      })
      if (error && error.code !== '23505') throw error

      setPushRegisteredHere(true)
      showToast('Push notifications are ready on this browser.', 'success')
    } catch (error) {
      showToast(getErrorMessage(error, 'Could not enable push notifications.'), 'error')
    } finally {
      setRegisteringPush(false)
    }
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (loadingAccountSettings || accountSettingsError) {
      showToast('Saved settings could not be loaded. Reload before saving.', 'error')
      return
    }
    setLoading(true)
    const supabase = supabaseRef.current
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not logged in')
      
      // Handle telegram token submission
      if (telegramToken && !hasTelegramToken) {
        const res = await fetch('/api/settings/telegram', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: telegramToken })
        });
        if (!res.ok) {
          const err = await res.json();
          throw new Error(err.error || 'Failed to save telegram token');
        }
        const saveData = await res.json();
        setBotUsername(saveData.botUsername ?? null);
        
        // Refresh token status
        const refreshRes = await fetch('/api/settings/telegram');
        const refreshData = await refreshRes.json();
        sessionStorage.setItem(TELEGRAM_STATUS_CACHE, JSON.stringify({ at: Date.now(), data: refreshData }))
        if (refreshData.hasToken) {
          setHasTelegramToken(true);
          setMaskedTelegramToken(refreshData.maskedToken);
          setTelegramToken('');
        }
      }

      // Upsert user settings (synced globally)
      const { error: settingsError } = await supabase.from('user_settings').upsert({
        user_id: user.id,
        timezone,
        nudge_delay_hours: nudgeDelayHours,
        default_channels: defaultChannels,
        default_lead_time: defaultLeadTime,
        default_custom_time: defaultCustomTime,
      })
      if (settingsError) throw settingsError
      
      // Also cache locally for offline access
      localStorage.setItem('defaultChannels', JSON.stringify(defaultChannels));
      localStorage.setItem('defaultLeadTime', defaultLeadTime);
      localStorage.setItem('defaultCustomTime', defaultCustomTime);
      
      showToast('Settings saved successfully!', 'success')
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : 'Unknown error'
      showToast(msg, 'error')
    } finally {
      setLoading(false)
    }
  }

  const testChannel = async (channel: string) => {
    try {
      const res = await fetch(`/api/channels/${channel}/test`, { method: 'POST' })
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        throw new Error(errorData.error || 'Failed to send test notification')
      }
      showToast(`Test notification sent via ${channel}!`, 'success')
    } catch (err: unknown) {
      showToast(getErrorMessage(err, 'Failed to send test notification'), 'error')
    }
  }

  const detectChatId = async () => {
    setDetectingChatId(true)
    try {
      const res = await fetch('/api/settings/telegram/chat-id', { method: 'PUT' })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Detection failed')
      setHasChatId(true)
      setMaskedChatId(data.chatId ? `***${String(data.chatId).slice(-4)}` : '****')
      showToast('Chat ID detected and saved!', 'success')
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Detection failed', 'error')
    } finally {
      setDetectingChatId(false)
    }
  }

  const saveChatId = async () => {
    if (!chatIdInput.trim()) return
    setLoading(true)
    try {
      const res = await fetch('/api/settings/telegram/chat-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chatId: chatIdInput.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to save')
      setHasChatId(true)
      setMaskedChatId(`***${chatIdInput.trim().slice(-4)}`)
      setChatIdInput('')
      sessionStorage.removeItem(TELEGRAM_STATUS_CACHE)
      showToast('Chat ID saved!', 'success')
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Failed to save', 'error')
    } finally {
      setLoading(false)
    }
  }

  const deleteTelegramToken = async () => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Telegram Token?',
      message: 'Are you sure you want to delete your Telegram token?',
      isDestructive: true,
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        setLoading(true);
        try {
          const res = await fetch('/api/settings/telegram', { method: 'DELETE' });
          if (!res.ok) throw new Error('Failed to delete token');
          setHasTelegramToken(false);
          setMaskedTelegramToken('');
          setBotUsername(null);
          setHasChatId(false);
          setMaskedChatId('');
          setTelegramToken('');
          sessionStorage.removeItem(TELEGRAM_STATUS_CACHE)
          showToast('Telegram token deleted', 'success');
        } catch (err: unknown) {
          showToast(getErrorMessage(err, 'Failed to delete Telegram token'), 'error');
        } finally {
          setLoading(false);
        }
      }
    });
  }

  const deleteAccount = async () => {
    setConfirmModal({
      isOpen: true,
      title: 'Delete Account?',
      message: 'Are you sure you want to completely delete your account? This will cascade delete all your reminders and revoke external tokens.',
      isDestructive: true,
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        try {
          const res = await fetch('/api/account', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ confirmation: 'DELETE' }),
          })
          if (res.ok) {
            await supabaseRef.current.auth.signOut()
            router.push('/login')
          } else {
            const errorData = await res.json().catch(() => ({}))
            showToast(errorData.error || 'Failed to delete account', 'error')
          }
        } catch {
          showToast('Error deleting account', 'error')
        }
      }
    });
  }

  const exportData = async () => {
    try {
      const res = await fetch('/api/account/export')
      if (!res.ok) throw new Error('Export failed')
      const payload = await res.json()
      if (!Array.isArray(payload.reminders)) throw new Error('The account export could not be read')
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `remindme-export-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      showToast('Data exported successfully', 'success')
    } catch {
      showToast('Failed to export data', 'error')
    }
  }

  const importData = async (file: File) => {
    try {
      if (!file.name.toLowerCase().endsWith('.json')) throw new Error('Only JSON exports are supported')
      const backup = JSON.parse(await file.text()) as {
        settings?: {
          timezone: string
          nudge_delay_hours: number
          default_channels: Record<string, boolean>
          default_lead_time: string
          default_custom_time: string
        } | null
      }
      const res = await fetch('/api/account/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...backup, restoreSettings: restoreImportedSettings }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Import failed')
      const imported = typeof data.imported === 'number' ? data.imported : 0
      const skipped = typeof data.skipped === 'number' ? data.skipped : 0
      const errorCount = Array.isArray(data.errors) ? data.errors.length : 0
      const settingsRestored = data.settingsRestored === true
      if (settingsRestored && backup.settings) {
        setTimezone(backup.settings.timezone)
        setNudgeDelayHours(backup.settings.nudge_delay_hours)
        setDefaultChannels(backup.settings.default_channels)
        setDefaultLeadTime(backup.settings.default_lead_time)
        setDefaultCustomTime(backup.settings.default_custom_time)
        try {
          localStorage.setItem('defaultChannels', JSON.stringify(backup.settings.default_channels))
          localStorage.setItem('defaultLeadTime', backup.settings.default_lead_time)
          localStorage.setItem('defaultCustomTime', backup.settings.default_custom_time)
        } catch {
          // The account-level settings were restored remotely; local cache may be unavailable.
        }
      }
      if (!imported && !skipped && !errorCount && !settingsRestored) {
        showToast('This JSON file contains no reminders.', 'error')
        return
      }
      const summary = `Imported ${imported} reminders; skipped ${skipped} duplicates${settingsRestored ? '; account settings restored' : ''}`
      showToast(
        errorCount ? `${summary}; ${errorCount} items could not be restored.` : summary,
        errorCount ? 'error' : 'success',
      )
      router.refresh()
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Import failed', 'error')
    }
  }

  const importContacts = async (file: File) => {
    setImportingContacts(true)
    try {
      if (!/\.(vcf|vcard)$/i.test(file.name)) throw new Error('Choose a .vcf contact export')
      const contacts = parseVCard(await file.text())
      if (!contacts.length) throw new Error('No contacts found in this file')
      const res = await fetch('/api/contacts/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contacts }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Contact import failed')
      showToast(`Imported ${data.imported}; birthdays found: ${data.withBirthday}; missing: ${data.withoutBirthday}; duplicates skipped: ${data.skipped}`, 'success')
      router.refresh()
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Contact import failed', 'error')
    } finally {
      setImportingContacts(false)
      if (contactInputRef.current) contactInputRef.current.value = ''
    }
  }

  const copyCalendarUrl = async () => {
    if (!calendarUrl) return
    await navigator.clipboard.writeText(calendarUrl)
    showToast('Webcal link copied', 'success')
  }

  const rotateCalendarUrl = async () => {
    setLoadingCalendar(true)
    try {
      const res = await fetch('/api/calendar/feed-url', { method: 'POST' })
      const data = await res.json()
      if (!res.ok || !data.webcalUrl) throw new Error(data.error || 'Could not regenerate calendar link')
      setCalendarUrl(data.webcalUrl)
      showToast('Calendar link regenerated', 'success')
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not regenerate calendar link', 'error')
    } finally {
      setLoadingCalendar(false)
    }
  }

  const shareApp = async () => {
    const shareData = { title: 'RemindME', text: 'Reminders that stay close.', url: window.location.origin }
    if (navigator.share) {
      await navigator.share(shareData).catch(() => {})
    } else {
      await navigator.clipboard.writeText(window.location.origin)
      showToast('App link copied', 'success')
    }
  }

  const logoutAllDevices = async () => {
    setConfirmModal({
      isOpen: true,
      title: 'Sign Out All Devices?',
      message: 'Sign out on all devices? You will need to log in again everywhere.',
      isDestructive: true,
      onConfirm: async () => {
        setConfirmModal(prev => ({ ...prev, isOpen: false }));
        try {
          localStorage.removeItem('defaultPrefsMatrix')
          localStorage.removeItem('defaultChannels')
          localStorage.removeItem('defaultLeadTime')
          localStorage.removeItem('defaultCustomTime')
        } catch {}
        const { error } = await supabaseRef.current.auth.signOut({ scope: 'global' })
        if (error) showToast(error.message, 'error')
        else {
          router.refresh()
          window.location.href = '/login'
        }
      }
    });
  }

  return (
    <AppShell title="Settings">
      <div className="mx-auto grid w-full max-w-3xl gap-5">
        <header className="grid gap-2">
          <h1 className="m3-page-title">Settings</h1>
          <p className="m3-page-description">Manage reminders, notification channels, calendar connections, and your account.</p>
        </header>
        <Link className="m3-card m3-appearance-entry" href="/settings/appearance">
          <span className="m3-appearance-entry-icon"><Palette size={21} aria-hidden="true" /></span>
          <span className="min-w-0 flex-1">
            <span className="m3-type-title-medium-emphasized block text-on-surface">Appearance</span>
            <span className="m3-type-body-medium mt-1 block text-on-surface-variant">Theme, color, density, motion, and navigation</span>
          </span>
          <ChevronRight size={20} aria-hidden="true" />
        </Link>

        {/* Telegram Bot Setup */}
        <section aria-labelledby="telegram-heading" className="m3-card grid gap-5 p-4 sm:p-6">
          <h2 id="telegram-heading" className="m3-section-title">Telegram Bot Setup</h2>
          <ol className="m3-section-supporting list-decimal space-y-1 ps-5">
            <li>Message <a href="https://t.me/BotFather" target="_blank" rel="noreferrer" className="font-semibold text-primary underline-offset-4 hover:underline">@BotFather</a> on Telegram.</li>
            <li>Send <code className="rounded bg-surface-container-high px-1.5 py-0.5">/newbot</code> and follow the instructions to create your own bot.</li>
            <li>Copy the HTTP API token and paste it below. You own this bot completely.</li>
          </ol>
          
          {loadingTelegram ? (
            <div className="flex min-h-24 items-center justify-center gap-3 text-sm text-on-surface-variant" role="status" aria-live="polite">
              <span className="size-7 animate-spin rounded-full border-2 border-outline border-t-primary motion-reduce:animate-none" aria-hidden="true" />
              Loading Telegram connection status…
            </div>
          ) : hasTelegramToken ? (
            <div className="space-y-4">
              <div className="grid min-w-0 gap-4 rounded-2xl border border-outline-variant bg-surface-container p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div className="grid min-w-0 gap-1">
                  <div className="m3-type-label-large-emphasized text-on-surface-variant">Saved token</div>
                  <div className="font-mono text-sm text-on-surface">{maskedTelegramToken}</div>
                  {botUsername && (
                    <a
                      href={`https://t.me/${botUsername}`}
                      target="_blank"
                      rel="noreferrer"
                      className="m3-type-label-large-emphasized inline-flex min-h-12 items-center gap-2 text-primary underline-offset-4 hover:underline"
                    >
                      <span>@{botUsername}</span>
                      <ExternalLink size={15} aria-hidden="true" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                </div>
                <M3Button
                  type="button"
                  onClick={deleteTelegramToken}
                  disabled={loading}
                  className="m3-button m3-button-danger w-full sm:w-auto"
                >
                  <Trash2 size={18} aria-hidden="true" /> Delete token
                </M3Button>
              </div>
              <p className="text-sm text-on-surface-variant">To update your token, delete the existing one first.</p>

              <div className="grid gap-4 border-t border-outline-variant pt-5">
                <h3 className="m3-type-title-medium-emphasized text-on-surface">Chat ID</h3>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  4. Open your bot in Telegram and send <code>/start</code>.<br/>
                  5. Click Detect below, or paste your Chat ID manually.
                </p>
                {hasChatId ? (
                  <div className="grid gap-3 rounded-2xl border border-outline-variant bg-surface-container p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                    <div className="grid gap-1">
                      <div className="m3-type-label-large-emphasized text-on-surface-variant">Saved Chat ID</div>
                      <div className="mt-1 font-mono text-sm text-on-surface">{maskedChatId}</div>
                    </div>
                    <M3Button type="button" onClick={detectChatId} disabled={detectingChatId}
                      className="m3-button m3-button-outlined w-full sm:w-auto">
                      {detectingChatId ? 'Detecting…' : 'Re-detect'}
                    </M3Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <M3Button
                      type="button" 
                      onClick={detectChatId} 
                      disabled={detectingChatId}
                      className="m3-button m3-button-outlined w-full"
                    >
                      {detectingChatId ? 'Detecting Chat ID…' : 'Detect Chat ID from /start message'}
                    </M3Button>
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                      <M3TextField
                        id="telegram-chat-id"
                        label="Telegram Chat ID"
                        value={chatIdInput}
                        onChange={e => setChatIdInput(e.target.value)}
                        placeholder="Or paste Chat ID manually"
                        controlClassName="font-mono"
                      />
                      <M3Button
                        type="button" 
                        onClick={saveChatId} 
                        disabled={loading || !chatIdInput.trim()}
                        className="m3-button w-full sm:w-auto"
                      >
                        Save
                      </M3Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              <M3TextField
                id="telegram-token"
                label="Telegram Bot Token"
                type="text"
                value={telegramToken}
                onChange={(e) => setTelegramToken(e.target.value)}
                placeholder="123456789:ABCdefGHIjklmNOPqrstUVwxyZ"
                controlClassName="font-mono"
              />

              <M3Button
                type="submit"
                disabled={loading || loadingAccountSettings || accountSettingsError || !telegramToken}
                className="m3-button w-full sm:w-fit"
              >
                <Save size={14} />
                {loading ? 'Saving...' : 'Save Token'}
              </M3Button>
            </form>
          )}
        </section>

        {/* Timezone */}
        <section aria-labelledby="timezone-heading" className="m3-card grid gap-4 p-4 sm:p-6">
          <h2 id="timezone-heading" className="m3-section-title">Timezone</h2>
          <p className="m3-section-supporting">
            Used to resolve reminder times. Auto-detected from your browser.
          </p>
          <label htmlFor="settings-timezone" className="grid gap-2 m3-type-label-large text-on-surface">
            Timezone
            <M3SelectField
              id="settings-timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
            >
              {Intl.supportedValuesOf('timeZone').map(tz => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </M3SelectField>
          </label>
          <M3Button
            onClick={handleSave}
            disabled={loading || loadingAccountSettings || accountSettingsError}
            type="button"
            className="m3-button mt-2 w-full sm:w-fit"
          >
            {loading ? 'Saving...' : 'Save Timezone'}
          </M3Button>
        </section>

        {/* Global Notification Defaults */}
        <section aria-labelledby="defaults-heading" className="m3-card grid gap-5 p-4 sm:p-6">
          <h2 id="defaults-heading" className="m3-section-title">Global Notification Defaults</h2>
          <p className="m3-section-supporting">
            These settings will be inherited by new reminders unless you override them per-item.
          </p>
          {loadingAccountSettings ? (
            <p role="status" className="m3-section-supporting">Loading your saved account settings…</p>
          ) : accountSettingsError ? (
            <p role="alert" className="m3-section-supporting">Saved account settings could not be loaded. Reload before saving.</p>
          ) : null}
          
          <div className="space-y-6">
            <div>
              <fieldset className="grid gap-3 border-0 p-0">
                <legend className="m3-type-label-large-emphasized text-on-surface">Default channels</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                {['email', 'push', 'telegram', 'in_app'].map(ch => (
                  <CustomCheckbox
                    key={ch}
                    checked={defaultChannels[ch] || false}
                    label={ch.replace('_', '-').replace(/^./, (letter) => letter.toUpperCase())}
                    onChange={(checked) => setDefaultChannels({ ...defaultChannels, [ch]: checked })}
                    className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-4 py-2 text-on-surface"
                  />
                ))}
                </div>
              </fieldset>
            </div>

            <div>
              <label htmlFor="default-lead-time" className="m3-type-label-large-emphasized grid gap-2 text-on-surface">
                Default timing
                <M3SelectField
                  id="default-lead-time"
                  value={defaultLeadTime}
                  onChange={(e) => setDefaultLeadTime(e.target.value)}
                >
                  <option value="at_time">At time of event</option>
                  <option value="morning_of">Morning of</option>
                  <option value="noon_of">Noon of</option>
                  <option value="evening_of">Evening of</option>
                  <option value="custom">Custom Time</option>
                </M3SelectField>
              </label>
              {defaultLeadTime === 'custom' && (
                <div className="grid gap-2 m3-type-label-large text-on-surface">
                  <M3TimeField
                    id="default-custom-time"
                    label="Custom reminder time"
                    value={defaultCustomTime}
                    onChange={setDefaultCustomTime}
                  />
                </div>
              )}
            </div>

            <div>
              <M3TextField
                id="settings-nudge-delay"
                label="Escalation nudge delay (hours)"
                type="number"
                min="1"
                max="72"
                value={nudgeDelayHours}
                onChange={(e) => setNudgeDelayHours(parseInt(e.target.value) || 4)}
                controlClassName="sm:max-w-xs"
              />
              <p className="text-sm text-on-surface-variant">Time to wait before sending a follow-up nudge if a task is not marked done.</p>
            </div>
            
            <M3Button
              onClick={handleSave}
              disabled={loading || loadingAccountSettings || accountSettingsError}
              type="button"
              className="m3-button w-full sm:w-fit"
            >
              {loading ? 'Saving...' : 'Save Defaults'}
            </M3Button>
          </div>
        </section>

        <section aria-labelledby="browser-push-heading" className="m3-card grid gap-4 p-4 sm:p-6">
          <div>
            <h2 id="browser-push-heading" className="m3-section-title">Browser push notifications</h2>
            <p role="status" className="mt-2 text-sm text-on-surface-variant">
              {pushPermission === 'checking' && 'Checking browser notification support…'}
              {pushPermission === 'unsupported' && 'This browser does not support push notifications.'}
              {pushPermission === 'default' && 'Push permission is off. Choose Enable to ask this browser for permission.'}
              {pushPermission === 'denied' && 'Notifications are blocked in browser settings. Change that permission before enabling push.'}
              {pushPermission === 'granted' && (pushRegisteredHere
                ? 'Push notifications are registered for this browser.'
                : 'Notification permission is allowed on this browser.')}
            </p>
          </div>
          {pushPermission !== 'unsupported' && pushPermission !== 'denied' && (
            <M3Button
              type="button"
              className="m3-button m3-button-outlined w-full sm:w-fit"
              onClick={enablePushNotifications}
              disabled={registeringPush || pushPermission === 'checking'}
              aria-busy={registeringPush}
            >
              <Bell size={18} aria-hidden="true" />
              {registeringPush
                ? 'Enabling push…'
                : pushRegisteredHere
                  ? 'Refresh this browser'
                  : pushPermission === 'granted'
                    ? 'Register this browser'
                    : 'Enable push notifications'}
            </M3Button>
          )}
        </section>

        {/* Testing & Diagnostics */}
        <section aria-labelledby="test-notifications-heading" className="m3-card grid gap-4 p-4 sm:p-6">
          <h2 id="test-notifications-heading" className="m3-section-title">Test Notifications</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <M3Button
              type="button"
              onClick={() => testChannel('email')}
              className="m3-button m3-button-outlined w-full"
            >
              <Mail size={18} aria-hidden="true" /> Email
            </M3Button>
            <M3Button
              type="button"
              onClick={() => testChannel('push')}
              className="m3-button m3-button-outlined w-full"
            >
              <Bell size={18} aria-hidden="true" /> Push
            </M3Button>
            <M3Button
              type="button"
              onClick={() => testChannel('telegram')}
              className="m3-button m3-button-outlined w-full"
            >
              <Send size={18} aria-hidden="true" /> Telegram
            </M3Button>
          </div>
        </section>

        {/* Delivery Logs */}
        <section aria-labelledby="delivery-logs-heading" className="m3-card grid gap-4 p-4 sm:p-6">
          <h2 id="delivery-logs-heading" className="m3-section-title">Recent Delivery Logs</h2>
          {logs.length === 0 ? (
            <p className="rounded-2xl bg-surface-container p-4 text-sm text-on-surface-variant" role="status">No logs available.</p>
          ) : (
            <div className="space-y-3">
              {logs.map((log, i) => (
                <div key={i} className="grid gap-2 rounded-2xl border border-outline-variant bg-surface-container p-4 text-sm sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-on-surface capitalize font-semibold">{log.channel}</span>
                    <span className="mx-2 text-on-surface-variant">•</span>
                    <span className={log.status === 'sent' ? 'text-success font-semibold' : 'text-error font-semibold'}>{log.status}</span>
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    {new Date(log.created_at || log.scheduled_for).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section aria-labelledby="calendar-heading" className="m3-card grid gap-4 p-4 sm:p-6">
          <h2 id="calendar-heading" className="m3-section-title flex items-center gap-2"><CalendarDays size={20} aria-hidden="true" /> Calendar subscription</h2>
          <p className="m3-section-supporting">Subscribe once; calendar apps refresh this read-only feed with your reminder dates.</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <M3Button type="button" onClick={copyCalendarUrl} disabled={!calendarUrl} className="m3-button m3-button-outlined w-full"><Copy size={18} aria-hidden="true" /> Copy webcal link</M3Button>
            {calendarUrl && <a href={calendarUrl} className="m3-button m3-button-outlined w-full"><ExternalLink size={18} aria-hidden="true" /> Open calendar app</a>}
            <M3Button type="button" onClick={rotateCalendarUrl} disabled={loadingCalendar} className="m3-button m3-button-tonal w-full"><RefreshCw size={18} aria-hidden="true" /> {loadingCalendar ? 'Regenerating…' : 'Regenerate link'}</M3Button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <M3Disclosure summary="Google Calendar setup">
              <ol className="list-decimal space-y-1 ps-5 m3-type-body-medium text-on-surface-variant">
                <li>Open Google Calendar.</li>
                <li>Open Other calendars and choose Add by URL.</li>
                <li>Paste the copied webcal link and add the calendar.</li>
              </ol>
            </M3Disclosure>
            <M3Disclosure summary="Outlook Calendar setup">
              <ol className="list-decimal space-y-1 ps-5 m3-type-body-medium text-on-surface-variant">
                <li>Open Outlook Calendar.</li>
                <li>Choose Add calendar and Subscribe from web.</li>
                <li>Paste the copied webcal link and subscribe.</li>
              </ol>
            </M3Disclosure>
          </div>
        </section>

        <section aria-labelledby="contact-import-heading" className="m3-card grid gap-4 p-4 sm:p-6">
          <h2 id="contact-import-heading" className="m3-section-title flex items-center gap-2"><Users size={20} aria-hidden="true" /> Import all contacts</h2>
          <p className="m3-section-supporting">Export your contacts once as a vCard file, then import the whole file here. RemindME checks every contact for a birthday, creates people with or without birthday data, and skips duplicate names.</p>
          <input ref={contactInputRef} type="file" accept=".vcf,.vcard,text/vcard" className="hidden" onChange={e => e.target.files?.[0] && importContacts(e.target.files[0])} />
          <M3Button type="button" disabled={importingContacts} onClick={() => contactInputRef.current?.click()} className="m3-button m3-button-outlined w-full sm:w-fit">
            <Upload size={18} aria-hidden="true" /> {importingContacts ? 'Importing contacts…' : 'Choose contact export'}
          </M3Button>
          <p className="text-sm leading-relaxed text-on-surface-variant">The web app accepts vCard files so your browser never grants RemindME access to your full address book.</p>
        </section>

        <section aria-labelledby="support-heading" className="m3-card grid gap-4 p-4 sm:p-6">
          <h2 id="support-heading" className="m3-section-title flex items-center gap-2"><ShieldCheck size={20} aria-hidden="true" /> About &amp; support</h2>
          <p className="m3-section-supporting">RemindME keeps important dates close without making them noisy.</p>
          <p className="text-sm text-on-surface-variant">Version {process.env.NEXT_PUBLIC_APP_VERSION || 'web'}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <M3Button type="button" onClick={shareApp} className="m3-button m3-button-outlined w-full"><Share2 size={18} aria-hidden="true" /> Share RemindME</M3Button>
            <a href="mailto:kalabhaftu1@gmail.com?subject=RemindME%20feedback" className="m3-button m3-button-outlined w-full"><MessageSquare size={18} aria-hidden="true" /> Send feedback</a>
            <a href="/terms" className="m3-button m3-button-outlined w-full">Terms</a>
            <a href="/privacy" className="m3-button m3-button-outlined w-full">Privacy</a>
          </div>
        </section>

        {/* Account & Sessions */}
        <section aria-labelledby="account-heading" className="m3-card grid gap-5 p-4 sm:p-6">
          <h2 id="account-heading" className="m3-section-title">Account &amp; Sessions</h2>
          <p className="m3-section-supporting">
            Manage your account data and active sessions.
          </p>

          <div className="space-y-6">
            {currentUser && (
              <div className="grid gap-3 rounded-2xl border border-outline-variant bg-surface-container p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                <div className="grid min-w-0 gap-1">
                  <div className="m3-type-title-medium-emphasized text-on-surface">Current session</div>
                  <div className="break-all text-sm text-on-surface">{currentUser.email}</div>
                  <div className="text-sm text-on-surface-variant">
                    Last signed in: {currentUser.last_sign_in_at ? new Date(currentUser.last_sign_in_at).toLocaleString() : 'Unknown'}
                  </div>
                </div>
                <div className="inline-flex min-h-8 w-fit items-center rounded-full bg-secondary-container px-3 text-xs font-semibold text-on-secondary-container" role="status">
                  Active now
                </div>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2">
              <M3Button type="button" onClick={exportData} className="m3-button m3-button-outlined w-full">
                <Download size={18} aria-hidden="true" /> Export Data
              </M3Button>
              <input ref={importInputRef} type="file" accept="application/json,.json" className="hidden" onChange={e => e.target.files?.[0] && importData(e.target.files[0])} />
              <M3Button type="button" onClick={() => importInputRef.current?.click()} className="m3-button m3-button-outlined w-full">
                <Upload size={18} aria-hidden="true" /> Import JSON
              </M3Button>
              <div className="sm:col-span-2">
                <CustomCheckbox
                  checked={restoreImportedSettings}
                  onChange={setRestoreImportedSettings}
                  label="Also restore account settings from the backup"
                />
                <p className="m3-section-supporting">When enabled, importing a backup replaces your current timezone and reminder defaults with the saved values.</p>
              </div>
              <M3Button type="button" onClick={logoutAllDevices} className="m3-button m3-button-tonal w-full">
                <LogOut size={18} aria-hidden="true" /> Sign Out All Devices
              </M3Button>
              <M3Button type="button"
                onClick={async () => {
                  try {
                    localStorage.removeItem('defaultPrefsMatrix')
                    localStorage.removeItem('defaultChannels')
                    localStorage.removeItem('defaultLeadTime')
                    localStorage.removeItem('defaultCustomTime')
                  } catch {}
                  await supabaseRef.current.auth.signOut()
                  router.refresh()
                  window.location.href = '/login'
                }}
                className="m3-button m3-button-outlined w-full">
                <LogOut size={18} aria-hidden="true" /> Sign Out Current
              </M3Button>
            </div>
          </div>
        </section>

        {/* Danger Zone */}
        <section aria-labelledby="danger-zone-heading" className="grid gap-4 rounded-3xl border border-error bg-error-container p-4 sm:p-6">
          <h2 id="danger-zone-heading" className="m3-type-title-large-emphasized flex items-center gap-2 text-on-error-container">
            <ShieldAlert size={20} aria-hidden="true" /> Danger Zone
          </h2>
          <p className="text-sm leading-relaxed text-on-error-container">
            Permanently delete your account, all reminders, and revoke all external tokens. This action cannot be undone.
          </p>
          <M3Button
            onClick={deleteAccount}
            type="button"
            className="m3-button m3-button-danger w-full sm:w-fit"
          >
            <Trash2 size={18} aria-hidden="true" />
            Delete Account
          </M3Button>
        </section>

      </div>

      <M3Snackbar
        message={toast?.message ?? ''}
        tone={toast?.type ?? 'info'}
        durationMs={3000}
        onDismiss={() => setToast(null)}
      />

      <Modal 
        isOpen={confirmModal.isOpen} 
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))} 
        title={confirmModal.title}
        descriptionId="settings-confirm-description"
      >
        <p id="settings-confirm-description" className="mb-6 text-sm text-on-surface-variant">{confirmModal.message}</p>
        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <M3Button
            onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
            type="button"
            className="m3-button m3-button-text w-full sm:w-auto"
          >
            Cancel
          </M3Button>
          <M3Button
            onClick={confirmModal.onConfirm}
            type="button"
            className={`m3-button w-full sm:w-auto ${
              confirmModal.isDestructive 
                ? 'm3-button-danger'
                : ''
            }`}
          >
            Confirm
          </M3Button>
        </div>
      </Modal>
    </AppShell>
  )
}
