import { DEFAULT_TASK_ICON, TASK_ICON_MAP } from '@/lib/task-icons'
import { MaterialSymbol } from '@/components/ui/MaterialSymbol'

export function DynamicIcon({ name, className, style }: { name: string, className?: string, style?: React.CSSProperties }) {
  const symbol = TASK_ICON_MAP[name] ?? DEFAULT_TASK_ICON
  return <MaterialSymbol name={symbol} size={24} weight={500} className={className} style={style} />
}
