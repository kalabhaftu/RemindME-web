'use client'

import React from 'react'
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isSameDay, isToday, addDays,
} from 'date-fns'
import { ReminderOccurrence } from '@/utils/computed-fields'
import { cn } from '@/lib/cn'
import { ChevronLeft, ChevronRight } from 'lucide-react'

export type CalendarView = 'month' | 'week' | 'agenda'

interface CalendarProps {
  currentDate: Date
  occurrences: ReminderOccurrence[]
  selectedDate?: Date
  onSelectDate: (date: Date) => void
  onMonthChange: (date: Date) => void
  view?: CalendarView
  onViewChange?: (view: CalendarView) => void
}

function DayDots({ dayOccurrences }: { dayOccurrences: ReminderOccurrence[] }) {
  return (
    <div className="m3-calendar-dots">
      {dayOccurrences.slice(0, 3).map((occ, idx) => {
        const color = occ.item.color_accent || 'var(--accent-500)'
        if (occ.status === 'completed-past') {
          return (
            <div key={idx} className="m3-calendar-dot m3-calendar-dot-success" aria-label="Completed">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
            </div>
          )
        }
        if (occ.status === 'missed-past') {
          return <div key={idx} className="m3-calendar-dot m3-calendar-dot-missed" aria-label="Missed" />
        }
        return <div key={idx} className="m3-calendar-dot" style={{ backgroundColor: color }} aria-label={occ.item.name} />
      })}
      {dayOccurrences.length > 3 && (
        <div className="m3-calendar-dot-overflow">+{dayOccurrences.length - 3}</div>
      )}
    </div>
  )
}

function ViewToggle({ view, onViewChange }: { view: CalendarView; onViewChange?: (v: CalendarView) => void }) {
  if (!onViewChange) return null
  return (
    <div className="m3-segmented-control" role="group" aria-label="Calendar view">
      {(['month', 'week', 'agenda'] as CalendarView[]).map(v => (
        <button
          key={v}
          type="button"
          onClick={() => onViewChange(v)}
          aria-pressed={view === v}
          className={cn('m3-segmented-button capitalize', view === v && 'm3-segmented-button-selected')}
        >
          {v}
        </button>
      ))}
    </div>
  )
}

