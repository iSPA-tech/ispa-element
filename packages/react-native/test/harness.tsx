import { contrastRatio } from '@ispa-tech/element-core/color'
import { render, type RenderResult } from '@testing-library/react-native'
import type { ReactElement } from 'react'
import { StyleSheet } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { IspaProvider, type IspaProviderProps } from '../src/config'
import { over } from '../src/theme/color'
import { createTheme } from '../src/theme/theme'

const metrics = { frame: { x: 0, y: 0, width: 390, height: 844 }, insets: { top: 59, right: 0, bottom: 34, left: 0 } }

/** Renders inside a provider, light unless `colorScheme` says otherwise, on a phone with a notch. */
export const show = (ui: ReactElement, props: IspaProviderProps = {}): Promise<RenderResult> =>
  render(ui, {
    wrapper: ({ children }) => (
      <SafeAreaProvider initialMetrics={metrics}>
        <IspaProvider colorScheme="light" locale="en-US" {...props}>
          {children}
        </IspaProvider>
      </SafeAreaProvider>
    ),
  })

interface Node {
  type: string
  props: Record<string, any>
  children: Array<Node | string> | null
}

/** Checks every drawn text for a contrast of 4.5 (3 when it is large) and every control for a name, in light and in dark. */
export async function expectAccessible(ui: ReactElement) {
  for (const colorScheme of ['light', 'dark'] as const) {
    const view = await show(ui, { colorScheme })
    const problems: string[] = []
    const { colors } = createTheme(colorScheme === 'dark')
    const textOf = (node: Node | string): string => (typeof node === 'string' ? node : node.props.accessibilityElementsHidden ? '' : (node.props.accessibilityLabel ?? (node.children ?? []).map(textOf).join(' ')))
    const walk = (node: Node | string, ground: string, ink: { color: string; size: number; weight: number }, faded: boolean) => {
      if (typeof node === 'string') {
        const least = ink.size >= 24 || (ink.size >= 18.66 && ink.weight >= 700) ? 3 : 4.5
        if (node.trim() && !faded && contrastRatio(over(ink.color, ground), ground) < least) problems.push(`${colorScheme}: "${node}" is ${ink.color} on ${ground}, ${contrastRatio(over(ink.color, ground), ground)}`)
        return
      }
      const style = (StyleSheet.flatten(node.props.style) ?? {}) as Record<string, any>
      const fill = typeof style.backgroundColor === 'string' && style.backgroundColor !== 'transparent' ? over(style.backgroundColor, ground) : ground
      const next = { color: style.color ?? ink.color, size: style.fontSize ?? ink.size, weight: Number(style.fontWeight ?? ink.weight) }
      const disabled = faded || node.props.accessibilityState?.disabled === true || node.props['aria-disabled'] === true || (typeof style.opacity === 'number' && style.opacity < 1)
      const role = node.props.accessibilityRole ?? node.props.role
      if (node.props.accessible && ['button', 'checkbox', 'radio', 'switch', 'tab', 'link', 'adjustable', 'search', 'image'].includes(role) && !textOf(node).trim()) problems.push(`${colorScheme}: a ${role} has no name`)
      node.children?.forEach((child) => walk(child, fill, next, disabled))
    }
    const tree = view.toJSON() as unknown as Node | Node[] | null
    ;[tree].flat().forEach((node) => node && walk(node, colors.bg, { color: colors.ink, size: 16, weight: 400 }, false))
    expect(problems).toEqual([])
    await view.unmount()
  }
}
