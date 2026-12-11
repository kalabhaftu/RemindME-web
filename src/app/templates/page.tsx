'use client'

import { M3SelectField } from '@/components/ui/M3SelectField'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { AppShell } from '@/components/AppShell'
import { M3Button, M3IconButton } from '@/components/ui/Button'
import { EmptyState } from '@/components/EmptyState'
import { Plus, Trash2, CheckSquare, User, RefreshCw, Gift, Copy, FileQuestion } from '@/components/ui/MaterialIcons'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/Modal'
import { M3WavyProgressIndicator } from '@/components/ui/ProgressIndicator'
import { M3TextField } from '@/components/ui/M3TextField'
import { CHANNELS, LEAD_TIME_OPTIONS } from '@/lib/constants'
import { CustomCheckbox } from '@/components/forms/CustomCheckbox'

type Template = {
  id: string
  name: string
  category: string
  icon_key: string | null
  color_accent: string | null
  notes_template: string | null
  recurrence_frequency: string
  default_lead_time: string
  default_channels: string[]
  created_at: string
}

export default function TemplatesPage() {
  const router = useRouter()
  const [templates, setTemplates] = useState<Template[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newCategory, setNewCategory] = useState('task')
  const [newNotes, setNewNotes] = useState('')
  const [newFrequency, setNewFrequency] = useState('none')
  const [newLeadTime, setNewLeadTime] = useState('at_time')
  const [newChannels, setNewChannels] = useState<string[]>(['in_app'])
  const [loadError, setLoadError] = useState('')
  const [createError, setCreateError] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Template | null>(null)
  const [feedback, setFeedback] = useState('')

  const supabase = useRef(createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ))

  const loadTemplates = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const { data: { user }, error: authError } = await supabase.current.auth.getUser()
      if (authError) throw authError
      if (!user) throw new Error('Your session has expired. Sign in again to view templates.')
      const { data, error } = await supabase.current
        .from('reminder_templates')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      setTemplates(data ?? [])
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : 'Templates could not be loaded.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- This starts the initial Supabase load; its loading and error state are part of the request lifecycle.
    void loadTemplates()
  }, [loadTemplates])

  const createTemplate = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setCreateError('')
    try {
      const { data: { user }, error: authError } = await supabase.current.auth.getUser()
      if (authError) throw authError
      if (!user) throw new Error('Your session has expired. Sign in again to create a template.')
      const { error } = await supabase.current.from('reminder_templates').insert({
        user_id: user.id,
        name: newName.trim(),
        category: newCategory,
        notes_template: newNotes || null,
        recurrence_frequency: newFrequency,
        default_lead_time: newLeadTime,
        default_channels: newChannels,
      })
      if (error) throw error
      setShowCreate(false)
      setNewName('')
      setNewNotes('')
      setNewFrequency('none')
      setNewLeadTime('at_time')
      setNewChannels(['in_app'])
      setFeedback('Template created.')
      await loadTemplates()
    } catch (error) {
      setCreateError(error instanceof Error ? error.message : 'Template could not be created.')
    } finally {
      setBusy(false)
    }
  }

  const deleteTemplate = async (id: string) => {
    setBusy(true)
    try {
      const { error } = await supabase.current.from('reminder_templates').delete().eq('id', id)
      if (error) throw error
      setTemplates(prev => prev.filter(t => t.id !== id))
      setDeleteTarget(null)
      setFeedback('Template deleted.')
    } catch (error) {
      setFeedback(error instanceof Error ? error.message : 'Template could not be deleted.')
    } finally {
      setBusy(false)
    }
  }

  const applyTemplate = (template: Template) => {
    const query = new URLSearchParams()
    if (template.name) query.set('name', template.name)
    if (template.notes_template) query.set('notes', template.notes_template)
    if (template.category === 'task' || template.category === 'subscription') {
      query.set('frequency', template.recurrence_frequency || (template.category === 'subscription' ? 'monthly' : 'none'))
      query.set('ends', 'never')
    }
    query.set('lead_time', template.default_lead_time || 'at_time')
    query.set('channels', (template.default_channels ?? []).join(','))
    const qs = query.toString() ? `?${query.toString()}` : ''

    switch (template.category) {
      case 'person':
        router.push(`/people/new${qs}`)
        break
      case 'subscription':
        router.push(`/subscriptions/new${qs}`)
        break
      case 'custom_holiday':
        router.push(`/holidays/new${qs}`)
        break
      case 'task':
      default:
        router.push(`/tasks/new${qs}`)
        break
    }
  }

  const categoryIcon = (cat: string) => {
    switch (cat) {
      case 'person': return <User size={16} />
      case 'subscription': return <RefreshCw size={16} />
      case 'task': return <CheckSquare size={16} />
      case 'custom_holiday': return <Gift size={16} />
      default: return null
    }
  }

  useEffect(() => {
    if (!feedback) return
    const timeout = window.setTimeout(() => setFeedback(''), 3200)
    return () => window.clearTimeout(timeout)
  }, [feedback])

  return (
    <AppShell
      title="Templates"
      action={
        <M3Button
          onClick={() => setShowCreate(true)}
          type="button"
          className="m3-button m3-add-button m3-template-add"
          aria-label="New template"
        >
          <Plus size={18} aria-hidden="true" /> <span>New</span>
        </M3Button>
      }
    >
      <div className="m3-page-stack m3-template-page">
        <div>
          <p className="m3-eyebrow m3-type-label-large-emphasized">Reuse your setup</p>
          <h1 className="m3-page-title">Templates</h1>
        </div>
        {feedback && <p className="m3-inline-feedback" role="status" aria-live="polite">{feedback}</p>}
        {loading ? (
          <div className="m3-loading-state" role="status" aria-live="polite">
            <M3WavyProgressIndicator label="Loading templates" />
            <span>Loading templates…</span>
          </div>
        ) : loadError ? (
          <div className="m3-state-panel" role="alert">
            <FileQuestion size={24} aria-hidden="true" />
            <p>{loadError}</p>
            <M3Button type="button" variant="outlined" onClick={loadTemplates}>Try again</M3Button>
          </div>
        ) : templates.length === 0 ? (
          <div className="m3-card">
            <EmptyState kind="templates" message="No templates yet. Create one to quickly add reminders." />
          </div>
        ) : (
          templates.map(t => (
            <article key={t.id} className="m3-card m3-template-row">
              <span className="m3-template-icon" aria-hidden="true">{categoryIcon(t.category)}</span>
              <div className="m3-template-copy">
                <h2 className="m3-type-title-medium-emphasized">{t.name}</h2>
                <p>
                  {t.category.replace('_', ' ')} · {t.category === 'person' || t.category === 'custom_holiday'
                    ? 'Yearly'
                    : t.recurrence_frequency === 'none' ? 'Once' : t.recurrence_frequency}
                </p>
                <p className="m3-template-notes">
                  Remind {t.default_lead_time?.replace('_', ' ') ?? 'at time'} · {(t.default_channels ?? []).length ? t.default_channels.join(', ').replaceAll('_', ' ') : 'no channels'}
                </p>
                {t.notes_template && <p className="m3-template-notes">{t.notes_template}</p>}
              </div>
              <div className="m3-template-actions">
                <M3Button
                  type="button"
                  onClick={() => applyTemplate(t)}
                  variant="tonal"
                  aria-label={`Use ${t.name} template`}
                >
                  <Copy size={17} aria-hidden="true" /> Use
                </M3Button>
                <M3IconButton
                  type="button"
                  onClick={() => setDeleteTarget(t)}
                  className="m3-template-delete"
                  aria-label={`Delete ${t.name} template`}
                >
                  <Trash2 size={18} aria-hidden="true" />
                </M3IconButton>
              </div>
            </article>
          ))
        )}
      </div>

      {showCreate && (
        <Modal isOpen={showCreate} onClose={() => { setShowCreate(false); setCreateError('') }} title="New template" variant="responsive">
            <form onSubmit={createTemplate} className="space-y-4">
              <M3TextField
                id="template-name"
                label="Name"
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g., Monthly Bills"
              />
              <div>
                <label htmlFor="template-category" className="m3-form-label">Category</label>
                <M3SelectField
                  id="template-category"
                  value={newCategory}
                  onChange={(e) => {
                    const category = e.target.value
                    setNewCategory(category)
                    if (category === 'person' || category === 'custom_holiday') {
                      setNewFrequency('yearly')
                    } else if (category === 'subscription') {
                      setNewFrequency((current) => current === 'weekly' || current === 'yearly' ? current : 'monthly')
                    } else {
                      setNewFrequency('none')
                    }
                  }}
                >
                  <option value="task">Task</option>
                  <option value="person">Person</option>
                  <option value="subscription">Subscription</option>
                  <option value="custom_holiday">Event</option>
                </M3SelectField>
              </div>
              {(newCategory === 'task' || newCategory === 'subscription') && <div className="grid gap-4 sm:grid-cols-2">
                <label htmlFor="template-frequency" className="grid gap-2 m3-type-label-large text-on-surface">
                  Repeat
                  <M3SelectField
                    id="template-frequency"
                    value={newFrequency}
                    onChange={(event) => {
                      const frequency = event.target.value
                      setNewFrequency(frequency)
                    }}
                  >
                    {newCategory === 'task' && <option value="none">Once</option>}
                    {newCategory === 'task' && <option value="daily">Daily</option>}
                    {newCategory === 'task' && <option value="weekly">Weekly</option>}
                    {newCategory === 'subscription' && <option value="weekly">Weekly</option>}
                    {newCategory === 'task' && <option value="monthly">Monthly</option>}
                    {newCategory === 'subscription' && <option value="monthly">Monthly</option>}
                    {newCategory === 'task' && <option value="yearly">Yearly</option>}
                    {newCategory === 'subscription' && <option value="yearly">Yearly</option>}
                  </M3SelectField>
                </label>
                {newFrequency !== 'none' && <p className="m3-dialog-description sm:col-span-2">
                  This template saves the repeat schedule. Choose a stop date or number of repeats after you use it.
                </p>}
              </div>}
              <label htmlFor="template-lead-time" className="grid gap-2 m3-type-label-large text-on-surface">
                Default reminder timing
                <M3SelectField
                  id="template-lead-time"
                  value={newLeadTime}
                  onChange={(event) => setNewLeadTime(event.target.value)}
                >
                  {LEAD_TIME_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </M3SelectField>
              </label>
              <fieldset className="grid gap-2 border-0 p-0">
                <legend className="m3-type-label-large text-on-surface">Default notification channels</legend>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  {CHANNELS.map((channel) => (
                    <CustomCheckbox
                      key={channel}
                      checked={newChannels.includes(channel)}
                      label={channel.replace('_', ' ').replace(/^./, (letter) => letter.toUpperCase())}
                      onChange={(checked) => setNewChannels((current) => checked
                        ? [...current, channel]
                        : current.filter((value) => value !== channel))}
                    />
                  ))}
                </div>
              </fieldset>
              <M3TextField
                as="textarea"
                id="template-notes"
                label="Default notes"
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                rows={2}
              />
              {createError && <p className="m3-form-error" role="alert">{createError}</p>}
              <div className="m3-dialog-actions">
                <M3Button type="button" variant="text" onClick={() => setShowCreate(false)}>Cancel</M3Button>
                <M3Button type="submit" disabled={busy}>{busy ? 'Creating…' : 'Create template'}</M3Button>
              </div>
            </form>
        </Modal>
      )}

      <Modal isOpen={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete template?" descriptionId="template-delete-description">
        <p id="template-delete-description" className="m3-dialog-description">Delete “{deleteTarget?.name}”? This only removes the template; reminders already created from it stay in your account.</p>
        <div className="m3-dialog-actions">
          <M3Button type="button" variant="text" onClick={() => setDeleteTarget(null)}>Cancel</M3Button>
          <M3Button type="button" variant="danger" disabled={busy || !deleteTarget} onClick={() => deleteTarget && deleteTemplate(deleteTarget.id)}>{busy ? 'Deleting…' : 'Delete template'}</M3Button>
        </div>
      </Modal>
    </AppShell>
  )
}
