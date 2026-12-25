import type { Ref } from 'react'
import { Text, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import type { ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'
import { IAvatar, type IAvatarProps } from './i-avatar'

export interface IAvatarGroupItem {
  name: string
  src?: string | ImageSourcePropType
}

export interface IAvatarGroupProps {
  ref?: Ref<ViewRef>
  /** The people. Without a `src` the initials of the name are drawn. */
  items?: IAvatarGroupItem[]
  /** How many avatars are shown; the rest are counted in one "+N" chip. */
  max?: number
  /** An avatar size. */
  size?: IAvatarProps['size']
  /** Names the group. */
  label?: string
  style?: StyleProp<ViewStyle>
  testID?: string
}

// The first letter of the first two words, by character and not by code unit: an emoji is two of those.
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0]!.toUpperCase())
    .join('')

/**
 * A row of overlapping avatars for the people on a task, a team or a thread, with one "+N" chip for the rest.
 *
 * Contract: packages/contracts/components/avatar-group.md
 */
export function IAvatarGroup({ ref, items = [], max = 4, size = 'base', label, style, testID }: IAvatarGroupProps) {
  const { theme, t } = useIspaConfig()
  const people = items.filter((item) => !!item && typeof item.name === 'string')
  const limit = Number.isFinite(max) ? Math.max(0, Math.floor(max)) : 4
  const hidden = people.slice(limit)
  const names = hidden.map((person) => person.name).join(', ')

  const own = typeof size === 'number'
  const small = size === 'xs' || size === 'sm' || size === 'small'
  const large = size === 'lg' || size === 'large'
  const overlap = own ? size * 0.17 : small ? 2 : 4
  // A little smaller than in an avatar alone, so that the next avatar does not cover the second letter.
  const fontSize = 0.85 * (own ? size / 2 : small ? 12 : large ? 16 : 14)
  const extent = own ? size : small ? 24 : large ? 40 : 32

  const avatar = (index: number, props: IAvatarProps, text: string) => (
    // The ring in the surface colour keeps the edges apart.
    <View key={index} style={{ padding: 2, borderRadius: 999, backgroundColor: theme.colors.surface, marginStart: index ? -(4 + overlap) : 0 }}>
      <IAvatar {...props} size={size}>
        <Text numberOfLines={1} maxFontSizeMultiplier={Math.max(1, (extent - 8) / (fontSize * 1.6))} style={textStyle(theme, fontSize, { color: 'inkMuted', height: 1.2 })}>
          {text}
        </Text>
      </IAvatar>
    </View>
  )

  return (
    <View
      ref={ref}
      testID={testID}
      role="group"
      aria-label={label || t('ispa.avatar-group.label', 'Members')}
      style={[{ flexDirection: 'row', flexWrap: 'wrap', maxWidth: '100%' }, style]}
    >
      {people.slice(0, limit).map((person, index) => avatar(index, { src: person.src, alt: person.name }, initials(person.name)))}
      {hidden.length > 0 && avatar(Math.min(limit, people.length), { alt: t('ispa.avatar-group.more', '{count} more: {names}', { count: hidden.length, names }) }, `+${hidden.length}`)}
    </View>
  )
}
