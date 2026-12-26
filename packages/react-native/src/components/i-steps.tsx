import { useState, type ReactNode } from 'react'
import { Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { Content } from '../foundation/text'
import { textStyle } from '../theme/theme'

export interface IStep {
  key?: string
  title?: ReactNode
  subTitle?: ReactNode
  description?: ReactNode
  /** Left out, it follows from `current`. */
  status?: 'wait' | 'process' | 'finish' | 'error'
}

export interface IStepsProps {
  items?: IStep[]
  /** The zero based step being worked on. */
  current?: number
  size?: 'default' | 'small'
  /** The status of the current step. */
  status?: NonNullable<IStep['status']>
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * The steps of a process, with the finished, current and coming ones told apart. Side by side, or under each other where there is no room.
 *
 * Contract: packages/contracts/components/steps.md
 */
export function ISteps({ items = [], current = 0, size = 'default', status = 'process', style, testID }: IStepsProps) {
  const { theme, t } = useIspaConfig()
  const { colors } = theme
  const screen = useWindowDimensions()
  const [measured, setMeasured] = useState(0)
  const stacked = (measured || screen.width) < 448 * screen.fontScale
  const side = Math.min(56, (size === 'small' ? 24 : 32) * screen.fontScale)
  const small = textStyle(theme, 13, { color: 'inkMuted' })

  return (
    <View testID={testID} role="list" onLayout={(event) => setMeasured(event.nativeEvent.layout.width)} style={[{ flexDirection: stacked ? 'column' : 'row' }, style]}>
      {items.map((item, i) => {
        const state = item.status ?? (i < current ? 'finish' : i === current ? status : 'wait')
        const last = i === items.length - 1
        const done = state === 'finish' || state === 'error'
        const look = {
          wait: { fill: colors.surface, edge: colors.borderStrong, ink: colors.inkMuted },
          process: { fill: colors.primary, edge: colors.primary, ink: colors.onPrimary },
          finish: { fill: colors.surface, edge: colors.primary, ink: colors.primaryInk },
          error: { fill: colors.surface, edge: colors.danger, ink: colors.dangerInk },
        }[state]
        const texts = [item.title, item.subTitle, item.description].filter((part) => part !== undefined && part !== null && part !== '')
        const said = state === 'finish' ? t('ispa.steps.finish', 'Completed') : state === 'error' ? t('ispa.steps.error', 'Error') : String(i + 1)
        const line = state === 'finish' ? colors.primary : colors.border
        const icon = (
          <View style={{ width: side, height: side, borderRadius: side / 2, borderWidth: 1, borderColor: look.edge, backgroundColor: look.fill, alignItems: 'center', justifyContent: 'center' }}>
            {done ? (
              <IIcon icon={state === 'finish' ? icons.check : icons.close} size={side / 2} color={look.ink} />
            ) : (
              <Text numberOfLines={1} adjustsFontSizeToFit style={textStyle(theme, size === 'small' ? 12 : 15, { weight: '600', color: look.ink, tabular: true })}>
                {i + 1}
              </Text>
            )}
          </View>
        )
        const title = (
          <Text style={[textStyle(theme, 15, { weight: state === 'process' ? '600' : '400', color: state === 'wait' ? 'inkMuted' : state === 'error' ? 'dangerInk' : 'ink' }), { flexShrink: 1 }]}>
            {item.title}
            {item.subTitle ? <Text style={small}>{'  '}{item.subTitle}</Text> : null}
          </Text>
        )
        const description = item.description ? <Content style={small}>{item.description}</Content> : null
        return (
          <View
            key={item.key ?? i}
            role="listitem"
            // One stop for each step: its number or how it ended, then its texts.
            accessible
            accessibilityLabel={texts.every((part) => typeof part === 'string' || typeof part === 'number') ? [said, ...texts].join(', ') : undefined}
            accessibilityState={{ selected: (i === current && (state === 'process' || state === 'error')) || undefined }}
            style={stacked ? undefined : { flex: 1 }}
          >
            {stacked ? (
              <View style={{ flexDirection: 'row', gap: 10 }}>
                {!last && <View style={{ position: 'absolute', start: side / 2 - 0.5, top: side + 4, bottom: 4, width: 1, backgroundColor: line }} />}
                {icon}
                <View style={{ flex: 1, minHeight: side, justifyContent: 'center', paddingBottom: last ? 0 : 16 }}>
                  {title}
                  {description}
                </View>
              </View>
            ) : (
              <>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  {icon}
                  {title}
                  {!last && <View style={{ flexGrow: 1, minWidth: 8, height: 1, marginEnd: 8, backgroundColor: line }} />}
                </View>
                <View style={{ paddingStart: side + 8, paddingEnd: 8 }}>{description}</View>
              </>
            )}
          </View>
        )
      })}
    </View>
  )
}
