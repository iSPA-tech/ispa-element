import { useIspaConfig } from '@ispa-tech/element-react-native'
import { useState, type ReactNode } from 'react'
import { Text, View } from 'react-native'

/** One example on a page of the gallery: a name and what it shows. */
export interface GalleryEntry {
  name: string
  render: () => ReactNode
  /** Scrolls by itself and so takes the whole page. */
  fills?: boolean
}

/** The examples of a page under each other. */
export function GalleryList({ entries }: { entries: GalleryEntry[] }) {
  const { theme } = useIspaConfig()
  return (
    <View style={{ gap: 32, flexGrow: 1, flexShrink: 1 }}>
      {entries.map(({ name, render: Example, fills }) => (
        <View key={name} style={[{ gap: 10 }, fills && { flex: 1 }]}>
          <Text accessibilityRole="header" style={{ fontSize: 13, lineHeight: 18, fontWeight: '500', color: theme.colors.inkMuted }}>
            {name}
          </Text>
          <Example />
        </View>
      ))}
    </View>
  )
}

/** Things beside each other that go to the next line. */
export const Row = ({ children }: { children: ReactNode }) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 4 }}>{children}</View>

/** Keeps a value for a controlled component on a page. */
export function Holds<T>({ first, children }: { first: T; children: (value: T, set: (value: T) => void) => ReactNode }) {
  const [value, setValue] = useState(first)
  return <>{children(value, setValue)}</>
}
