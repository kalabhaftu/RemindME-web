/** Stable Material Symbols keys persisted with task reminders. */
export const TASK_ICON_MAP: Record<string, string> = {
  trash: 'delete',
  drop: 'water_drop',
  barbell: 'fitness_center',
  book: 'menu_book',
  car: 'directions_car',
  pill: 'medication',
  broom: 'cleaning_services',
  money: 'payments',
  bed: 'bedtime',
  coffee: 'coffee',
}

export const TASK_ICONS = [
  { key: 'trash', label: 'Trash', icon: TASK_ICON_MAP.trash },
  { key: 'drop', label: 'Water', icon: TASK_ICON_MAP.drop },
  { key: 'barbell', label: 'Exercise', icon: TASK_ICON_MAP.barbell },
  { key: 'book', label: 'Study', icon: TASK_ICON_MAP.book },
  { key: 'car', label: 'Car', icon: TASK_ICON_MAP.car },
  { key: 'pill', label: 'Medicine', icon: TASK_ICON_MAP.pill },
  { key: 'broom', label: 'Clean', icon: TASK_ICON_MAP.broom },
  { key: 'money', label: 'Bills', icon: TASK_ICON_MAP.money },
  { key: 'bed', label: 'Sleep', icon: TASK_ICON_MAP.bed },
  { key: 'coffee', label: 'Break', icon: TASK_ICON_MAP.coffee },
] as const

export const DEFAULT_TASK_ICON = 'task_alt'
