import { useMemo, useState, type ReactNode } from 'react'
import { useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { flatChildren, StatStripContext } from '../foundation/figures'

export interface IStatStripProps {
  /** Columns at the widest (2 to 6); match the number of tiles so that no empty cell shows. A phone shows two, or one for 3. */
  cols?: number
  /** BCP 47 locale for the numbers of the tiles; that of a tile wins. */
  locale?: string
  children?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

function columnsAt(cols: number, width: number): number {
  const asked = [2, 3, 4, 5, 6].includes(cols) ? cols : 6
  if (asked === 2) return 2
  if (asked === 3) return width >= 640 ? 3 : 1
  if (asked === 4) return width >= 1024 ? 4 : 2
  return width >= 1280 ? asked : width >= 640 ? 3 : 2
}

/**
 * One bordered band of stat tiles separated by hairlines.
 *
 * Contract: packages/contracts/components/stat-strip.md
 */
export function IStatStrip({ cols = 6, locale, children, style, testID }: IStatStripProps) {
  const { theme } = useIspaConfig()
  const screen = useWindowDimensions()
  const [measured, setMeasured] = useState(0)
  const columns = columnsAt(cols, measured || screen.width)
  const cells = flatChildren(children)
  const rows = Array.from({ length: Math.ceil(cells.length / columns) }, (_, row) => cells.slice(row * columns, (row + 1) * columns))
  const context = useMemo(() => ({ locale }), [locale])
  return (
    <StatStripContext.Provider value={context}>
      <View
        testID={testID}
        onLayout={(event) => setMeasured(event.nativeEvent.layout.width)}
        style={[{ borderWidth: 1, borderColor: theme.colors.border, borderRadius: theme.cardRadius, overflow: 'hidden' }, style]}
      >
        {/* The gaps of one point show the colour behind them: they are the hairlines. */}
        <View style={{ gap: 1, backgroundColor: theme.colors.border }}>
          {rows.map((row, r) => (
            <View key={r} style={{ flexDirection: 'row', gap: 1 }}>
              {row.map(([key, cell]) => (
                <View key={key} style={{ flex: 1, minWidth: 0 }}>
                  {cell}
                </View>
              ))}
              {/* An odd last tile of two columns fills the row. */}
              {columns > 2 && Array.from({ length: columns - row.length }, (_, i) => <View key={i} style={{ flex: 1, backgroundColor: theme.colors.surface }} />)}
            </View>
          ))}
        </View>
      </View>
    </StatStripContext.Provider>
  )
}
