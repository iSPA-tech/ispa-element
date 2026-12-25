import type { ReactNode, Ref } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { IconContext, IIcon } from '../foundation/icon'
import { statusIcon } from '../foundation/icons'
import { Content } from '../foundation/text'
import type { ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export type IResultStatus = 'success' | 'error' | 'info' | 'warning' | '404' | '403' | '500'

export interface IResultProps {
  ref?: Ref<ViewRef>
  /** An unknown name is `info`. */
  status?: IResultStatus
  /** The outcome, read as a heading. */
  title?: ReactNode
  /** One line of explanation. */
  subTitle?: ReactNode
  /** In place of the status icon. */
  icon?: ReactNode
  /** Actions under the text. */
  extra?: ReactNode
  /** More detail, in a sunken block. */
  children?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * Outcome of an action or a page state, with an icon, a title, a line of explanation and actions.
 *
 * Contract: packages/contracts/components/result.md
 */
export function IResult({ ref, status = 'info', title, subTitle, icon, extra, children, style, testID }: IResultProps) {
  const { theme } = useIspaConfig()
  const c = theme.colors
  // The HTTP codes have no illustration: 404 and 403 read as a warning, 500 as an error.
  const tone = status === 'success' ? 'success' : status === 'error' || status === '500' ? 'danger' : status === 'warning' || status === '404' || status === '403' ? 'warning' : 'info'
  // The dark theme needs the lighter ink colour to stand out from the page.
  const color = theme.dark && tone === 'info' ? c.infoInk : c[tone]
  const centred = (size: number, options?: Parameters<typeof textStyle>[2]) => ({ ...textStyle(theme, size, options), textAlign: 'center' as const })
  return (
    <View ref={ref} testID={testID} style={[{ alignSelf: 'stretch', alignItems: 'center', paddingHorizontal: 24, paddingVertical: 40 }, style]}>
      <View style={{ marginBottom: 16 }}>
        <IconContext.Provider value={{ size: 64, color }}>{icon ?? <IIcon icon={statusIcon(tone)} />}</IconContext.Provider>
      </View>
      {title ? (
        <Content accessibilityRole="header" style={centred(24, { weight: '600', height: 1.3 })}>
          {title}
        </Content>
      ) : null}
      {subTitle ? <Content style={{ ...centred(15, { color: 'inkMuted', height: 1.5 }), marginTop: 8 }}>{subTitle}</Content> : null}
      {extra ? <View style={{ marginTop: 24, maxWidth: '100%', flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>{extra}</View> : null}
      {children ? (
        <View style={{ alignSelf: 'stretch', marginTop: 24, padding: 16, borderRadius: theme.radius, borderWidth: 1, borderColor: c.border, backgroundColor: c.surfaceSunken }}>
          <Content style={textStyle(theme, 15, { height: 1.5 })}>{children}</Content>
        </View>
      ) : null}
    </View>
  )
}
