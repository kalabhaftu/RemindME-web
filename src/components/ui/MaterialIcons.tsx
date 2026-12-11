import type { AriaAttributes, CSSProperties, ReactElement } from 'react'
import { MaterialSymbol } from './MaterialSymbol'

type MaterialIconProps = {
  size?: number
  weight?: number
  className?: string
  style?: CSSProperties
  'aria-hidden'?: AriaAttributes['aria-hidden']
  'aria-label'?: string
  /** Maps legacy outline width hints to the Material Symbols variable font axis. */
  strokeWidth?: number
}

function getSymbolWeight(weight?: number, strokeWidth?: number) {
  if (weight !== undefined) return Math.max(100, Math.min(700, weight))
  if (strokeWidth === undefined) return 400

  const mapped = 100 + (strokeWidth - 1) * 300
  return Math.max(100, Math.min(700, Math.round(mapped / 50) * 50))
}

function createMaterialIcon(name: string) {
  return function MappedMaterialIcon({
    size = 24,
    weight,
    className,
    style,
    'aria-hidden': ariaHidden,
    'aria-label': ariaLabel,
    strokeWidth,
  }: MaterialIconProps): ReactElement {
    return (
      <MaterialSymbol
        name={name}
        size={size}
        weight={getSymbolWeight(weight, strokeWidth)}
        className={className}
        style={style}
        ariaHidden={ariaHidden}
        ariaLabel={ariaLabel}
      />
    )
  }
}

export const AlertCircle = createMaterialIcon('error')
export const AlertTriangle = createMaterialIcon('warning')
export const ArrowLeft = createMaterialIcon('arrow_back')
export const ArrowUpRight = createMaterialIcon('north_east')
export const Bell = createMaterialIcon('notifications')
export const BellRing = createMaterialIcon('notifications_active')
export const Calendar = createMaterialIcon('calendar_month')
export const CalendarClock = createMaterialIcon('schedule')
export const CalendarDays = createMaterialIcon('calendar_month')
export const Check = createMaterialIcon('check')
export const CheckCheck = createMaterialIcon('done_all')
export const CheckCircle2 = createMaterialIcon('check_circle')
export const CheckSquare = createMaterialIcon('task_alt')
export const ChevronDown = createMaterialIcon('expand_more')
export const ChevronLeft = createMaterialIcon('chevron_left')
export const ChevronRight = createMaterialIcon('chevron_right')
export const Circle = createMaterialIcon('radio_button_unchecked')
export const Copy = createMaterialIcon('content_copy')
export const CreditCard = createMaterialIcon('credit_card')
export const Download = createMaterialIcon('download')
export const Edit2 = createMaterialIcon('edit')
export const ExternalLink = createMaterialIcon('open_in_new')
export const FileQuestion = createMaterialIcon('help_center')
export const Gift = createMaterialIcon('redeem')
export const Home = createMaterialIcon('home')
export const LogOut = createMaterialIcon('logout')
export const Mail = createMaterialIcon('mail')
export const MessageSquare = createMaterialIcon('chat')
export const Palette = createMaterialIcon('palette')
export const Plus = createMaterialIcon('add')
export const RefreshCw = createMaterialIcon('refresh')
export const Save = createMaterialIcon('save')
export const Search = createMaterialIcon('search')
export const SearchX = createMaterialIcon('search_off')
export const Send = createMaterialIcon('send')
export const Share2 = createMaterialIcon('share')
export const ShieldAlert = createMaterialIcon('gpp_maybe')
export const ShieldCheck = createMaterialIcon('verified_user')
export const Trash2 = createMaterialIcon('delete')
export const Upload = createMaterialIcon('upload')
export const User = createMaterialIcon('person')
export const Users = createMaterialIcon('group')
export const X = createMaterialIcon('close')
export const XCircle = createMaterialIcon('cancel')
