/*
 * Ant Design Vue theme built from the element tokens, for applications that show both libraries side by side.
 *
 * Ant Design derives its hover and active ramps from literal colours at render time and cannot read CSS custom
 * properties, so the values are read from the computed style of the root.
 *
 * The result holds what is in effect on the root at the time of the call: `light` is right while the root is
 * light, `darkTokens` and `darkComponents` while it is dark (`.dark` or `[data-theme="dark"]`). Call it again
 * after the theme changes and use the half that matches.
 *
 * "Source" in the comments below is base-admin/src/config/antd-theme.js, the hand-kept file this replaces.
 */

export type AntdTokens = Record<string, string | number>
/** Fits the `theme` prop of `a-config-provider` (`ThemeConfig`); ant-design-vue is not a dependency of this package. */
export interface AntdTheme {
  token: AntdTokens
}
export interface AntdThemeBridge {
  light: AntdTheme
  /** Spread over `light.token`, together with Ant Design's dark algorithm. */
  darkTokens: AntdTokens
  darkComponents: Record<string, AntdTokens>
}

// `rgb(r g b / a)` becomes `rgba(r, g, b, a)`: the colour parser of Ant Design does not read the slash form.
const SLASH_RGB = /^rgba?\(\s*([\d.]+%?)\s+([\d.]+%?)\s+([\d.]+%?)\s*\/\s*([\d.]+%?)\s*\)$/

export function createAntdTheme(root?: Element): AntdThemeBridge {
  const style = getComputedStyle(root ?? document.documentElement)
  const token = (name: string): string => {
    const value = style.getPropertyValue(name).trim()
    if (!value) throw new Error(`[ispa-element] createAntdTheme: ${name} is not set on the root. Import @ispa-tech/element-tokens before calling it.`)
    return value.replace(SLASH_RGB, 'rgba($1, $2, $3, $4)')
  }

  return {
    light: {
      token: {
        colorPrimary: token('--color-brand-700'),
        colorLink: token('--color-primary-ink'),
        colorLinkHover: token('--color-brand-800'),
        colorInfo: token('--color-info'),
        colorSuccess: token('--color-success'),
        colorWarning: token('--color-warning'),
        colorError: token('--color-danger'),
        // Status fills are set explicitly: Ant Design would derive grey-olive tints from the status colours.
        // The four borders have no token; they are the Tailwind 200 steps (source lines 28 to 34).
        colorSuccessBg: token('--color-success-soft'),
        colorSuccessBorder: '#bbf7d0', // green-200, source line 28
        colorWarningBg: token('--color-warning-soft'),
        colorWarningBorder: '#fde68a', // amber-200, source line 30
        colorErrorBg: token('--color-danger-soft'),
        colorErrorBorder: '#fecaca', // red-200, source line 32
        colorInfoBg: token('--color-info-soft'),
        colorInfoBorder: '#c7d2fe', // indigo-200, source line 34
        colorTextBase: token('--color-ink'),
        colorBorder: token('--color-border-strong'),
        borderRadius: 8, // pixels; the tokens have no general radius. Source line 37.
        fontFamily: token('--font-sans'),
      },
    },
    darkTokens: {
      colorBgBase: token('--color-surface'),
      colorBgLayout: token('--color-bg'),
      colorBgContainer: token('--color-surface'),
      colorBgElevated: token('--color-surface-hover'),
      colorTextBase: token('--color-ink'),
      colorBorder: token('--color-border-strong'),
      colorBorderSecondary: token('--color-border'),
      // The borders are the colour of the soft fill at a higher alpha; no token (source lines 55 to 61).
      colorSuccessBg: token('--color-success-soft'),
      colorSuccessBorder: 'rgba(74, 222, 128, 0.32)', // source line 55
      colorWarningBg: token('--color-warning-soft'),
      colorWarningBorder: 'rgba(251, 191, 36, 0.32)', // source line 57
      colorErrorBg: token('--color-danger-soft'),
      colorErrorBorder: 'rgba(248, 113, 113, 0.32)', // source line 59
      colorInfoBg: token('--color-info-soft'),
      colorInfoBorder: 'rgba(165, 180, 252, 0.34)', // source line 61
      colorLink: token('--color-primary-ink'),
      colorLinkHover: token('--color-brand-200'),
    },
    // Tabs colour the active label and the ink bar with colorPrimary. brand-700 is a fill colour, too dark as text
    // on the dark surface, so tabs use the dark primary ink.
    darkComponents: {
      Tabs: {
        colorPrimary: token('--color-brand-300'),
        colorPrimaryHover: token('--color-brand-200'),
        colorPrimaryActive: token('--color-brand-400'),
      },
    },
  }
}
