'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { AppShell } from '@/components/AppShell'
import { EmptyState } from '@/components/EmptyState'
import { useRouter } from 'next/navigation'
import { Button, Card, Checkbox, Dialog, IconButton, LoadingIndicator, Select, SelectOption, TextField } from 'material/react'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'
import { symbolMarkup } from '@/components/dashboard-icons'
import { CHANNELS, LEAD_TIME_OPTIONS } from '@/lib/constants'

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
      case 'person': return <MaterialSymbol name="person" size={16} ariaHidden />
      case 'subscription': return <MaterialSymbol name="autorenew" size={16} ariaHidden />
      case 'task': return <MaterialSymbol name="check_box" size={16} ariaHidden />
      case 'custom_holiday': return <MaterialSymbol name="featured_seasonal_and_gifts" size={16} ariaHidden />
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
        <Button
          onClick={() => setShowCreate(true)}
          type="button"
          variant="filled"
          icon={symbolMarkup('add', 18)}
          ariaLabel="New template"
        >
          New
        </Button>
      }
    >
      <div className="m3-page-stack m3-template-page">
        <div>
          <p className="m3-eyebrow m3-type-label-large-emphasized">Reuse your setup</p>
          <h1 className="sr-only">Templates</h1>
        </div>
        {feedback && <p className="m3-inline-feedback" role="status" aria-live="polite">{feedback}</p>}
        {loading ? (
          <div className="m3-loading-state" role="status" aria-live="polite">
            <LoadingIndicator ariaLabel="Loading templates" />
            <span>Loading templates…</span>
          </div>
        ) : loadError ? (
          <div className="m3-state-panel" role="alert">
            <MaterialSymbol name="description" size={24} ariaHidden />
            <p>{loadError}</p>
            <Button type="button" variant="outlined" onClick={loadTemplates}>Try again</Button>
          </div>
        ) : templates.length === 0 ? (
          <Card variant="filled" fullWidth>
            <div className="-m-4">
              <EmptyState kind="templates" message="No templates yet. Create one to quickly add reminders." />
            </div>
          </Card>
        ) : (
          templates.map(t => (
            <Card key={t.id} variant="filled" fullWidth>
              <article className="m3-template-row -m-4">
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
                <Button
                  type="button"
                  onClick={() => applyTemplate(t)}
                  variant="tonal"
                  icon={symbolMarkup('content_copy', 17)}
                  ariaLabel={`Use ${t.name} template`}
                >
                  Use
                </Button>
                <IconButton
                  type="button"
                  onClick={() => setDeleteTarget(t)}
                  className="m3-template-delete"
                  ariaLabel={`Delete ${t.name} template`}
                  icon={symbolMarkup('delete', 18)}
                />
              </div>
              </article>
            </Card>
          ))
        )}
      </div>

      {showCreate && (
        <Dialog
          open={showCreate}
          onClose={() => { setShowCreate(false); setCreateError('') }}
          headline="New template"
          size="medium"
          closeButton
          actions={(
            <>
              <Button type="button" variant="text" onClick={() => setShowCreate(false)}>Cancel</Button>
              <Button type="button" loading={busy} disabled={busy} onClick={() => (document.getElementById('new-template-form') as HTMLFormElement | null)?.requestSubmit()}>{busy ? 'Creating…' : 'Create template'}</Button>
            </>
          )}
        >
            <form id="new-template-form" onSubmit={createTemplate} className="space-y-4">
              <TextField
                className="w-full"
                variant="outlined"
                id="template-name"
                label="Name"
                type="text"
                required
                value={newName}
                onInput={(e) => setNewName(e.detail.value)}
                placeholder="e.g., Monthly Bills"
              />
              <Select
                id="template-category"
                className="w-full"
                variant="outlined"
                popupSurface="expressive"
                label="Category"
                value={newCategory}
                onChange={(event) => {
                  const category = event.detail.value ?? 'task'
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
                <SelectOption value="task">Task</SelectOption>
                <SelectOption value="person">Person</SelectOption>
                <SelectOption value="subscription">Subscription</SelectOption>
                <SelectOption value="custom_holiday">Event</SelectOption>
              </Select>
              {(newCategory === 'task' || newCategory === 'subscription') && <div className="grid gap-4 sm:grid-cols-2">
                <Select
                  id="template-frequency"
                  className="w-full"
                  variant="outlined"
                  popupSurface="expressive"
                  label="Repeat"
                  value={newFrequency}
                  onChange={(event) => setNewFrequency(event.detail.value ?? 'none')}
                >
                  {newCategory === 'task' ? (
                    <>
                      <SelectOption value="none">Once</SelectOption>
                      <SelectOption value="daily">Daily</SelectOption>
                      <SelectOption value="weekly">Weekly</SelectOption>
                      <SelectOption value="monthly">Monthly</SelectOption>
                      <SelectOption value="yearly">Yearly</SelectOption>
                    </>
                  ) : (
                    <>
                      <SelectOption value="weekly">Weekly</SelectOption>
                      <SelectOption value="monthly">Monthly</SelectOption>
                      <SelectOption value="yearly">Yearly</SelectOption>
                    </>
                  )}
                </Select>
                {newFrequency !== 'none' && <p className="m3-dialog-description sm:col-span-2">
                  This template saves the repeat schedule. Choose a stop date or number of repeats after you use it.
                </p>}
              </div>}
              <Select
                id="template-lead-time"
                className="w-full"
                variant="outlined"
                popupSurface="expressive"
                label="Default reminder timing"
                value={newLeadTime}
                onChange={(event) => setNewLeadTime(event.detail.value ?? 'at_time')}
              >
                {LEAD_TIME_OPTIONS.map((option) => (
                  <SelectOption key={option.value} value={option.value}>{option.label}</SelectOption>
                ))}
              </Select>
              <fieldset className="grid gap-2 border-0 p-0">
                <legend className="m3-type-label-large text-on-surface">Default notification channels</legend>
                <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                  {CHANNELS.map((channel) => (
                    <Checkbox
                      key={channel}
                      checked={newChannels.includes(channel)}
                      ariaLabel={channel.replace('_', ' ').replace(/^./, (letter) => letter.toUpperCase())}
                      onChange={(event) => {
                        const checked = event.detail.checked
                        setNewChannels((current) => checked
                          ? [...current, channel]
                          : current.filter((value) => value !== channel))
                      }}
                    >
                      {channel.replace('_', ' ').replace(/^./, (letter) => letter.toUpperCase())}
                    </Checkbox>
                  ))}
                </div>
              </fieldset>
              <TextField
                className="w-full"
                variant="outlined"
                type="multiline"
                id="template-notes"
                label="Default notes"
                value={newNotes}
                onInput={(e) => setNewNotes(e.detail.value)}
              />
              {createError && <p className="m3-form-error" role="alert">{createError}</p>}
            </form>
        </Dialog>
      )}

      <Dialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        headline="Delete template?"
        size="medium"
        closeButton
        actions={(
          <>
          <Button type="button" variant="text" onClick={() => setDeleteTarget(null)}>Cancel</Button>
          <Button type="button" variant="filled" className="bg-error text-on-error" disabled={busy || !deleteTarget} onClick={() => deleteTarget && deleteTemplate(deleteTarget.id)}>{busy ? 'Deleting…' : 'Delete template'}</Button>
          </>
        )}
      >
        <p>Delete “{deleteTarget?.name}”? This only removes the template; reminders already created from it stay in your account.</p>
      </Dialog>
    </AppShell>
  )
}
