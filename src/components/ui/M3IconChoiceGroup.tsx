import { MaterialSymbol } from '@/components/ui/MaterialSymbol'

export type M3IconChoice<Value extends string> = {
  value: Value
  label: string
  icon: string
}

type M3IconChoiceGroupProps<Value extends string> = {
  legend: string
  name: string
  value: Value
  options: readonly M3IconChoice<Value>[]
  onChange: (value: Value) => void
}

/** A native single-select radio group presented as icon cards. */
export function M3IconChoiceGroup<Value extends string>({
  legend,
  name,
  value,
  options,
  onChange,
}: M3IconChoiceGroupProps<Value>) {
  return (
    <fieldset className="m3-icon-choice-group">
      <legend className="m3-icon-choice-legend">{legend}</legend>
      <div className="m3-icon-choice-grid">
        {options.map((option) => {
          const selected = option.value === value
          return (
            <label key={option.value} className={`m3-icon-choice${selected ? ' m3-icon-choice-selected' : ''}`}>
              <input
                className="m3-icon-choice-input"
                type="radio"
                name={name}
                value={option.value}
                checked={selected}
                onChange={() => onChange(option.value)}
              />
              <span className="m3-icon-choice-content">
                <MaterialSymbol name={option.icon} size={24} />
                <span className="m3-icon-choice-label">{option.label}</span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
