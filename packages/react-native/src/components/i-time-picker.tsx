import { formatDate } from '@ispa-tech/element-core/calendar'
import { memo, useRef, useState } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { atTime, PickerSheet, snapTime, TimeWheels, useSheet, validDate, type WheelsRef } from '../foundation/calendar-panel'
import { PickerField, useField, useValue } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import type { IspaSize, IspaStatus } from '../foundation/size'
import { IButton } from './i-button'

export interface ITimePickerProps {
  /** Only its time of day is shown; its day is kept. */
  value?: Date | null
  defaultValue?: Date | null
  onChange?: (value: Date | null) => void
  /** Tokens such as `HH:mm`; the columns come from them. */
  format?: string
  use12Hours?: boolean
  hourStep?: number
  minuteStep?: number
  secondStep?: number
  allowClear?: boolean
  placeholder?: string
  disabled?: boolean
  /** The value shows, but cannot be changed: the sheet does not open. */
  readOnly?: boolean
  size?: IspaSize
  status?: IspaStatus
  /** What a screen reader says, for a field without a form item around it. */
  label?: string
  locale?: string
  onOpenChange?: (open: boolean) => void
  /** The time was confirmed with OK. */
  onOk?: (value: Date) => void
  style?: StyleProp<ViewStyle>
}

/**
 * Field that chooses a time of day with columns that turn in a sheet, on a 12 or 24 hour clock and in steps.
 *
 * Contract: packages/contracts/components/time-picker.md
 */
export const ITimePicker = memo(function ITimePicker({
  value, defaultValue = null, onChange, format = 'HH:mm:ss', use12Hours = false, hourStep = 1, minuteStep = 1, secondStep = 1, allowClear = true, placeholder,
  disabled = false, readOnly = false, size = 'base', status, label, locale: ownLocale, onOpenChange, onOk, style,
}: ITimePickerProps) {
  const config = useIspaConfig()
  const { t } = config
  const locale = ownLocale ?? config.locale
  const field = useField({ label, status })
  const [stored, setValue] = useValue<Date | null>(value, defaultValue, onChange)
  const current = validDate(stored)
  const sheet = useSheet(onOpenChange)
  const spec = { format, use12Hours, hourStep, minuteStep, secondStep }
  const [draft, setDraft] = useState(() => new Date())
  const wheels = useRef<WheelsRef>(null)
  // Now ends the turn of a column.
  const [jump, setJump] = useState(0)
  const name = placeholder || t('ispa.timepicker.placeholder', 'Select time')
  const text = current ? formatDate(current, format, locale) : name

  const open = () => {
    if (readOnly) return
    // It starts at the value, or now; nothing is set before OK.
    setDraft(snapTime(spec, current ?? new Date()))
    sheet.show()
  }
  const confirm = () => {
    const time = wheels.current?.settle() ?? draft
    sheet.close()
    setValue(time)
    onOk?.(time)
  }

  return (
    <View style={[{ alignSelf: 'stretch' }, style]}>
      <PickerField
        onPress={open}
        value={text}
        empty={!current}
        label={label}
        expanded={sheet.open}
        size={size}
        status={status}
        disabled={disabled}
        suffix={<IIcon icon={icons.clock} />}
        onClear={allowClear && current && !readOnly ? () => setValue(null) : undefined}
        clearLabel={t('ispa.timepicker.clear', 'Clear')}
      >
        {text}
      </PickerField>
      <PickerSheet
        open={sheet.open}
        onClose={sheet.close}
        title={field.label ?? name}
        start={
          // The day of the value stays.
          <IButton variant="link" onPress={() => (setJump(jump + 1), setDraft((from) => snapTime(spec, atTime(from, new Date()))))}>
            {t('ispa.timepicker.now', 'Now')}
          </IButton>
        }
        end={
          <IButton variant="primary" onPress={confirm}>
            {t('ispa.datepicker.ok', 'OK')}
          </IButton>
        }
      >
        <TimeWheels key={`${sheet.opening}-${jump}`} ref={wheels} {...spec} value={draft} onChange={setDraft} />
      </PickerSheet>
    </View>
  )
})