export function Calendar({
  currentDate,
  occurrences,
  selectedDate,
  onSelectDate,
  onMonthChange,
  view = 'month',
  onViewChange,
}: CalendarProps) {
  const monthStart = startOfMonth(currentDate)
  const monthEnd = endOfMonth(monthStart)
  const gridStart = startOfWeek(monthStart)
  const gridEnd = endOfWeek(monthEnd)
  const calendarDays = eachDayOfInterval({ start: gridStart, end: gridEnd })

  const weekStart = startOfWeek(currentDate)
  const weekDays = eachDayOfInterval({ start: weekStart, end: addDays(weekStart, 6) })

  const agendaDays = eachDayOfInterval({ start: currentDate, end: addDays(currentDate, 13) })
    .filter(day => occurrences.some(occ => isSameDay(occ.date, day)))

  const navigate = (dir: -1 | 1) => {
    const d = new Date(currentDate)
    if (view === 'week') d.setDate(d.getDate() + dir * 7)
    else d.setMonth(d.getMonth() + dir)
    onMonthChange(d)
  }

  const headerLabel = view === 'week'
    ? `${format(weekStart, 'MMM d')} – ${format(addDays(weekStart, 6), 'MMM d, yyyy')}`
    : format(currentDate, 'MMMM yyyy')

  return (
    <section className="rm-surface m3-calendar" aria-label="Reminder calendar">
      <div className="m3-calendar-header">
        <h2 className="m3-calendar-title">{headerLabel}</h2>
        <div className="m3-calendar-controls">
          <ViewToggle view={view} onViewChange={onViewChange} />
          <button type="button" onClick={() => navigate(-1)} aria-label={view === 'week' ? 'Previous week' : 'Previous month'} className="m3-icon-button m3-calendar-nav-button">
            <ChevronLeft size={20} aria-hidden="true" />
          </button>
          <button type="button" onClick={() => navigate(1)} aria-label={view === 'week' ? 'Next week' : 'Next month'} className="m3-icon-button m3-calendar-nav-button">
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      {view === 'month' && (
        <>
          <div className="m3-calendar-weekdays" aria-hidden="true">
            {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="m3-calendar-grid">
            {calendarDays.map((day) => {
              const dayOccurrences = occurrences.filter(occ => isSameDay(occ.date, day))
              const isCurrentMonth = isSameMonth(day, monthStart)
              const isTodayDate = isToday(day)
              const isSelected = selectedDate && isSameDay(day, selectedDate)
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => onSelectDate(day)}
                  aria-label={`${format(day, 'EEEE, MMMM d, yyyy')}${dayOccurrences.length ? `, ${dayOccurrences.length} reminders` : ', no reminders'}`}
                  aria-pressed={Boolean(isSelected)}
                  className={cn(
                    'm3-calendar-day',
                    !isCurrentMonth && 'm3-calendar-day-muted',
                    isTodayDate && 'm3-calendar-day-today',
                    isSelected && 'm3-calendar-day-selected',
                  )}
                >
                  <span>{format(day, 'd')}</span>
                  <DayDots dayOccurrences={dayOccurrences} />
                </button>
              )
            })}
          </div>
        </>
      )}

      {view === 'week' && (
        <div className="m3-calendar-grid m3-calendar-week-grid">
          {weekDays.map((day) => {
            const dayOccurrences = occurrences.filter(occ => isSameDay(occ.date, day))
            const isTodayDate = isToday(day)
            const isSelected = selectedDate && isSameDay(day, selectedDate)
            return (
              <button
                key={day.toISOString()}
                type="button"
                onClick={() => onSelectDate(day)}
                aria-label={`${format(day, 'EEEE, MMMM d, yyyy')}${dayOccurrences.length ? `, ${dayOccurrences.length} reminders` : ', no reminders'}`}
                aria-pressed={Boolean(isSelected)}
                className={cn(
                  'm3-calendar-day m3-calendar-week-day',
                  isTodayDate && 'm3-calendar-day-today',
                  isSelected && 'm3-calendar-day-selected',
                )}
              >
                <span className="m3-calendar-week-label">{format(day, 'EEE')}</span>
                <span>{format(day, 'd')}</span>
                <DayDots dayOccurrences={dayOccurrences} />
              </button>
            )
          })}
        </div>
      )}

      {view === 'agenda' && (
        <div className="m3-calendar-agenda">
          {agendaDays.length === 0 ? (
            <p className="m3-calendar-empty">No events in the next 2 weeks.</p>
          ) : (
            agendaDays.map(day => {
              const dayOccurrences = occurrences.filter(occ => isSameDay(occ.date, day))
              return (
                <button
                  key={day.toISOString()}
                  type="button"
                  onClick={() => onSelectDate(day)}
                  className="m3-calendar-agenda-day"
                  aria-label={`${format(day, 'EEEE, MMMM d, yyyy')}, ${dayOccurrences.length} reminders`}
                >
                  <div className="m3-calendar-agenda-date">
                    {isToday(day) ? 'Today' : format(day, 'EEE, MMM d')}
                  </div>
                  {dayOccurrences.map((occ, i) => (
                    <div key={i} className="flex items-center gap-2 py-1">
                      <div className="m3-calendar-dot" style={{ backgroundColor: occ.item.color_accent || 'var(--m3-primary)' }} />
                      <span className="m3-calendar-agenda-name">{occ.item.name}</span>
                    </div>
                  ))}
                </button>
              )
            })
          )}
        </div>
      )}
    </section>
  )
}
