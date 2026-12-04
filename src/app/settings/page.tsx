'use client'

import { useState, useEffect, useRef } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { Save, Send, Trash2, ShieldAlert, Mail, Bell, LogOut, Download, CalendarDays, Copy, ExternalLink, Upload, Share2, MessageSquare, ShieldCheck, Users, RefreshCw, Palette, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/Modal'
import { AppShell } from '@/components/AppShell'

type BulkContact = { name: string; birthdate?: string }
const TELEGRAM_STATUS_CACHE = 'remindme.telegram.status.v1'
const TELEGRAM_STATUS_TTL = 5 * 60 * 1000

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
  const [logs, setLogs] = useState<Record<string, any>[]>([])
  const [nudgeDelayHours, setNudgeDelayHours] = useState(4)
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error'} | null>(null)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [calendarUrl, setCalendarUrl] = useState<string | null>(null)
  const [loadingCalendar, setLoadingCalendar] = useState(false)
  const importInputRef = useRef<HTMLInputElement>(null)
  const contactInputRef = useRef<HTMLInputElement>(null)
  const [importingContacts, setImportingContacts] = useState(false)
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
    setTimeout(() => setToast(null), 3000)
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

    // Register service worker + FCM
    const registerPush = async () => {
      if (!('serviceWorker' in navigator) || !('Notification' in window)) return
      try {
        const reg = await navigator.serviceWorker.register('/firebase-messaging-sw.js', { scope: '/' })
        await navigator.serviceWorker.ready


        const { requestFcmToken } = await import('@/lib/firebase-client')
        const token = await requestFcmToken(reg)
        if (token) {
          const { data: { user } } = await supabase.auth.getUser()
          if (user) {
            const { error: pushError } = await supabase.from('notification_channels').insert({
              user_id: user.id,
              channel: 'push',
              encrypted_token: token,
            })
            if (pushError && pushError.code !== '23505') {
              console.warn('Failed to save push token to DB:', pushError)
            }
          }
        }
      } catch (err) {
        console.warn('FCM registration failed:', err)
      }
    }
    registerPush()

    fetch('/api/calendar/feed-url')
      .then(res => res.ok ? res.json() : null)
      .then(data => setCalendarUrl(data?.webcalUrl ?? null))

    // Load delivery logs
    supabase.from('delivery_log').select('*').order('scheduled_for', { ascending: false }).limit(10)
      .then(({ data }) => {
        if (data) setLogs(data)
      })

    const applyTelegramStatus = (data: any) => {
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
    if (storedChannels) setDefaultChannels(JSON.parse(storedChannels));
    const storedLeadTime = localStorage.getItem('defaultLeadTime');
    if (storedLeadTime) setDefaultLeadTime(storedLeadTime);
    const storedCustomTime = localStorage.getItem('defaultCustomTime');
    if (storedCustomTime) setDefaultCustomTime(storedCustomTime);

    // Load user settings from Supabase (overrides local storage)
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (user) {
        setCurrentUser(user)
        supabase.from('user_settings').select('*').eq('user_id', user.id).single()
          .then(({ data }) => {
            if (data) {
              if (data.nudge_delay_hours) setNudgeDelayHours(data.nudge_delay_hours)
              if (data.default_channels) setDefaultChannels(data.default_channels)
              if (data.default_lead_time) setDefaultLeadTime(data.default_lead_time)
              if (data.default_custom_time) setDefaultCustomTime(data.default_custom_time)
            }
          })
      }
    })
  }, [])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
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
    } catch (err: any) {
      showToast(err.message, 'error')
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
        } catch (err: any) {
          showToast(err.message, 'error');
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
        } catch (err) {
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
      if (!Array.isArray(payload.reminders) || payload.reminders.length === 0) {
        showToast('There are no reminders to export yet.', 'error')
        return
      }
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
      const res = await fetch('/api/account/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: await file.text(),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Import failed')
      if (!data.imported && !data.skipped) {
        showToast('This JSON file contains no reminders.', 'error')
        return
      }
      showToast(`Imported ${data.imported} reminders; skipped ${data.skipped} duplicates`, 'success')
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
            <span className="block font-semibold text-on-surface">Appearance</span>
            <span className="mt-1 block text-sm text-on-surface-variant">Theme, color, density, motion, and navigation</span>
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
                  <div className="text-sm font-semibold text-on-surface-variant">Saved token</div>
                  <div className="font-mono text-sm text-on-surface">{maskedTelegramToken}</div>
                  {botUsername && (
                    <a
                      href={`https://t.me/${botUsername}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-primary underline-offset-4 hover:underline"
                    >
                      <span>@{botUsername}</span>
                      <ExternalLink size={15} aria-hidden="true" />
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  )}
                </div>
                <button
                  type="button"
                  onClick={deleteTelegramToken}
                  disabled={loading}
                  className="m3-button m3-button-danger w-full sm:w-auto"
                >
                  <Trash2 size={18} aria-hidden="true" /> Delete token
                </button>
              </div>
              <p className="text-sm text-on-surface-variant">To update your token, delete the existing one first.</p>

              <div className="grid gap-4 border-t border-outline-variant pt-5">
                <h3 className="text-base font-semibold text-on-surface">Chat ID</h3>
                <p className="text-sm leading-relaxed text-on-surface-variant">
                  4. Open your bot in Telegram and send <code>/start</code>.<br/>
                  5. Click Detect below, or paste your Chat ID manually.
                </p>
                {hasChatId ? (
                  <div className="grid gap-3 rounded-2xl border border-outline-variant bg-surface-container p-4 sm:grid-cols-[1fr_auto] sm:items-center">
                    <div className="grid gap-1">
                      <div className="text-sm font-semibold text-on-surface-variant">Saved Chat ID</div>
                      <div className="mt-1 font-mono text-sm text-on-surface">{maskedChatId}</div>
                    </div>
                    <button type="button" onClick={detectChatId} disabled={detectingChatId}
                      className="m3-button m3-button-outlined w-full sm:w-auto">
                      {detectingChatId ? 'Detecting…' : 'Re-detect'}
                    </button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <button 
                      type="button" 
                      onClick={detectChatId} 
                      disabled={detectingChatId}
                      className="m3-button m3-button-outlined w-full"
                    >
                      {detectingChatId ? 'Detecting Chat ID…' : 'Detect Chat ID from /start message'}
                    </button>
                    <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
                      <input
                        type="text"
                        value={chatIdInput}
                        onChange={e => setChatIdInput(e.target.value)}
                        placeholder="Or paste Chat ID manually"
                        aria-label="Telegram Chat ID"
                        className="m3-field min-w-0 w-full px-4 font-mono text-sm"
                      />
                      <button 
                        type="button" 
                        onClick={saveChatId} 
                        disabled={loading || !chatIdInput.trim()}
                        className="m3-button w-full sm:w-auto"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSave} className="space-y-6">
              <div>
                <label htmlFor="telegram-token" className="text-sm font-medium text-on-surface">Telegram Bot Token</label>
                <input
                  id="telegram-token"
                  type="text"
                  value={telegramToken}
                  onChange={(e) => setTelegramToken(e.target.value)}
                  placeholder="123456789:ABCdefGHIjklmNOPqrstUVwxyZ"
                  className="m3-field w-full px-4 font-mono text-sm"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !telegramToken}
                className="m3-button w-full sm:w-fit"
              >
                <Save size={14} />
                {loading ? 'Saving...' : 'Save Token'}
              </button>
            </form>
          )}
        </section>

        {/* Timezone */}
        <section aria-labelledby="timezone-heading" className="m3-card grid gap-4 p-4 sm:p-6">
          <h2 id="timezone-heading" className="m3-section-title">Timezone</h2>
          <p className="m3-section-supporting">
            Used to resolve reminder times. Auto-detected from your browser.
          </p>
          <label htmlFor="settings-timezone" className="grid gap-2 text-sm font-medium text-on-surface">
            Timezone
            <select
              id="settings-timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="m3-field w-full px-4 text-sm"
            >
              {Intl.supportedValuesOf('timeZone').map(tz => (
                <option key={tz} value={tz}>{tz}</option>
              ))}
            </select>
          </label>
          <button
            onClick={handleSave}
            disabled={loading}
            type="button"
            className="m3-button mt-2 w-full sm:w-fit"
          >
            {loading ? 'Saving...' : 'Save Timezone'}
          </button>
        </section>

        {/* Global Notification Defaults */}
        <section aria-labelledby="defaults-heading" className="m3-card grid gap-5 p-4 sm:p-6">
          <h2 id="defaults-heading" className="m3-section-title">Global Notification Defaults</h2>
          <p className="m3-section-supporting">
            These settings will be inherited by new reminders unless you override them per-item.
          </p>
          
          <div className="space-y-6">
            <div>
              <fieldset className="grid gap-3 border-0 p-0">
                <legend className="text-sm font-semibold text-on-surface">Default channels</legend>
                <div className="grid gap-2 sm:grid-cols-2">
                {['email', 'push', 'telegram', 'in_app'].map(ch => (
                  <label key={ch} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-outline-variant bg-surface-container-lowest px-4 py-2 text-sm text-on-surface">
                    <input 
                      type="checkbox" 
                      checked={defaultChannels[ch] || false}
                      onChange={(e) => setDefaultChannels({...defaultChannels, [ch]: e.target.checked})}
                      className="size-5 accent-primary"
                    />
                    <span className="capitalize">{ch.replace('_', '-')}</span>
                  </label>
                ))}
                </div>
              </fieldset>
            </div>

            <div>
              <label htmlFor="default-lead-time" className="grid gap-2 text-sm font-semibold text-on-surface">
                Default timing
                <select
                  id="default-lead-time"
                  value={defaultLeadTime}
                  onChange={(e) => setDefaultLeadTime(e.target.value)}
                  className="m3-field w-full px-4 text-sm"
                >
                  <option value="at_time">At time of event</option>
                  <option value="morning_of">Morning of</option>
                  <option value="noon_of">Noon of</option>
                  <option value="evening_of">Evening of</option>
                  <option value="custom">Custom Time</option>
                </select>
              </label>
              {defaultLeadTime === 'custom' && (
                <label htmlFor="default-custom-time" className="grid gap-2 text-sm font-medium text-on-surface">
                  Custom reminder time
                  <input id="default-custom-time" type="time" value={defaultCustomTime} onChange={(e) => setDefaultCustomTime(e.target.value)} className="m3-field w-full px-4 text-sm" />
                </label>
              )}
            </div>

            <div>
              <label htmlFor="settings-nudge-delay" className="text-sm font-semibold text-on-surface">Escalation nudge delay (hours)</label>
              <input
                id="settings-nudge-delay"
                type="number"
                min="1"
                max="72"
                value={nudgeDelayHours}
                onChange={(e) => setNudgeDelayHours(parseInt(e.target.value) || 4)}
                className="m3-field w-full px-4 text-sm sm:max-w-xs"
              />
              <p className="text-sm text-on-surface-variant">Time to wait before sending a follow-up nudge if a task is not marked done.</p>
            </div>
            
            <button
              onClick={handleSave}
              disabled={loading}
              type="button"
              className="m3-button w-full sm:w-fit"
            >
              {loading ? 'Saving...' : 'Save Defaults'}
            </button>
          </div>
        </section>

        {/* Testing & Diagnostics */}
        <section aria-labelledby="test-notifications-heading" className="m3-card grid gap-4 p-4 sm:p-6">
          <h2 id="test-notifications-heading" className="m3-section-title">Test Notifications</h2>
          <div className="grid gap-3 sm:grid-cols-3">
            <button
              type="button"
              onClick={() => testChannel('email')}
              className="m3-button m3-button-outlined w-full"
            >
              <Mail size={18} aria-hidden="true" /> Email
            </button>
            <button
              type="button"
              onClick={() => testChannel('push')}
              className="m3-button m3-button-outlined w-full"
            >
              <Bell size={18} aria-hidden="true" /> Push
            </button>
            <button
              type="button"
              onClick={() => testChannel('telegram')}
              className="m3-button m3-button-outlined w-full"
            >
              <Send size={18} aria-hidden="true" /> Telegram
            </button>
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
            <button type="button" onClick={copyCalendarUrl} disabled={!calendarUrl} className="m3-button m3-button-outlined w-full"><Copy size={18} aria-hidden="true" /> Copy webcal link</button>
            {calendarUrl && <a href={calendarUrl} className="m3-button m3-button-outlined w-full"><ExternalLink size={18} aria-hidden="true" /> Open calendar app</a>}
            <button type="button" onClick={rotateCalendarUrl} disabled={loadingCalendar} className="m3-button m3-button-tonal w-full"><RefreshCw size={18} aria-hidden="true" /> {loadingCalendar ? 'Regenerating…' : 'Regenerate link'}</button>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <details className="rounded-2xl border border-outline bg-surface-container-high p-4">
              <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold text-on-surface">Google Calendar setup</summary>
              <ol className="mt-2 list-decimal space-y-1 ps-5 text-sm leading-relaxed text-on-surface-variant">
                <li>Open Google Calendar.</li>
                <li>Open Other calendars and choose Add by URL.</li>
                <li>Paste the copied webcal link and add the calendar.</li>
              </ol>
            </details>
            <details className="rounded-2xl border border-outline bg-surface-container-high p-4">
              <summary className="min-h-11 cursor-pointer content-center text-sm font-semibold text-on-surface">Outlook Calendar setup</summary>
              <ol className="mt-2 list-decimal space-y-1 ps-5 text-sm leading-relaxed text-on-surface-variant">
                <li>Open Outlook Calendar.</li>
                <li>Choose Add calendar and Subscribe from web.</li>
                <li>Paste the copied webcal link and subscribe.</li>
              </ol>
            </details>
          </div>
        </section>

        <section aria-labelledby="contact-import-heading" className="m3-card grid gap-4 p-4 sm:p-6">
          <h2 id="contact-import-heading" className="m3-section-title flex items-center gap-2"><Users size={20} aria-hidden="true" /> Import all contacts</h2>
          <p className="m3-section-supporting">Export your contacts once as a vCard file, then import the whole file here. RemindME checks every contact for a birthday, creates people with or without birthday data, and skips duplicate names.</p>
          <input ref={contactInputRef} type="file" accept=".vcf,.vcard,text/vcard" className="hidden" onChange={e => e.target.files?.[0] && importContacts(e.target.files[0])} />
          <button type="button" disabled={importingContacts} onClick={() => contactInputRef.current?.click()} className="m3-button m3-button-outlined w-full sm:w-fit">
            <Upload size={18} aria-hidden="true" /> {importingContacts ? 'Importing contacts…' : 'Choose contact export'}
          </button>
          <p className="text-sm leading-relaxed text-on-surface-variant">The web app accepts vCard files so your browser never grants RemindME access to your full address book.</p>
        </section>

        <section aria-labelledby="support-heading" className="m3-card grid gap-4 p-4 sm:p-6">
          <h2 id="support-heading" className="m3-section-title flex items-center gap-2"><ShieldCheck size={20} aria-hidden="true" /> About &amp; support</h2>
          <p className="m3-section-supporting">RemindME keeps important dates close without making them noisy.</p>
          <p className="text-sm text-on-surface-variant">Version {process.env.NEXT_PUBLIC_APP_VERSION || 'web'}</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={shareApp} className="m3-button m3-button-outlined w-full"><Share2 size={18} aria-hidden="true" /> Share RemindME</button>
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
                  <div className="text-sm font-semibold text-on-surface">Current session</div>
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
              <button type="button" onClick={exportData} className="m3-button m3-button-outlined w-full">
                <Download size={18} aria-hidden="true" /> Export Data
              </button>
              <input ref={importInputRef} type="file" accept="application/json,.json" className="hidden" onChange={e => e.target.files?.[0] && importData(e.target.files[0])} />
              <button type="button" onClick={() => importInputRef.current?.click()} className="m3-button m3-button-outlined w-full">
                <Upload size={18} aria-hidden="true" /> Import JSON
              </button>
              <button type="button" onClick={logoutAllDevices} className="m3-button m3-button-tonal w-full">
                <LogOut size={18} aria-hidden="true" /> Sign Out All Devices
              </button>
              <button type="button"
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
              </button>
            </div>
          </div>
        </section>

        {/* Danger Zone */}
        <section aria-labelledby="danger-zone-heading" className="grid gap-4 rounded-3xl border border-error bg-error-container p-4 sm:p-6">
          <h2 id="danger-zone-heading" className="flex items-center gap-2 text-lg font-semibold text-on-error-container">
            <ShieldAlert size={20} aria-hidden="true" /> Danger Zone
          </h2>
          <p className="text-sm leading-relaxed text-on-error-container">
            Permanently delete your account, all reminders, and revoke all external tokens. This action cannot be undone.
          </p>
          <button
            onClick={deleteAccount}
            type="button"
            className="m3-button m3-button-danger w-full sm:w-fit"
          >
            <Trash2 size={18} aria-hidden="true" />
            Delete Account
          </button>
        </section>

      </div>

      {toast && (
        <div role={toast.type === 'error' ? 'alert' : 'status'} aria-live={toast.type === 'error' ? 'assertive' : 'polite'} className={`fixed inset-x-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[70] mx-auto w-fit max-w-[min(100%,32rem)] rounded-2xl border px-4 py-3 text-sm font-semibold shadow-lg sm:bottom-6 sm:right-6 sm:left-auto ${
          toast.type === 'error' ? 'border-error bg-error-container text-on-error-container' : 'border-outline bg-secondary-container text-on-secondary-container'
        }`}>
          {toast.message}
        </div>
      )}

      <Modal 
        isOpen={confirmModal.isOpen} 
        onClose={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))} 
        title={confirmModal.title}
        descriptionId="settings-confirm-description"
      >
        <p id="settings-confirm-description" className="mb-6 text-sm text-on-surface-variant">{confirmModal.message}</p>
        <div className="flex flex-col-reverse justify-end gap-3 sm:flex-row">
          <button
            onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
            type="button"
            className="m3-button m3-button-text w-full sm:w-auto"
          >
            Cancel
          </button>
          <button
            onClick={confirmModal.onConfirm}
            type="button"
            className={`m3-button w-full sm:w-auto ${
              confirmModal.isDestructive 
                ? 'm3-button-danger'
                : ''
            }`}
          >
            Confirm
          </button>
        </div>
      </Modal>
    </AppShell>
  )
}
