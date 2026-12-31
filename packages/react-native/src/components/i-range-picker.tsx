import { compareDay, formatDate, startOfDay, type Picker } from '@ispa-tech/element-core/calendar'
import { useRef, useState, type ReactNode } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { atTime, CalendarPanel, DATE_FORMATS, PickerSheet, presetBlocked, Presets, RangeTabs, RangeText, snapTime, TimeWheels, useSheet, validDate, type WheelsRef } from '../foundation/calendar-panel'
import { PickerField, useField, useValue } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { SIZES, type IspaSize, type IspaStatus } from '../foundation/size'
import { weekStart as weekStartOfLocale } from '../intl'
import { IButton } from './i-button'
import type { IDatePickerTime } from './i-date-picker'

type End = 0 | 1
type Pair = [Date | null, Date | null]

export interface IRangePickerProps {
  value?: [Date | null, Date | null] | null
  defaultValue?: [Date | null, Date | null] | null
  /** The start it gives is never after the end. */
  onChange?: (value: [Date, Date] | null) => void
  format?: string
  picker?: Picker
  showTime?: boolean | IDatePickerTime
  allowClear?: boolean
  /** The names of the two ends. */
  placeholder?: [string, string]
  /** Between the two values; an arrow when left out. */
  separator?: ReactNode
  presets?: Array<{ label: string; value: [Date, Date] }>
  disabledDate?: (date: Date) => boolean
  /** Both ends, or one of them. */
  disabled?: boolean | [boolean, boolean]
  /** The values show, but cannot be changed: the sheet does not open. */
  readOnly?: boolean
  size?: IspaSize
  status?: IspaStatus
  /** What a screen reader says, for a field without a form item around it. */
  label?: string
  locale?: string
  /** 0 Sunday to 6 Saturday; the default comes from the locale. */
  weekStart?: number
  onOpenChange?: (open: boolean) => void
  /** The range was confirmed with OK. */
  onOk?: (value: [Date, Date]) => void
  style?: StyleProp<ViewStyle>
}

/**
 * Field that chooses a start day and an end day from one calendar in a sheet, with presets and an optional time.
 *
 * Contract: packages/contracts/components/range-picker.md
 */
export function IRangePicker({
  value, defaultValue = null, onChange, format, picker = 'date', showTime = false, allowClear = true, placeholder, separator, presets = [], disabledDate, disabled = false,
  readOnly = false, size = 'base', status, label, locale: ownLocale, weekStart, onOpenChange, onOk, style,
}: IRangePickerProps) {
  const config = useIspaConfig()
  const { t } = config
  const locale = ownLocale ?? config.locale
  const field = useField({ label, status })
  const firstDay = weekStart ?? weekStartOfLocale(locale)
  const time = showTime && picker === 'date' ? { format: 'HH:mm:ss', ...(typeof showTime === 'object' ? showTime : {}) } : null
  const displayFormat = format || (time ? `YYYY-MM-DD ${time.format}` : DATE_FORMATS[picker])
  const show = (date: Date | null) => (date ? formatDate(date, displayFormat, locale) : null)
  const off: [boolean, boolean] = Array.isArray(disabled) ? disabled : [disabled, disabled]
  const [stored, setValue] = useValue<Pair | null>(value, defaultValue, onChange as (value: Pair | null) => void)
  const current: Pair = [validDate(stored?.[0]), validDate(stored?.[1])]
  const sheet = useSheet(onOpenChange)
  // `jump` turns the calendar to the month of the end that was pressed.
  const [draft, setDraft] = useState<{ pair: Pair; active: End; view: Date; jump: number }>(() => ({ pair: [null, null], active: 0, view: new Date(), jump: 0 }))
  const names: [string, string] = [placeholder?.[0] || t('ispa.rangepicker.start', 'Start date'), placeholder?.[1] || t('ispa.rangepicker.end', 'End date')]
  const texts = [show(current[0]), show(current[1])] as const
  const { pair, active } = draft

  const open = () => {
    if (readOnly) return
    const first = off[0] ? 1 : 0
    setDraft({ pair: current, active: first, view: current[first] ?? startOfDay(new Date()), jump: 0 })
    sheet.show()
  }
  const commit = (start: Date, end: Date): [Date, Date] => {
    const sorted: [Date, Date] = start > end ? [end, start] : [start, end]
    sheet.close()
    setValue(sorted)
    return sorted
  }
  const wheels = useRef<WheelsRef>(null)
  /** The draft, with what stands in the band of a column that still turns. */
  const settled = (): Pair => {
    const next = wheels.current?.settle()
    return !next ? pair : active === 0 ? [next, pair[1]] : [pair[0], next]
  }
  // A chosen day goes to the active end. A new start asks for a new end, unless the end was chosen first.
  const choose = (day: Date) => {
    const pair = settled()
    const old = pair[active]
    const date = time && old ? atTime(day, old) : day
    let start = active === 0 ? date : pair[0]
    let end = active === 1 ? date : pair[0] === null || off[1] ? pair[1] : null
    if (start && end && compareDay(start, end) > 0) {
      // A swap would move an end that cannot change, so such a day is not taken.
      if (off[0] || off[1]) return
      ;[start, end] = [end, start]
    }
    setDraft({ ...draft, pair: [start, end], active: off[0] ? 1 : off[1] ? 0 : active === 0 ? 1 : 0 })
  }
  const select = (end: End) => {
    const pair = settled()
    setDraft({ pair, active: end, view: pair[end] ?? draft.view, jump: draft.jump + (pair[end] ? 1 : 0) })
  }
  const changeTime = (next: Date) => setDraft((d) => ({ ...d, pair: d.active === 0 ? [next, d.pair[1]] : [d.pair[0], next] }))
  const confirm = () => {
    const [start, end] = settled()
    if (!start || !end) return
    const sorted = commit(start, end)
    onOk?.(sorted)
  }
  const blocked = (preset: [Date, Date]) => preset.some((date) => presetBlocked(picker, date, disabledDate))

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
        suffix={<IIcon icon={icons.calendar} />}
        onClear={allowClear && (current[0] || current[1]) && !off[0] && !off[1] && !readOnly ? () => setValue(null) : undefined}
        clearLabel={t('ispa.datepicker.clear', 'Clear')}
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
        title={field.label ?? t('ispa.datepicker.calendar', 'Calendar')}
        end={
          <IButton variant="primary" disabled={!pair[0] || !pair[1]} onPress={confirm}>
            {t('ispa.datepicker.ok', 'OK')}
          </IButton>
        }
      >
        {!off[0] && !off[1] && <Presets presets={presets} blocked={blocked} onPick={([start, end]) => commit(new Date(start), new Date(end))} />}
        <RangeTabs names={names} values={[show(pair[0]), show(pair[1])]} active={active} off={off} onSelect={select} />
        <CalendarPanel
          key={`${sheet.opening}-${draft.jump}`}
          picker={picker}
          initial={draft.view}
          selected={picker === 'date' || picker === 'week' ? null : pair[active]}
          rangeStart={pair[0]}
          rangeEnd={pair[1]}
          disabledDate={disabledDate}
          locale={locale}
          weekStart={firstDay}
          onPick={choose}
        />
        {time && pair[active] && (
          <View style={{ paddingTop: 8 }}>
            <TimeWheels key={`${sheet.opening}-${active}`} ref={wheels} {...time} rows={3} value={snapTime(time, pair[active])} onChange={changeTime} />
          </View>
        )}
      </PickerSheet>
    </View>
  )
}
