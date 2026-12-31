import { formatDate } from '@ispa-tech/element-core/calendar'
import { useRef, useState } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { PickerSheet, RangeTabs, RangeText, snapTime, TimeWheels, useSheet, validDate, type WheelsRef } from '../foundation/calendar-panel'
import { PickerField, useField, useValue } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { SIZES, type IspaSize, type IspaStatus } from '../foundation/size'
import { IButton } from './i-button'

type End = 0 | 1
type Pair = [Date | null, Date | null]
const seconds = (date: Date) => date.getHours() * 3600 + date.getMinutes() * 60 + date.getSeconds()

export interface ITimeRangePickerProps {
  /** Only the time of day of the two dates counts. */
  value?: [Date | null, Date | null] | null
  defaultValue?: [Date | null, Date | null] | null
  onChange?: (value: [Date, Date] | null) => void
  format?: string
  use12Hours?: boolean
  hourStep?: number
  minuteStep?: number
  secondStep?: number
  allowClear?: boolean
  /** The names of the two ends. */
  placeholder?: [string, string]
  /** Between the two values; an arrow when left out. */
  separator?: string
  /** Both ends, or one of them. */
  disabled?: boolean | [boolean, boolean]
  /** The values show, but cannot be changed: the sheet does not open. */
  readOnly?: boolean
  size?: IspaSize
  status?: IspaStatus
  /** What a screen reader says, for a field without a form item around it. */
  label?: string
  locale?: string
  onOpenChange?: (open: boolean) => void
  /** The pair was confirmed with OK. */
  onOk?: (value: [Date, Date]) => void
  style?: StyleProp<ViewStyle>
}

/**
 * Field that chooses a start time and an end time of day, with the columns of the time picker in a sheet. An end before the start swaps the
 * two: a range does not run over midnight.
 *
 * Contract: packages/contracts/components/time-range-picker.md
 */
export function ITimeRangePicker({
  value, defaultValue = null, onChange, format = 'HH:mm:ss', use12Hours = false, hourStep = 1, minuteStep = 1, secondStep = 1, allowClear = true, placeholder, separator,
  disabled = false, readOnly = false, size = 'base', status, label, locale: ownLocale, onOpenChange, onOk, style,
}: ITimeRangePickerProps) {
  const config = useIspaConfig()
  const { t } = config
  const locale = ownLocale ?? config.locale
  const field = useField({ label, status })
  const off: [boolean, boolean] = Array.isArray(disabled) ? disabled : [disabled, disabled]
  const [stored, setValue] = useValue<Pair | null>(value, defaultValue, onChange as (value: Pair | null) => void)
  const current: Pair = [validDate(stored?.[0]), validDate(stored?.[1])]
  const sheet = useSheet(onOpenChange)
  const spec = { format, use12Hours, hourStep, minuteStep, secondStep }
  const [draft, setDraft] = useState<{ pair: Pair; active: End; now: Date }>(() => ({ pair: [null, null], active: 0, now: new Date() }))
  const show = (date: Date | null) => (date ? formatDate(date, format, locale) : null)
  const names: [string, string] = [placeholder?.[0] || t('ispa.timepicker.start', 'Start time'), placeholder?.[1] || t('ispa.timepicker.end', 'End time')]
  const texts = [show(current[0]), show(current[1])] as const
  const { pair, active } = draft
  // What the columns show: the end starts at the start when it has no time of its own.
  const shown = snapTime(spec, pair[active] ?? (active === 1 ? pair[0] : null) ?? draft.now)

  const open = () => {
    if (readOnly) return
    setDraft({ pair: current, active: off[0] ? 1 : 0, now: new Date() })
    sheet.show()
  }
  const wheels = useRef<WheelsRef>(null)
  const change = (next: Date) => setDraft((d) => ({ ...d, pair: d.active === 0 ? [next, d.pair[1]] : [d.pair[0], next] }))
  // OK takes what the columns show: first the start, which moves on to the end, then the end.
  const confirm = () => {
    const time = wheels.current?.settle() ?? shown
    const next: Pair = active === 0 ? [time, pair[1]] : [pair[0], time]
    if (active === 0 && !off[1]) return setDraft({ ...draft, pair: next, active: 1 })
    const [start, end] = next
    if (!start || !end) return setDraft({ ...draft, pair: next, active: !start && !off[0] ? 0 : active })
    const sorted: [Date, Date] = seconds(start) > seconds(end) ? [end, start] : [start, end]
    sheet.close()
    setValue(sorted)
    onOk?.(sorted)
  }

  // An end that is left keeps the turn of its column.
  const select = (end: End) => {
    const time = wheels.current?.settle()
    setDraft({ ...draft, active: end, pair: !time ? pair : active === 0 ? [time, pair[1]] : [pair[0], time] })
  }

  return (
    <View style={[{ alignSelf: 'stretch' }, style]}>
      <PickerField
        onPress={open}
        value={texts[0] || texts[1] ? `${names[0]} ${texts[0] ?? ''}, ${names[1]} ${texts[1] ?? ''}` : names.join(', ')}
        label={label}
        expanded={sheet.open}
        size={size}
        status={status}
        disabled={off[0] && off[1]}
        suffix={<IIcon icon={icons.clock} />}
        onClear={allowClear && (current[0] || current[1]) && !off[0] && !off[1] && !readOnly ? () => setValue(null) : undefined}
        clearLabel={t('ispa.timepicker.clear', 'Clear')}
      >
        <RangeText
          texts={[texts[0] ?? names[0], texts[1] ?? names[1]]}
          empty={[!texts[0], !texts[1]]}
          separator={separator}
          disabled={off[0] && off[1]}
          fontSize={SIZES[size].fontSize}
          iconSize={SIZES[size].icon}
        />
      </PickerField>
      <PickerSheet
        open={sheet.open}
        onClose={sheet.close}
        title={field.label ?? t('ispa.timepicker.placeholder', 'Select time')}
        end={
          <IButton variant="primary" onPress={confirm}>
            {t('ispa.datepicker.ok', 'OK')}
          </IButton>
        }
      >
        <RangeTabs names={names} values={[show(pair[0]), show(pair[1])]} active={active} off={off} onSelect={select} />
        <TimeWheels key={`${sheet.opening}-${active}`} ref={wheels} {...spec} value={shown} onChange={change} />
      </PickerSheet>
    </View>
  )
}
