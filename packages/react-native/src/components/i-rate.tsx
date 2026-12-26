import { sliderKey } from '@ispa-tech/element-core/slider'
import { memo, useState, type Ref } from 'react'
import { I18nManager, View, type AccessibilityActionEvent, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useField, useValue } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { useSideDrag } from '../foundation/side-drag'
import type { IspaSize, IspaStatus } from '../foundation/size'
import type { ViewRef } from '../foundation/touch'

export interface IRateProps {
  ref?: Ref<ViewRef>
  value?: number
  defaultValue?: number
  onChange?: (value: number) => void
  count?: number
  allowHalf?: boolean
  /** The same score again clears it. */
  allowClear?: boolean
  /** Shows the score only, as an image with a name. */
  disabled?: boolean
  /** The size of the stars. */
  size?: IspaSize
  label?: string
  status?: IspaStatus
  style?: StyleProp<ViewStyle>
  testID?: string
}

const STAR: Record<IspaSize, number> = { xs: 16, sm: 20, base: 28, md: 32, lg: 36 }

/**
 * A row of stars that shows a score, or lets a person give one, in whole or half steps, by tap or sideways drag. A screen reader changes it
 * with its increment and decrement actions.
 *
 * Contract: packages/contracts/components/rate.md
 */
export const IRate = memo(function IRate({ ref, value, defaultValue = 0, onChange, count = 5, allowHalf = false, allowClear = true, disabled = false, size = 'base', label, status, style, testID }: IRateProps) {
  const { theme, t, locale } = useIspaConfig()
  const field = useField({ label, status })
  const [score, setScore] = useValue(value, defaultValue, onChange)
  const [preview, setPreview] = useState<number | null>(null)
  const [width, setWidth] = useState(0)
  const step = allowHalf ? 0.5 : 1
  const star = STAR[size]
  const target = disabled ? star + 6 : theme.tapTarget
  const cell = width ? width / count : target
  const drawn = Math.min(star, cell)
  const spoken = t('ispa.rate.value', '{value} of {count} stars', { value: new Intl.NumberFormat(locale).format(score), count })

  const at = (x: number) => {
    const along = I18nManager.isRTL ? cell * count - x : x
    return Math.min(count, Math.max(step, Math.ceil(along / cell / step) * step))
  }
  const give = (next: number) => next !== score && setScore(next)
  const drag = useSideDrag({
    onTap: (x) => give(allowClear && at(x) === score ? 0 : at(x)),
    onDrag: (x) => setPreview(at(x)),
    onDragEnd: (cancelled) => {
      if (!cancelled && preview !== null) give(preview)
      setPreview(null)
    },
  })
  const act = (event: AccessibilityActionEvent) => {
    const name = event.nativeEvent.actionName
    if (name === 'increment' || name === 'decrement') give(sliderKey(name === 'increment' ? 'ArrowRight' : 'ArrowLeft', score, 0, count, step)!)
  }

  return (
    <View
      ref={ref}
      testID={testID}
      {...(disabled
        ? { accessibilityRole: 'image' as const, accessibilityLabel: [field.label, spoken].filter(Boolean).join(', ') }
        : {
            ...drag,
            accessibilityRole: 'adjustable' as const,
            accessibilityLabel: field.label,
            accessibilityHint: field.message,
            accessibilityValue: { text: spoken },
            accessibilityActions: [{ name: 'increment' }, { name: 'decrement' }],
            onAccessibilityAction: act,
          })}
      accessible
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[{ alignSelf: 'flex-start', flexDirection: 'row', width: target * count, maxWidth: '100%' }, style]}
    >
      {Array.from({ length: count }, (_, i) => (
        <View
          key={i}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={{ flex: 1, minHeight: Math.max(target, drawn), alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}
        >
          <View style={{ width: drawn, height: drawn }}>
            <IIcon icon={icons.star} size={drawn} color={theme.colors.borderStrong} />
            <View style={{ position: 'absolute', top: 0, bottom: 0, start: 0, overflow: 'hidden', width: drawn * Math.min(1, Math.max(0, (preview ?? score) - i)) }}>
              <View style={{ width: drawn }}>
                <IIcon icon={icons.star} size={drawn} color={theme.colors.bandWait} />
              </View>
            </View>
          </View>
        </View>
      ))}
    </View>
  )
})
