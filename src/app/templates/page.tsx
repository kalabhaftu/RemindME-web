'use client'

import { useState, useEffect, useRef } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { AppShell } from '@/components/AppShell'
import { EmptyState } from '@/components/EmptyState'
import { Plus, Trash2, CheckSquare, User, RefreshCw, Gift, Copy, FileQuestion } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { Modal } from '@/components/ui/Modal'
import { M3WavyProgressIndicator } from '@/components/ui/ProgressIndicator'

type Template = {
  id: string
  name: string
  category: string
  icon_key: string | null
  color_accent: string | null
  notes_template: string | null
  recurrence_frequency: string
  recurrence_ends: string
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
  const [loadError, setLoadError] = useState('')
  const [createError, setCreateError] = useState('')
  const [busy, setBusy] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<Template | null>(null)
  const [feedback, setFeedback] = useState('')

  const supabase = useRef(createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  ))

  useEffect(() => {
    loadTemplates()
  }, [])

  const loadTemplates = async () => {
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
  }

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
        default_channels: ['in_app'],
      })
      if (error) throw error
      setShowCreate(false)
      setNewName('')
      setNewNotes('')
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
        <button
          onClick={() => setShowCreate(true)}
          type="button"
          className="m3-button m3-add-button m3-template-add"
          aria-label="New template"
        >
          <Plus size={18} aria-hidden="true" /> <span>New</span>
        </button>
      }
    >
      <div className="m3-page-stack m3-template-page">
        <div>
          <p className="m3-overline">Reuse your setup</p>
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
            <button type="button" className="m3-button m3-button-outlined" onClick={loadTemplates}>Try again</button>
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
                <h2>{t.name}</h2>
                <p>
                  {t.category} &middot; {t.recurrence_frequency}
                </p>
                {t.notes_template && <p className="m3-template-notes">{t.notes_template}</p>}
              </div>
              <div className="m3-template-actions">
                <button
                  type="button"
                  onClick={() => applyTemplate(t)}
                  className="m3-button m3-button-tonal"
                  aria-label={`Use ${t.name} template`}
                >
                  <Copy size={17} aria-hidden="true" /> Use
                </button>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(t)}
                  className="m3-icon-button m3-template-delete"
                  aria-label={`Delete ${t.name} template`}
                >
                  <Trash2 size={18} aria-hidden="true" />
                </button>
              </div>
            </article>
          ))
        )}
      </div>

      {showCreate && (
        <Modal isOpen={showCreate} onClose={() => { setShowCreate(false); setCreateError('') }} title="New template">
            <form onSubmit={createTemplate} className="space-y-4">
              <div>
                <label htmlFor="template-name" className="m3-form-label">Name</label>
                <input
                  id="template-name"
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="m3-field w-full px-4 py-3 text-sm"
                  placeholder="e.g., Monthly Bills"
                />
              </div>
              <div>
                <label htmlFor="template-category" className="m3-form-label">Category</label>
                <select
                  id="template-category"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value)}
                  className="m3-field w-full px-4 py-3 text-sm"
                >
                  <option value="task">Task</option>
                  <option value="person">Person</option>
                  <option value="subscription">Subscription</option>
                  <option value="custom_holiday">Event</option>
                </select>
              </div>
              <div>
                <label htmlFor="template-notes" className="m3-form-label">Default notes</label>
                <textarea
                  id="template-notes"
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  rows={2}
                  className="m3-field w-full resize-y px-4 py-3 text-sm"
                />
              </div>
              {createError && <p className="m3-form-error" role="alert">{createError}</p>}
              <div className="m3-dialog-actions">
                <button type="button" onClick={() => setShowCreate(false)} className="m3-button m3-button-text">Cancel</button>
                <button type="submit" disabled={busy} className="m3-button">{busy ? 'Creating…' : 'Create template'}</button>
              </div>
            </form>
        </Modal>
      )}

      <Modal isOpen={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Delete template?" descriptionId="template-delete-description">
        <p id="template-delete-description" className="m3-dialog-description">Delete “{deleteTarget?.name}”? This only removes the template; reminders already created from it stay in your account.</p>
        <div className="m3-dialog-actions">
          <button type="button" className="m3-button m3-button-text" onClick={() => setDeleteTarget(null)}>Cancel</button>
          <button type="button" className="m3-button m3-button-danger" disabled={busy || !deleteTarget} onClick={() => deleteTarget && deleteTemplate(deleteTarget.id)}>{busy ? 'Deleting…' : 'Delete template'}</button>
        </div>
      </Modal>
    </AppShell>
  )
}
