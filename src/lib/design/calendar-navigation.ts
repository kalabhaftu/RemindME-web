import { addDays, addMonths, endOfWeek, startOfWeek } from 'date-fns';

export type CalendarNavigationKey =
  | 'ArrowLeft'
  | 'ArrowRight'
  | 'ArrowUp'
  | 'ArrowDown'
  | 'Home'
  | 'End'
  | 'PageUp'
  | 'PageDown';

export function getCalendarNavigationDate(
  date: Date,
  key: string,
  shiftKey = false,
): Date | null {
  switch (key as CalendarNavigationKey) {
    case 'ArrowLeft': return addDays(date, -1);
    case 'ArrowRight': return addDays(date, 1);
    case 'ArrowUp': return addDays(date, -7);
    case 'ArrowDown': return addDays(date, 7);
    case 'Home': return startOfWeek(date);
    case 'End': return endOfWeek(date);
    case 'PageUp': return addMonths(date, shiftKey ? -12 : -1);
    case 'PageDown': return addMonths(date, shiftKey ? 12 : 1);
    default: return null;
  }
}
