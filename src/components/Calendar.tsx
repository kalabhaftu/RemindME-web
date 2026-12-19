'use client'

import { Button, ButtonGroup, ButtonGroupItem, Card, IconButton } from 'material/react'
import { symbolMarkup } from './dashboard-icons'
import { KeyboardEvent, useEffect, useRef, useState } from 'react'
import {
  format, startOfMonth, endOfMonth, startOfWeek, endOfWeek,
  eachDayOfInterval, isSameMonth, isSameDay, isToday, addDays,
} from 'date-fns'
import { ReminderOccurrence } from '@/utils/computed-fields'
import { cn } from '@/lib/cn'
import { getCalendarNavigationDate, getCalendarPeriodNavigationDate } from '@/lib/design/calendar-navigation'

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
    <div className="m3-calendar-dots" aria-hidden="true">
      {dayOccurrences.slice(0, 3).map((occ, idx) => {
        const color = occ.item.color_accent || 'var(--m3-primary)'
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

function describeDayOccurrences(dayOccurrences: ReminderOccurrence[]): string {
  if (dayOccurrences.length === 0) return 'no reminders'

  const descriptions = dayOccurrences.map(({ item, status }) => {
    const statusLabel = status === 'completed-past'
      ? 'completed'
      : status === 'missed-past'
        ? 'missed'
        : status === 'today'
          ? 'due today'
          : 'upcoming'
    return `${item.name}, ${statusLabel}`
  })

  return `${dayOccurrences.length} ${dayOccurrences.length === 1 ? 'reminder' : 'reminders'}: ${descriptions.join('; ')}`
}

function ViewToggle({ view, onViewChange }: { view: CalendarView; onViewChange?: (v: CalendarView) => void }) {
  if (!onViewChange) return null
  return (
    <ButtonGroup selection="single" required value={view} aria-label="Calendar view" onChange={(event) => {
      const value = event.detail.value
      if (value === 'month' || value === 'week' || value === 'agenda') onViewChange(value)
    }}>
      <ButtonGroupItem value="month" label="Month" />
      <ButtonGroupItem value="week" label="Week" />
      <ButtonGroupItem value="agenda" label="Agenda" />
    </ButtonGroup>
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
  const [focusDate, setFocusDate] = useState(selectedDate ?? currentDate)
  const selectedDateTimestamp = selectedDate?.getTime() ?? null
  const [previousSelectedDateTimestamp, setPreviousSelectedDateTimestamp] = useState(selectedDateTimestamp)
  if (selectedDateTimestamp !== previousSelectedDateTimestamp) {
    setPreviousSelectedDateTimestamp(selectedDateTimestamp)
    if (selectedDate) setFocusDate(selectedDate)
  }
  const gridRef = useRef<HTMLDivElement>(null)
  const pendingFocusDateRef = useRef<string | null>(null)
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
    const d = getCalendarPeriodNavigationDate(currentDate, dir, view === 'week' ? 'week' : 'month')
    setFocusDate(d)
    onMonthChange(d)
  }

  useEffect(() => {
    const dateKey = pendingFocusDateRef.current
    if (!dateKey) return
    const focusFrame = requestAnimationFrame(() => {
      gridRef.current?.querySelector(`[data-calendar-date="${dateKey}"]`)?.shadowRoot?.querySelector("button")?.focus()
      pendingFocusDateRef.current = null
    })
    return () => cancelAnimationFrame(focusFrame)
  }, [currentDate, focusDate, view])

  const handleGridKeyDown = (event: KeyboardEvent<HTMLElement>, day: Date) => {
    const direction = getComputedStyle(event.currentTarget).direction === 'rtl' ? 'rtl' : 'ltr'
    const nextDate = getCalendarNavigationDate(day, event.key, event.shiftKey, direction)
    if (!nextDate) return

    event.preventDefault()
    setFocusDate(nextDate)
    pendingFocusDateRef.current = format(nextDate, 'yyyy-MM-dd')
    const outsideVisiblePeriod = view === 'week'
      ? nextDate < weekStart || nextDate > addDays(weekStart, 6)
      : !isSameMonth(nextDate, monthStart)
    if (outsideVisiblePeriod) onMonthChange(nextDate)
  }

  const renderDayCell = (day: Date, kind: 'month' | 'week') => {
    const dayOccurrences = occurrences.filter(occ => isSameDay(occ.date, day))
    const isCurrentMonth = isSameMonth(day, monthStart)
    const isTodayDate = isToday(day)
    const isSelected = Boolean(selectedDate && isSameDay(day, selectedDate))
    const isFocusTarget = isSameDay(day, focusDate)
    return (
      <div key={day.toISOString()} role="gridcell" aria-selected={isSelected} className="m3-calendar-gridcell home-calendar-day-content">
        {kind === 'week' && <span className="m3-calendar-week-label m3-type-label-small">{format(day, 'EEE')}</span>}
        <IconButton
          type="button"
          data-calendar-date={format(day, 'yyyy-MM-dd')}
          data-calendar-view={kind}
          toggle
          selected={isSelected}
          data-selected={isSelected ? 'true' : 'false'}
          ref={(element) => {
            const control = element?.shadowRoot?.querySelector("button")
            if (control) control.tabIndex = isFocusTarget ? 0 : -1
          }}
          size="s"
          variant={isSelected ? "tonal" : isTodayDate ? "outlined" : "standard"}
          icon={`<span aria-hidden="true">${format(day, 'd')}</span>`}
          onFocus={() => setFocusDate(day)}
          onClick={() => {
            setFocusDate(day)
            onSelectDate(day)
          }}
          onKeyDown={(event) => handleGridKeyDown(event, day)}
          aria-label={`${format(day, 'EEEE, MMMM d, yyyy')}${isTodayDate ? ', today' : ''}, ${describeDayOccurrences(dayOccurrences)}`}
          className={cn('home-calendar-day', kind === 'month' && !isCurrentMonth && 'home-calendar-day-muted')}
        />
        <DayDots dayOccurrences={dayOccurrences} />
      </div>
    )
  }

  const headerLabel = view === 'week'
    ? `${format(weekStart, 'MMM d')} – ${format(addDays(weekStart, 6), 'MMM d, yyyy')}`
    : format(currentDate, 'MMMM yyyy')
  const compactHeaderLabel = view === 'week'
    ? `${format(weekStart, 'MMM d')} – ${format(addDays(weekStart, 6), isSameMonth(weekStart, addDays(weekStart, 6)) ? 'd' : 'MMM d')}`
    : format(currentDate, 'MMM yyyy')

  return (
    <Card variant="filled" className="home-calendar" aria-label="Reminder calendar">
      <div className="m3-calendar-header flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 basis-full items-center justify-between gap-2 sm:basis-auto">
          <h2 className="m3-calendar-title m3-type-title-large-emphasized whitespace-nowrap" aria-live="polite" aria-atomic="true">
            <span className="sm:hidden">{compactHeaderLabel}</span>
            <span className="hidden sm:inline">{headerLabel}</span>
          </h2>
          <div className="flex shrink-0 items-center">
            <IconButton onClick={() => navigate(-1)} aria-label={view === "week" ? "Previous week" : "Previous month"} icon={symbolMarkup("chevron_left")} />
            <IconButton onClick={() => navigate(1)} aria-label={view === "week" ? "Next week" : "Next month"} icon={symbolMarkup("chevron_right")} />
          </div>
        </div>
        <ViewToggle view={view} onViewChange={onViewChange} />
      </div>


      {view === 'month' && (
        <>
          <p className="m3-calendar-scroll-hint m3-type-body-small">Swipe horizontally to see every day.</p>
          <div className="m3-calendar-days-scroll">
            <div ref={gridRef} className="m3-calendar-grid" role="grid" aria-label={headerLabel} aria-colcount={7} aria-rowcount={calendarDays.length / 7 + 1}>
              <div className="m3-calendar-grid-row m3-calendar-weekdays" role="row">
                {['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'].map((day) => (
                  <div key={day} className="m3-type-label-small" role="columnheader" aria-label={day}>{day.slice(0, 3)}</div>
                ))}
              </div>
              {Array.from({ length: calendarDays.length / 7 }, (_, weekIndex) => (
                <div key={weekIndex} className="m3-calendar-grid-row" role="row">
                  {calendarDays.slice(weekIndex * 7, weekIndex * 7 + 7).map((day) => renderDayCell(day, 'month'))}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {view === 'week' && (
        <>
        <p className="m3-calendar-scroll-hint m3-type-body-small">Swipe horizontally to see every day.</p>
        <div className="m3-calendar-days-scroll">
          <div ref={gridRef} className="m3-calendar-grid m3-calendar-week-grid" role="grid" aria-label={headerLabel} aria-colcount={7} aria-rowcount={1}>
            <div className="m3-calendar-grid-row" role="row">
              {weekDays.map((day) => renderDayCell(day, 'week'))}
            </div>
          </div>
        </div>
        </>
      )}

      {view === 'agenda' && (
        <div className="m3-calendar-agenda">
          {agendaDays.length === 0 ? (
            <p className="m3-calendar-empty">No events in the next 2 weeks.</p>
          ) : (
            agendaDays.map(day => {
              const dayOccurrences = occurrences.filter(occ => isSameDay(occ.date, day))
              return (
                <Button
                  variant="text"
                  key={day.toISOString()}
                  type="button"
                  onClick={() => {
                    setFocusDate(day)
                    onSelectDate(day)
                  }}
                  className="m3-calendar-agenda-day"
                  aria-label={`${format(day, 'EEEE, MMMM d, yyyy')}${isToday(day) ? ', today' : ''}, ${describeDayOccurrences(dayOccurrences)}`}
                  aria-pressed={Boolean(selectedDate && isSameDay(day, selectedDate))}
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
                </Button>
              )
            })
          )}
        </div>
      )}
    </Card>
  )
}
