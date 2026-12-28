import { contrastRatio, parseHex } from '@ispa-tech/element-core/color'
import type { TextStyle, ViewStyle } from 'react-native'
import { fade, lighten, mix } from './color'
import { darkColors, expressiveMotion, lightColors, standardMotion, type IspaColors } from './tokens.g'

export type { IspaColors } from './tokens.g'

type Curve = readonly [number, number, number, number]
export interface IspaMotion {
  instant: number
  fast: number
  base: number
  slow: number
  slower: number
  slowest: number
  standardCurve: Curve
  smoothCurve: Curve
}

/** The look of the components: colours, movement, corner radii and the size of a touch target. */
export interface IspaTheme {
  dark: boolean
  colors: IspaColors
  motion: IspaMotion
  /** Left out, the components take the font of the system. */
  fontFamily?: string
  /** The corners of buttons and fields. */
  radius: number
  /** The corners of cards, dialogs and sheets. */
  cardRadius: number
  /** The least width and height that a finger gets, also when the control is drawn smaller. */
  tapTarget: number
}

export interface IspaThemeOptions {
  /** A hex colour. The text on it, the text in it and its soft fill are made from it, each readable on the theme. */
  primary?: string
  /** Longer movements and a selection that springs. */
  expressive?: boolean
  fontFamily?: string
  radius?: number
  cardRadius?: number
  /** Single colours of your own, for the light and for the dark theme. */
  light?: Partial<IspaColors>
  dark?: Partial<IspaColors>
}

function withPrimary(colors: IspaColors, given: string, dark: boolean): IspaColors {
  const primary = parseHex(given)
  if (!primary) throw new Error(`iSPA Element: the primary colour "${given}" is not a hex colour.`)
  let ink = primary
  const good = () => contrastRatio(ink, colors.surface) >= 4.5 && contrastRatio(ink, colors.bg) >= 4.5
  for (let i = 0; i < 50 && !good(); i++) ink = lighten(ink, dark ? 0.02 : -0.02)
  return {
    ...colors,
    primary,
    primaryHover: lighten(primary, -0.07),
    primaryInk: ink,
    primarySoft: dark ? fade(primary, 0.18) : mix('#ffffff', primary, 0.1),
    onPrimary: contrastRatio(primary, '#ffffff') >= 4.5 ? '#ffffff' : '#000000',
    focus: ink,
    chart1: primary,
  }
}

/**
 * What stands above a sunken track, such as the chosen segment. In the dark a little of the text colour lifts it; the colour of the edges
 * would not do, because an app may have light ones, on which the text cannot be read.
 */
export const raised = ({ dark, colors }: IspaTheme): string => (dark ? mix(colors.surface, colors.ink, 0.18) : colors.surface)

/** The light or the dark theme with the wishes of the app. */
export function createTheme(dark: boolean, options: IspaThemeOptions = {}): IspaTheme {
  const colors = dark ? darkColors : lightColors
  return {
    dark,
    colors: { ...(options.primary ? withPrimary(colors, options.primary, dark) : colors), ...options[dark ? 'dark' : 'light'] },
    motion: options.expressive ? expressiveMotion : standardMotion,
    fontFamily: options.fontFamily,
    radius: options.radius ?? 8,
    cardRadius: options.cardRadius ?? 12,
    tapTarget: 48,
  }
}

export interface TextOptions {
  weight?: '400' | '500' | '600' | '700'
  /** A colour of the theme by its name, or any other colour. */
  color?: string
  /** The line height as a multiple of the size. */
  height?: number
  tabular?: boolean
}

/** A text style of the theme. */
export const textStyle = (theme: IspaTheme, size: number, { weight = '400', color, height = 1.4, tabular }: TextOptions = {}): TextStyle => ({
  fontSize: size,
  lineHeight: Math.round(size * height),
  fontWeight: weight,
  color: color === undefined ? theme.colors.ink : (theme.colors[color as keyof IspaColors] ?? color),
  ...(theme.fontFamily && { fontFamily: theme.fontFamily }),
  ...(tabular && { fontVariant: ['tabular-nums'] }),
})

/** The shadow of what floats: sheets, dialogs, popovers, toasts. */
export const floating = (theme: IspaTheme): ViewStyle => ({
  boxShadow: theme.dark ? '0 12px 28px #00000066, 0 4px 8px #0000004d' : '0 12px 28px #0f172a1f, 0 4px 8px #0f172a14',
})

/** The dark area behind a dialog or a sheet. */
export const SCRIM = '#00000073'
