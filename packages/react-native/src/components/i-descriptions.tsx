import { descriptionRows } from '@ispa-tech/element-core/descriptions'
import { useState, type ReactNode } from 'react'
import { useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { Content } from '../foundation/text'
import { textStyle } from '../theme/theme'

/** `xs` is under 576 wide, `sm` from 576, `md` 768, `lg` 992, `xl` 1200 and `xxl` 1600. */
export type DescriptionsColumns = Partial<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl', number>>

export interface IDescriptionsItem {
  key?: string
  label?: ReactNode
  value?: ReactNode
  /** How many columns the pair takes. */
  span?: number
}

export interface IDescriptionsProps {
  items?: IDescriptionsItem[]
  /** A number, or a number for each screen width. */
  column?: number | DescriptionsColumns
  bordered?: boolean
  size?: 'default' | 'middle' | 'small'
  style?: StyleProp<ViewStyle>
  testID?: string
}

// From the widest to the narrowest: the first that matches and has a value wins.
const SCREENS = [['xxl', 1600], ['xl', 1200], ['lg', 992], ['md', 768], ['sm', 576], ['xs', 0]] as const
const DEFAULT_COLUMN: DescriptionsColumns = { md: 3, sm: 2, xs: 1 }
const CELLS = { default: { side: 16, block: 14, gap: 16 }, middle: { side: 16, block: 10, gap: 12 }, small: { side: 12, block: 6, gap: 8 } }

function columnsAt(column: number | DescriptionsColumns, screen: number): number {
  if (typeof column === 'number') return Math.max(1, Math.trunc(column) || 1)
  const found = SCREENS.find(([name, from]) => column[name] && screen >= from)
  return found ? column[found[0]]! : 1
}

const plain = (node: ReactNode) => typeof node === 'string' || typeof node === 'number'

/**
 * A read-only list of labels and values in a grid of columns. Where a pair gets too narrow for the text size, its label goes above the value.
 *
 * Contract: packages/contracts/components/descriptions.md
 */
export function IDescriptions({ items = [], column = DEFAULT_COLUMN, bordered = false, size = 'default', style, testID }: IDescriptionsProps) {
  const { theme } = useIspaConfig()
  const { colors } = theme
  const screen = useWindowDimensions()
  const [measured, setMeasured] = useState(0)
  const width = measured || screen.width
  const columns = columnsAt(column, screen.width)
  const rows = descriptionRows(items, columns, (item) => item.span)
  const { side, block, gap } = CELLS[size]
  const least = 240 * screen.fontScale
  const value = textStyle(theme, 15, { height: 1.45 })
  const muted = textStyle(theme, 15, { color: 'inkMuted', height: 1.45 })

  return (
    <View
      testID={testID}
      role="table"
      onLayout={(event) => setMeasured(event.nativeEvent.layout.width)}
      style={[
        bordered ? { borderWidth: 1, borderColor: colors.border, borderRadius: theme.radius, overflow: 'hidden', backgroundColor: colors.surface } : { gap },
        style,
      ]}
    >
      {rows.map((row, r) => {
        const stacked = row.some(({ span }) => (width * span) / columns < least)
        return (
          <View
            key={r}
            style={[
              { flexDirection: bordered && stacked ? 'column' : 'row' },
              bordered ? r > 0 && { borderTopWidth: 1, borderColor: colors.border } : { gap: 16 },
            ]}
          >
            {row.map(({ item, span }, i) => {
              const key = item.key ?? i
              // A pair of text is one stop; a value of its own is left to be reached.
              const one = plain(item.label) && plain(item.value)
              const filled = item.label !== undefined && item.label !== null && item.label !== ''
              if (bordered) {
                return (
                  <View key={key} role="row" accessible={one} style={[{ flexDirection: stacked ? 'column' : 'row' }, !stacked && { flex: span }]}>
                    <View
                      style={[
                        { paddingHorizontal: side, paddingVertical: block, backgroundColor: colors.surfaceSunken },
                        !stacked && { flex: 4 },
                        !stacked && i > 0 && { borderStartWidth: 1, borderColor: colors.border },
                      ]}
                    >
                      <Content style={muted}>{item.label}</Content>
                    </View>
                    <View
                      style={[
                        { paddingHorizontal: side, paddingVertical: block },
                        !stacked && { flex: span * 10 - 4, borderStartWidth: 1, borderColor: colors.border },
                      ]}
                    >
                      <Content style={value}>{item.value}</Content>
                    </View>
                  </View>
                )
              }
              return (
                <View key={key} role="row" accessible={one} style={{ flex: span, flexDirection: stacked ? 'column' : 'row', gap: stacked ? 2 : 8 }}>
                  {filled && (
                    <View style={!stacked && { flexShrink: 1, maxWidth: '50%' }}>
                      <Content style={stacked ? textStyle(theme, 13, { color: 'inkMuted', height: 1.45 }) : muted}>
                        {!stacked && plain(item.label) ? `${item.label}:` : item.label}
                      </Content>
                    </View>
                  )}
                  <View style={!stacked && { flex: 1 }}>
                    <Content style={value}>{item.value}</Content>
                  </View>
                </View>
              )
            })}
          </View>
        )
      })}
    </View>
  )
}
