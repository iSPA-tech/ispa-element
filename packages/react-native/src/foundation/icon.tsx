import { createContext, memo, useContext } from 'react'
import Svg, { Path } from 'react-native-svg'
import { useIspaConfig } from '../config'
import type { IspaIconData } from './icons'

/** The size and the colour that a component gives the icon inside it. */
export const IconContext = createContext<{ size?: number; color?: string }>({})

export interface IIconProps {
  /** One of `icons`, or a drawing of your own. */
  icon: IspaIconData
  /** Left out, both are those of the component around it. */
  size?: number
  color?: string
  /** What a screen reader says. Without one the icon is decoration. */
  label?: string
}

/** Draws an icon in the size and colour of the component around it, like an icon of a font. */
export const IIcon = memo(function IIcon({ icon, size, color, label }: IIconProps) {
  const around = useContext(IconContext)
  const { theme } = useIspaConfig()
  const side = size ?? around.size ?? 20
  const ink = color ?? around.color ?? theme.colors.ink
  return (
    <Svg
      width={side}
      height={side}
      viewBox="0 0 20 20"
      accessible={label !== undefined}
      accessibilityRole={label === undefined ? undefined : 'image'}
      accessibilityLabel={label}
      accessibilityElementsHidden={label === undefined}
      importantForAccessibility={label === undefined ? 'no-hide-descendants' : 'yes'}
    >
      {icon.stroke ? (
        <Path d={icon.path} stroke={ink} strokeWidth={icon.stroke} strokeLinecap="round" strokeLinejoin="round" fill="none" />
      ) : (
        <Path d={icon.path} fill={ink} fillRule="evenodd" clipRule="evenodd" />
      )}
    </Svg>
  )
})
