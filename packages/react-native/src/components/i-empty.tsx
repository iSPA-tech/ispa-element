import type { ReactNode, Ref } from 'react'
import { View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { IconContext, IIcon } from '../foundation/icon'
import { Content } from '../foundation/text'
import type { ViewRef } from '../foundation/touch'
import { textStyle } from '../theme/theme'

export interface IEmptyProps {
  ref?: Ref<ViewRef>
  /** A picture for the circle, 24 wide (20 in the simple look). Left out, an inbox. */
  icon?: ReactNode
  /** What is missing. */
  title?: ReactNode
  /** One sentence on why it is empty or what to do next. */
  description?: ReactNode
  /** The small look of a table or a list. */
  simple?: boolean
  action?: ReactNode
  style?: StyleProp<ViewStyle>
  testID?: string
}

const INBOX = {
  path: 'M4.5 3.5h11A1.5 1.5 0 0 1 17 5v10a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 3 15V5a1.5 1.5 0 0 1 1.5-1.5zM3 11.5h4a3 3 0 0 0 6 0h4',
  stroke: 1.5,
}

/**
 * Placeholder for a list or panel with nothing in it, with an icon, a title, a short explanation and one action.
 *
 * Contract: packages/contracts/components/empty.md
 */
export function IEmpty({ ref, icon, title, description, simple, action, style, testID }: IEmptyProps) {
  const { theme, t } = useIspaConfig()
  const circle = simple ? 40 : 48
  return (
    <View ref={ref} testID={testID} style={[{ alignSelf: 'stretch', alignItems: 'center', paddingHorizontal: 8 }, style]}>
      <View style={{ height: simple ? 40 : 100, justifyContent: 'center' }}>
        <View
          style={{
            width: circle,
            height: circle,
            borderRadius: circle / 2,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: theme.colors.surfaceSunken,
            borderWidth: 1,
            borderColor: theme.colors.border,
          }}
        >
          <IconContext.Provider value={{ size: simple ? 20 : 24, color: theme.colors.inkFaint }}>{icon ?? <IIcon icon={INBOX} />}</IconContext.Provider>
        </View>
      </View>
      <Content style={{ ...textStyle(theme, 15, { weight: '500', height: 1.5 }), textAlign: 'center', marginTop: 8 }}>{title || t('ispa.empty.title', 'Nothing here yet')}</Content>
      {description ? <Content style={{ ...textStyle(theme, 15, { color: 'inkMuted', height: 1.5 }), textAlign: 'center' }}>{description}</Content> : null}
      {action ? <View style={{ marginTop: 16, maxWidth: '100%' }}>{action}</View> : null}
    </View>
  )
}
