'use client'

import { Button, Card, Checkbox, Dialog, LoadingIndicator, Select, SelectOption, Snackbar, TextField, Timepicker } from 'material/react'

import { useState, useEffect, useRef, useSyncExternalStore } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import type { User } from '@supabase/supabase-js'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AppShell } from '@/components/AppShell'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { symbolMarkup } from '@/components/dashboard-icons'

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
  const [customTimeOpen, setCustomTimeOpen] = useState(false);
  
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
    const validatedNudgeDelay = Number(nudgeDelayHours)
    if (!Number.isInteger(validatedNudgeDelay) || validatedNudgeDelay < 1 || validatedNudgeDelay > 72) {
      showToast('Choose a nudge delay between 1 and 72 hours.', 'error')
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
        nudge_delay_hours: validatedNudgeDelay,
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
          <h1 className="sr-only">Settings</h1>
        </header>
        <Card variant="filled" fullWidth>
          <Link className="m3-appearance-entry" href="/settings/appearance">
            <span className="m3-appearance-entry-icon"><MaterialSymbol name="palette" size={21} ariaHidden /></span>
            <span className="min-w-0 flex-1">
              <span className="m3-type-title-medium-emphasized block text-on-surface">Appearance</span>
              <span className="m3-type-body-medium mt-1 block text-on-surface-variant">Theme, color, density, motion, and navigation</span>
            </span>
            <MaterialSymbol name="chevron_right" size={20} ariaHidden />
          </Link>
        </Card>

        {/* Telegram Bot Setup */}
        <Card variant="filled" fullWidth>
          <section aria-labelledby="telegram-heading" className="grid gap-5">
            <h2 id="telegram-heading" className="m3-section-title">Telegram Bot Setup</h2>
          <ol className="m3-section-supporting list-decimal space-y-1 ps-5">
            <li>Message <a href="https://t.me/BotFather" target="_blank" rel="noreferrer" className="font-medium text-primary underline-offset-4 hover:underline">@BotFather</a> on Telegram.</li>
            <li>Send <code className="rounded bg-surface-container-high px-1.5 py-0.5">/newbot</code> and follow the instructions to create your own bot.</li>
            <li>Copy the HTTP API token and paste it below. You own this bot completely.</li>
          </ol>
          
          {loadingTelegram ? (
            <div className="flex min-h-24 items-center justify-center gap-3 text-sm text-on-surface-variant" role="status" aria-live="polite">
              <LoadingIndicator ariaLabel="Loading settings" />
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
                      <MaterialSymbol name="open_in_new" size={15} ariaHidden />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                </div>
                <Button
                  type="button"
                  onClick={deleteTelegramToken}
                  disabled={loading}
                  icon={symbolMarkup('delete', 18)}
                  className="m3-button-danger justify-self-start"
                >
                  Delete token
                </Button>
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
                    <Button type="button" onClick={detectChatId} disabled={detectingChatId}
                      variant="outlined">
                      {detectingChatId ? 'Detecting…' : 'Re-detect'}
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <Button
                      type="button" 
                      onClick={detectChatId} 
                      disabled={detectingChatId}
                      variant="outlined"
                    >
                      {detectingChatId ? 'Detecting Chat ID…' : 'Detect Chat ID from /start message'}
                    </Button>
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                      <TextField
                        variant="outlined"
                        id="telegram-chat-id"
                        label="Telegram Chat ID"
                        value={chatIdInput}
                        onInput={e => setChatIdInput(e.detail.value)}
                        placeholder="Or paste Chat ID manually"
                        className="w-full font-mono"
                      />
                      <Button
                        type="button" 
                        onClick={saveChatId} 
                        disabled={loading || !chatIdInput.trim()}
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              <TextField
                variant="outlined"
                id="telegram-token"
                label="Telegram Bot Token"
                type="text"
                value={telegramToken}
                onInput={(e) => setTelegramToken(e.detail.value)}
                placeholder="123456789:ABCdefGHIjklmNOPqrstUVwxyZ"
                className="w-full font-mono"
              />

              <Button
                type="submit"
                icon={symbolMarkup('save', 16)}
                loading={loading}
                disabled={loading || loadingAccountSettings || accountSettingsError || !telegramToken}
              >
                {loading ? 'Saving...' : 'Save Token'}
              </Button>
            </form>
          )}
          </section>
        </Card>

        {/* Timezone */}
        <Card variant="filled" fullWidth>
          <section aria-labelledby="timezone-heading" className="grid gap-4">
          <h2 id="timezone-heading" className="m3-section-title">Timezone</h2>
          <p className="m3-section-supporting">
            Used to resolve reminder times. Auto-detected from your browser.
          </p>
          <Select
            id="settings-timezone"
            className="w-full"
            variant="outlined"
            popupSurface="expressive"
            label="Timezone"
            value={timezone}
            onChange={(event) => setTimezone(event.detail.value ?? timezone)}
          >
            {Intl.supportedValuesOf('timeZone').map(tz => (
              <SelectOption key={tz} value={tz}>{tz}</SelectOption>
            ))}
          </Select>
          <Button
            onClick={handleSave}
            loading={loading}
            disabled={loading || loadingAccountSettings || accountSettingsError}
            type="button"
            className="mt-2"
          >
            {loading ? 'Saving...' : 'Save Timezone'}
          </Button>
          </section>
        </Card>

        {/* Global Notification Defaults */}
        <Card variant="filled" fullWidth>
          <section aria-labelledby="defaults-heading" className="grid gap-5">
          <h2 id="defaults-heading" className="m3-section-title">Global Notification Defaults</h2>
          <p className="m3-section-supporting">
            These settings will be inherited by new reminders unless you override them per-item.
          </p>
          {loadingAccountSettings ? (
            <div role="status" aria-live="polite" className="m3-loading-state">
              <LoadingIndicator ariaLabel="Loading saved account settings" />
              <span>Loading your saved account settings…</span>
            </div>
          ) : accountSettingsError ? (
            <p role="alert" className="m3-section-supporting">Saved account settings could not be loaded. Reload before saving.</p>
          ) : null}
          
          <div className="space-y-6">
            <div>
              <fieldset className="grid gap-3 border-0 p-0">
                <legend className="m3-type-label-large-emphasized text-on-surface">Default channels</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                {['email', 'push', 'telegram', 'in_app'].map(ch => (
                  <Checkbox
                    key={ch}
                    checked={defaultChannels[ch] || false}
                    label={ch.replace('_', '-').replace(/^./, (letter) => letter.toUpperCase())}
                    onChange={(event) => setDefaultChannels({ ...defaultChannels, [ch]: event.detail.checked })}
                    className="w-full rounded-xl border border-outline-variant bg-surface-container-low px-4 py-2 text-on-surface"
                  />
                ))}
                </div>
              </fieldset>
            </div>

            <div>
              <Select
                id="default-lead-time"
                className="w-full"
                variant="outlined"
                popupSurface="expressive"
                label="Default timing"
                value={defaultLeadTime}
                onChange={(event) => setDefaultLeadTime(event.detail.value ?? 'at_time')}
              >
                <SelectOption value="at_time">At time of event</SelectOption>
                <SelectOption value="morning_of">Morning of</SelectOption>
                <SelectOption value="noon_of">Noon of</SelectOption>
                <SelectOption value="evening_of">Evening of</SelectOption>
                <SelectOption value="custom">Custom Time</SelectOption>
              </Select>
              {defaultLeadTime === 'custom' && (
                <div className="mt-3 grid gap-2 m3-type-label-large text-on-surface">
                  <span className="m3-type-body-small text-on-surface-variant">Custom reminder time</span>
                  <Button
                    id="default-custom-time"
                    type="button"
                    variant="outlined"
                    icon={symbolMarkup('schedule', 18)}
                    ariaLabel={`Custom reminder time: ${defaultCustomTime}`}
                    onClick={() => setCustomTimeOpen(true)}
                  >
                    {defaultCustomTime}
                  </Button>
                  <Timepicker
                    open={customTimeOpen}
                    label="Custom reminder time"
                    value={defaultCustomTime}
                    onConfirm={(event) => {
                      setCustomTimeOpen(false)
                      setDefaultCustomTime(event.detail.value)
                    }}
                    onClose={() => setCustomTimeOpen(false)}
                  />
                </div>
              )}
            </div>

            <div>
              <TextField
                className="w-full sm:max-w-xs"
                variant="outlined"
                id="settings-nudge-delay"
                label="Escalation nudge delay (hours)"
                type="number"
                value={String(nudgeDelayHours)}
                onInput={(e) => setNudgeDelayHours(parseInt(e.detail.value, 10) || 4)}
              />
              <p className="mt-1 text-sm text-on-surface-variant">Time to wait before sending a follow-up nudge if a task is not marked done.</p>
            </div>
            
            <Button
              onClick={handleSave}
              loading={loading}
              disabled={loading || loadingAccountSettings || accountSettingsError}
              type="button"
            >
              {loading ? 'Saving...' : 'Save Defaults'}
            </Button>
          </div>
          </section>
        </Card>

        <Card variant="filled" fullWidth>
          <section aria-labelledby="browser-push-heading" className="grid gap-4">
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
            <Button
              type="button"
              variant="outlined"
              icon={symbolMarkup('notifications', 18)}
              onClick={enablePushNotifications}
              disabled={registeringPush || pushPermission === 'checking'}
              aria-busy={registeringPush}
            >
              {registeringPush
                ? 'Enabling push…'
                : pushRegisteredHere
                  ? 'Refresh this browser'
                  : pushPermission === 'granted'
                    ? 'Register this browser'
                    : 'Enable push notifications'}
            </Button>
          )}
          </section>
        </Card>

        {/* Testing & Diagnostics */}
        <Card variant="filled" fullWidth>
          <section aria-labelledby="test-notifications-heading" className="grid gap-4">
          <h2 id="test-notifications-heading" className="m3-section-title">Test Notifications</h2>
          <div className="flex flex-wrap gap-3">
            <Button
              type="button"
              icon={symbolMarkup('mail', 18)}
              onClick={() => testChannel('email')}
              variant="outlined"
            >
              Email
            </Button>
            <Button
              type="button"
              icon={symbolMarkup('notifications', 18)}
              onClick={() => testChannel('push')}
              variant="outlined"
            >
              Push
            </Button>
            <Button
              type="button"
              icon={symbolMarkup('send', 18)}
              onClick={() => testChannel('telegram')}
              variant="outlined"
            >
              Telegram
            </Button>
          </div>
          </section>
        </Card>

        {/* Delivery Logs */}
        <Card variant="filled" fullWidth>
          <section aria-labelledby="delivery-logs-heading" className="grid gap-4">
          <h2 id="delivery-logs-heading" className="m3-section-title">Recent Delivery Logs</h2>
          {logs.length === 0 ? (
            <p className="rounded-2xl bg-surface-container p-4 text-sm text-on-surface-variant" role="status">No logs available.</p>
          ) : (
            <div className="space-y-3">
              {logs.map((log, i) => (
                <div key={i} className="grid gap-2 rounded-2xl border border-outline-variant bg-surface-container p-4 text-sm sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="m3-type-body-medium-emphasized text-on-surface capitalize">{log.channel}</span>
                    <span className="mx-2 text-on-surface-variant">•</span>
                    <span className={log.status === 'sent' ? 'm3-type-body-medium-emphasized text-success' : 'm3-type-body-medium-emphasized text-error'}>{log.status}</span>
                  </div>
                  <div className="text-xs text-on-surface-variant">
                    {new Date(log.created_at || log.scheduled_for).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
          </section>
        </Card>

        <Card variant="filled" fullWidth>
          <section aria-labelledby="calendar-heading" className="grid gap-4">
          <h2 id="calendar-heading" className="m3-section-title flex items-center gap-2"><MaterialSymbol name="calendar_month" size={20} ariaHidden /> Calendar subscription</h2>
          <p className="m3-section-supporting">Subscribe once; calendar apps refresh this read-only feed with your reminder dates.</p>
          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" icon={symbolMarkup('content_copy', 18)} onClick={copyCalendarUrl} disabled={!calendarUrl} variant="outlined">Copy webcal link</Button>
            {calendarUrl && <a href={calendarUrl} className="inline-flex items-center gap-2 text-primary hover:underline"><MaterialSymbol name="open_in_new" size={18} ariaHidden /> Open calendar app</a>}
            <Button type="button" icon={symbolMarkup('refresh', 18)} onClick={rotateCalendarUrl} disabled={loadingCalendar} variant="tonal">{loadingCalendar ? 'Regenerating…' : 'Regenerate link'}</Button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <details className="min-w-0">
              <summary className="m3-type-label-large cursor-pointer">Google Calendar setup</summary>
              <ol className="list-decimal space-y-1 ps-5 m3-type-body-medium text-on-surface-variant">
                <li>Open Google Calendar.</li>
                <li>Open Other calendars and choose Add by URL.</li>
                <li>Paste the copied webcal link and add the calendar.</li>
              </ol>
            </details>
            <details className="min-w-0">
              <summary className="m3-type-label-large cursor-pointer">Outlook Calendar setup</summary>
              <ol className="list-decimal space-y-1 ps-5 m3-type-body-medium text-on-surface-variant">
                <li>Open Outlook Calendar.</li>
                <li>Choose Add calendar and Subscribe from web.</li>
                <li>Paste the copied webcal link and subscribe.</li>
              </ol>
            </details>
          </div>
          </section>
        </Card>

        <Card variant="filled" fullWidth>
          <section aria-labelledby="contact-import-heading" className="grid gap-4">
          <h2 id="contact-import-heading" className="m3-section-title flex items-center gap-2"><MaterialSymbol name="group" size={20} ariaHidden /> Import all contacts</h2>
          <p className="m3-section-supporting">Export your contacts once as a vCard file, then import the whole file here. RemindME checks every contact for a birthday, creates people with or without birthday data, and skips duplicate names.</p>
          <input ref={contactInputRef} type="file" accept=".vcf,.vcard,text/vcard" className="hidden" onChange={e => e.target.files?.[0] && importContacts(e.target.files[0])} />
          <Button type="button" icon={symbolMarkup('upload', 18)} disabled={importingContacts} onClick={() => contactInputRef.current?.click()} variant="outlined">
            {importingContacts ? 'Importing contacts…' : 'Choose contact export'}
          </Button>
          <p className="text-sm leading-relaxed text-on-surface-variant">The web app accepts vCard files so your browser never grants RemindME access to your full address book.</p>
          </section>
        </Card>

        <Card variant="filled" fullWidth>
          <section aria-labelledby="support-heading" className="grid gap-4">
          <h2 id="support-heading" className="m3-section-title flex items-center gap-2"><MaterialSymbol name="verified_user" size={20} ariaHidden /> About &amp; support</h2>
          <p className="m3-section-supporting">RemindME keeps important dates close without making them noisy.</p>
          <p className="text-sm text-on-surface-variant">Version {process.env.NEXT_PUBLIC_APP_VERSION || 'web'}</p>
          <div className="flex flex-wrap items-center gap-4">
            <Button type="button" icon={symbolMarkup('share', 18)} onClick={shareApp} variant="outlined">Share RemindME</Button>
            <a href="mailto:kalabhaftu1@gmail.com?subject=RemindME%20feedback" className="inline-flex items-center gap-2 text-primary hover:underline"><MaterialSymbol name="chat" size={18} ariaHidden /> Send feedback</a>
            <a href="/terms" className="text-primary hover:underline">Terms</a>
            <a href="/privacy" className="text-primary hover:underline">Privacy</a>
          </div>
          </section>
        </Card>

        {/* Account & Sessions */}
        <Card variant="filled" fullWidth>
          <section aria-labelledby="account-heading" className="grid gap-5">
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
                <div className="m3-type-label-medium text-on-surface-variant" role="status">
                  Active now
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-3">
              <Button type="button" icon={symbolMarkup('download', 18)} onClick={exportData} variant="outlined">
                Export Data
              </Button>
              <input ref={importInputRef} type="file" accept="application/json,.json" className="hidden" onChange={e => e.target.files?.[0] && importData(e.target.files[0])} />
              <Button type="button" icon={symbolMarkup('upload', 18)} onClick={() => importInputRef.current?.click()} variant="outlined">
                Import JSON
              </Button>
              <div className="w-full">
                <Checkbox
                  checked={restoreImportedSettings}
                  onChange={(event) => setRestoreImportedSettings(event.detail.checked)}
                  label="Also restore account settings from the backup"
                />
                <p className="m3-section-supporting">When enabled, importing a backup replaces your current timezone and reminder defaults with the saved values.</p>
              </div>
              <Button type="button" icon={symbolMarkup('logout', 18)} onClick={logoutAllDevices} variant="tonal">
                Sign Out All Devices
              </Button>
              <Button type="button"
                icon={symbolMarkup('logout', 18)}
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
                variant="outlined">
                Sign Out Current
              </Button>
            </div>
          </div>
          </section>
        </Card>

        {/* Danger Zone */}
        <section aria-labelledby="danger-zone-heading" className="grid gap-4 rounded-3xl border border-error bg-error-container p-4 sm:p-6">
          <h2 id="danger-zone-heading" className="m3-type-title-large-emphasized flex items-center gap-2 text-on-error-container">
            <MaterialSymbol name="gpp_maybe" size={20} ariaHidden /> Danger Zone
          </h2>
          <p className="text-sm leading-relaxed text-on-error-container">
            Permanently delete your account, all reminders, and revoke all external tokens. This action cannot be undone.
          </p>
          <Button
            onClick={deleteAccount}
            type="button"
            icon={symbolMarkup('delete', 18)}
            className="m3-button-danger justify-self-start"
          >
            Delete Account
          </Button>
        </section>

      </div>

      <Snackbar
        message={toast?.message ?? ''}
        open={Boolean(toast?.message)}
        onClose={() => setToast(null)}
      />

      <Dialog
        open={confirmModal.isOpen}
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
        headline={confirmModal.title}
        size="medium"
        closeButton
        actions={(
          <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <Button
              onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
              type="button"
              variant="text"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmModal.onConfirm}
              type="button"
              variant="filled"
              className={confirmModal.isDestructive ? 'bg-error text-on-error' : undefined}
            >
              Confirm
            </Button>
          </div>
        )}
      >
        <p className="text-sm text-on-surface-variant">{confirmModal.message}</p>
      </Dialog>
    </AppShell>
  )
}
