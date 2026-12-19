import { addDays, addMonths, addWeeks, endOfWeek, startOfMonth, startOfWeek } from 'date-fns';

export type CalendarNavigationKey =
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'ArrowUp'
  | 'ArrowDown'
  | 'Home'
  | 'End'
  | 'PageUp'
  | 'PageDown';

/** Move the visible calendar period without letting dates like the 31st skip a month. */
export function getCalendarPeriodNavigationDate(date: Date, direction: -1 | 1, view: 'month' | 'week'): Date {
  return view === 'week'
    ? addWeeks(date, direction)
    : addMonths(startOfMonth(date), direction);
}

export function getCalendarNavigationDate(
  date: Date,
  key: string,
  shiftKey = false,
  direction: 'ltr' | 'rtl' = 'ltr',
): Date | null {
  switch (key as CalendarNavigationKey) {
    case 'ArrowLeft': return addDays(date, direction === 'rtl' ? 1 : -1);
    case 'ArrowRight': return addDays(date, direction === 'rtl' ? -1 : 1);
    case 'ArrowUp': return addDays(date, -7);
    case 'ArrowDown': return addDays(date, 7);
    case 'Home': return startOfWeek(date);
    case 'End': return endOfWeek(date);
    case 'PageUp': return addMonths(date, shiftKey ? -12 : -1);
    case 'PageDown': return addMonths(date, shiftKey ? 12 : 1);
    default: return null;
  }
}
