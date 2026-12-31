import { addDays, formatDate, startOfDay, type Picker } from '@ispa-tech/element-core/calendar'
import { memo, useRef, useState } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { atTime, CalendarPanel, DATE_FORMATS, PickerSheet, presetBlocked, Presets, snapTime, TimeWheels, useSheet, validDate, type WheelsRef } from '../foundation/calendar-panel'
import { PickerField, useField, useValue } from '../foundation/field'
import { icons } from '../foundation/icons'
import { IIcon } from '../foundation/icon'
import type { IspaSize, IspaStatus } from '../foundation/size'
import { weekStart as weekStartOfLocale } from '../intl'
import { IButton } from './i-button'

export type { Picker } from '@ispa-tech/element-core/calendar'

/** The columns of a time, under the calendar of a day. */
export interface IDatePickerTime {
  format?: string
  use12Hours?: boolean
  hourStep?: number
  minuteStep?: number
  secondStep?: number
}

export interface IDatePickerProps {
  value?: Date | null
  defaultValue?: Date | null
  /** `text` is the value as the field shows it. */
  onChange?: (value: Date | null, text: string) => void
  /** Tokens such as `DD/MM/YYYY`. */
  format?: string
  /** A week, month, quarter or year is given as its first day. */
  picker?: Picker
  /** Adds time columns to a day picker; the value is then confirmed with OK. */
  showTime?: boolean | IDatePickerTime
  allowClear?: boolean
  placeholder?: string
  presets?: Array<{ label: string; value: Date }>
  disabledDate?: (date: Date) => boolean
  disabled?: boolean
  /** The value shows, but cannot be changed: the sheet does not open. */
  readOnly?: boolean
  size?: IspaSize
  status?: IspaStatus
  /** What a screen reader says, for a field without a form item around it. */
  label?: string
  locale?: string
  /** 0 Sunday to 6 Saturday; the default comes from the locale. */
  weekStart?: number
  onOpenChange?: (open: boolean) => void
  /** A value with a time was confirmed. */
  onOk?: (value: Date) => void
  style?: StyleProp<ViewStyle>
}

/**
 * Field that chooses a day, week, month, quarter or year from a calendar in a sheet, with presets and an optional time.
 *
 * Contract: packages/contracts/components/date-picker.md
 */
export const IDatePicker = memo(function IDatePicker({
  value, defaultValue = null, onChange, format, picker = 'date', showTime = false, allowClear = true, placeholder, presets = [], disabledDate, disabled = false, readOnly = false,
  size = 'base', status, label, locale: ownLocale, weekStart, onOpenChange, onOk, style,
}: IDatePickerProps) {
  const config = useIspaConfig()
  const { t } = config
  const locale = ownLocale ?? config.locale
  const field = useField({ label, status })
  const firstDay = weekStart ?? weekStartOfLocale(locale)
  const time = showTime && picker === 'date' ? { format: 'HH:mm:ss', ...(typeof showTime === 'object' ? showTime : {}) } : null
  const displayFormat = format || (time ? `YYYY-MM-DD ${time.format}` : DATE_FORMATS[picker])
  const show = (date: Date | null) => (date ? formatDate(date, displayFormat, locale) : '')
  const [stored, setValue] = useValue<Date | null>(value, defaultValue, (date) => onChange?.(date, show(date)))
  const current = validDate(stored)
  const sheet = useSheet(onOpenChange)
  // With a time: what OK would give. `jump` turns the calendar to the month of today.
  const [draft, setDraft] = useState<{ day: Date | null; time: Date; view: Date; jump: number }>(() => ({ day: null, time: new Date(), view: new Date(), jump: 0 }))
  const wheels = useRef<WheelsRef>(null)
  const today = startOfDay(new Date())
  const canToday = disabledDate?.(today) !== true

  const open = () => {
    if (readOnly) return
    if (time) setDraft({ day: current, time: snapTime(time, current ?? new Date()), view: current ?? today, jump: 0 })
    sheet.show()
  }
  const commit = (date: Date) => {
    sheet.close()
    setValue(date)
  }
  // A day keeps the time of the current value.
  const pick = (date: Date) => {
    if (time) setDraft((d) => ({ ...d, day: date }))
    else commit(picker === 'date' ? atTime(date, current) : date)
  }
  const confirm = () => {
    if (!draft.day) return
    const date = atTime(draft.day, wheels.current?.settle() ?? draft.time)
    commit(date)
    onOk?.(date)
  }
  const day = time ? draft.day : current
  const name = placeholder || t('ispa.datepicker.placeholder', 'Select date')

  return (
    <View style={[{ alignSelf: 'stretch' }, style]}>
      <PickerField
        onPress={open}
        value={show(current) || name}
        empty={!current}
        label={label}
        expanded={sheet.open}
        size={size}
        status={status}
        disabled={disabled}
        suffix={<IIcon icon={icons.calendar} />}
        onClear={allowClear && current && !readOnly ? () => setValue(null) : undefined}
        clearLabel={t('ispa.datepicker.clear', 'Clear')}
      >
        {show(current) || name}
      </PickerField>
      <PickerSheet
        open={sheet.open}
        onClose={sheet.close}
        title={field.label ?? t('ispa.datepicker.calendar', 'Calendar')}
        start={
          picker === 'date' && (
            <IButton
              variant="link"
              disabled={!canToday}
              onPress={() => {
                const now = new Date()
                if (time) setDraft((d) => ({ day: today, time: snapTime(time, now), view: today, jump: d.jump + 1 }))
                else commit(atTime(today, current))
              }}
            >
              {time ? t('ispa.timepicker.now', 'Now') : t('ispa.datepicker.today', 'Today')}
            </IButton>
          )
        }
        end={
          time && (
            <IButton variant="primary" disabled={!draft.day} onPress={confirm}>
              {t('ispa.datepicker.ok', 'OK')}
            </IButton>
          )
        }
      >
        <Presets presets={presets} blocked={(date) => presetBlocked(picker, date, disabledDate)} onPick={commit} />
        <CalendarPanel
          key={`${sheet.opening}-${draft.jump}`}
          picker={picker}
          initial={(time ? draft.view : current) ?? today}
          selected={picker === 'week' ? null : day}
          rangeStart={picker === 'week' ? day : null}
          rangeEnd={picker === 'week' && day ? addDays(day, 6) : null}
          disabledDate={disabledDate}
          locale={locale}
          weekStart={firstDay}
          onPick={pick}
        />
        {time && (
          <View style={{ paddingTop: 8 }}>
            <TimeWheels key={`${sheet.opening}-${draft.jump}`} ref={wheels} {...time} rows={3} value={draft.time} onChange={(next) => setDraft((d) => ({ ...d, time: next }))} />
          </View>
        )}
      </PickerSheet>
    </View>
  )
})
