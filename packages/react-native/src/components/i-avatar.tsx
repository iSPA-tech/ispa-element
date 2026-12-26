import { memo, useState, type ReactNode, type Ref } from 'react'
import { Image, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { IconContext, IIcon } from '../foundation/icon'
import type { IspaSize } from '../foundation/size'
import { Content } from '../foundation/text'
import type { ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface IAvatarProps {
  ref?: Ref<ViewRef>
  /** The address of the picture, or a picture of the app (`require`). */
  src?: string | ImageSourcePropType
  /** Who or what it shows. A screen reader says it in place of the initials. */
  alt?: string
  /** `small` (`xs`, `sm`) is 24 wide, `default` (`base`, `md`) 32, `large` (`lg`) 40, or a width of your own. */
  size?: IspaSize | 'small' | 'default' | 'large' | number
  shape?: 'circle' | 'square'
  /** Initials or an icon, shown without a picture or when it fails. Without one, a person. */
  children?: ReactNode
  /** The picture failed to load. */
  onError?: () => void
  style?: StyleProp<ViewStyle>
  testID?: string
}

const EXTENTS = { xs: 24, sm: 24, small: 24, base: 32, md: 32, default: 32, lg: 40, large: 40 }
const PERSON = { path: 'M10 10a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zm-7 7c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5v.5H3V17z' }

/**
 * Round or square picture of a person or an account, with a text or icon in its place when there is no picture.
 *
 * Contract: packages/contracts/components/avatar.md
 */
export const IAvatar = memo(function IAvatar({ ref, src, alt, size = 'base', shape = 'circle', children, onError, style, testID }: IAvatarProps) {
  const { theme } = useIspaConfig()
  // A picture that fails to load gives way to the children; a new `src` tries again.
  const [failed, setFailed] = useState<typeof src>(undefined)
  const extent = typeof size === 'number' ? size : EXTENTS[size]
  const fontSize = typeof size === 'number' ? Math.round(extent / 2) : extent <= 24 ? 12 : extent <= 32 ? 14 : 16
  const picture = src !== undefined && src !== '' && failed !== src

  return (
    <View
      ref={ref}
      testID={testID}
      accessible={Boolean(alt)}
      accessibilityRole={alt ? 'image' : undefined}
      accessibilityLabel={alt || undefined}
      style={[
        {
          width: extent,
          height: extent,
          flexShrink: 0,
          overflow: 'hidden',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: shape === 'circle' ? extent / 2 : theme.radius,
          backgroundColor: theme.colors.avatar,
        },
        style,
      ]}
    >
      {picture ? (
        <Image
          source={typeof src === 'string' ? { uri: src } : src}
          onError={() => {
            setFailed(src)
            onError?.()
          }}
          style={{ width: extent, height: extent }}
        />
      ) : (
        <IconContext.Provider value={{ size: extent * 0.6, color: theme.colors.inkMuted }}>
          {/* Large text must not push the initials out of the circle. */}
          <Content
            numberOfLines={1}
            adjustsFontSizeToFit
            maxFontSizeMultiplier={Math.max(1, (extent - 4) / (fontSize * 1.6))}
            style={textStyle(theme, fontSize, { color: 'inkMuted', height: 1.2 })}
          >
            {children ?? <IIcon icon={PERSON} />}
          </Content>
        </IconContext.Provider>
      )}
    </View>
  )
})
