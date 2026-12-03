import {
  Banknote,
  Bed,
  BookOpen,
  Brush,
  Car,
  CheckCircle2,
  Coffee,
  Droplet,
  Dumbbell,
  type LucideIcon,
  Pill,
  Trash2,
} from 'lucide-react'

export const TASK_ICON_MAP: Record<string, LucideIcon> = {
  trash: Trash2,
  drop: Droplet,
  barbell: Dumbbell,
  book: BookOpen,
  car: Car,
  pill: Pill,
  broom: Brush,
  money: Banknote,
  bed: Bed,
  coffee: Coffee,
}

export const TASK_ICONS = [
  { key: 'trash', label: 'Trash', Icon: Trash2 },
  { key: 'drop', label: 'Water', Icon: Droplet },
  { key: 'barbell', label: 'Exercise', Icon: Dumbbell },
  { key: 'book', label: 'Study', Icon: BookOpen },
  { key: 'car', label: 'Car', Icon: Car },
  { key: 'pill', label: 'Medicine', Icon: Pill },
  { key: 'broom', label: 'Clean', Icon: Brush },
  { key: 'money', label: 'Bills', Icon: Banknote },
  { key: 'bed', label: 'Sleep', Icon: Bed },
  { key: 'coffee', label: 'Break', Icon: Coffee },
] as const

export const DEFAULT_TASK_ICON = CheckCircle2
