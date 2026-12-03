import { DEFAULT_TASK_ICON, TASK_ICON_MAP } from '@/lib/task-icons'

export function DynamicIcon({ name, className, style }: { name: string, className?: string, style?: React.CSSProperties }) {
  const Icon = TASK_ICON_MAP[name] ?? DEFAULT_TASK_ICON
  return <Icon className={className} style={style} aria-hidden="true" />
}
