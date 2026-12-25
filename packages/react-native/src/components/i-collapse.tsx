import { useState, type ReactNode, type Ref } from 'react'
import { Animated, I18nManager, LayoutAnimation, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { useValue } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { useAnimatedTo } from '../foundation/motion'
import type { IspaSize } from '../foundation/size'
import { Content } from '../foundation/text'
import { FocusRing, Touch, type ViewRef } from '../foundation/touch'
import { fade } from '../theme/color'
import { textStyle } from '../theme/theme'

export interface ICollapseItem {
  key: string
  header: ReactNode
  /** At the end of the header. A text is part of the header; anything else stands beside it and takes its own presses. */
  extra?: ReactNode
  content?: ReactNode
  /** Build the content before the panel is first opened (hidden), so fields inside are there. */
  forceRender?: boolean
}

export interface ICollapseProps {
  ref?: Ref<ViewRef>
  items: ICollapseItem[]
  /** Keys of the open panels. Left out, the collapse keeps them itself. */
  value?: string[]
  defaultValue?: string[]
  onChange?: (keys: string[]) => void
  /** One panel open at most. */
  accordion?: boolean
  /** True when left out. */
  bordered?: boolean
  /** No box, no tint and no lines. */
  ghost?: boolean
  /** `xs` and `sm` are small, `md` and `lg` large. */
  size?: IspaSize
  style?: StyleProp<ViewStyle>
  testID?: string
}

function Arrow({ open }: { open: boolean }) {
  const { theme } = useIspaConfig()
  const turn = useAnimatedTo(open ? 1 : 0)
  const rtl = I18nManager.isRTL
  return (
    <Animated.View style={{ flexShrink: 0, transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', rtl ? '-90deg' : '90deg'] }) }] }}>
      <IIcon icon={rtl ? icons.chevronLeft : icons.chevronRight} size={16} color={theme.colors.inkMuted} />
    </Animated.View>
  )
}

/**
 * Stack of panels whose headers open and close their content.
 *
 * Contract: packages/contracts/components/collapse.md
 */
export function ICollapse({ ref, items, value, defaultValue = [], onChange, accordion, bordered = true, ghost, size = 'base', style, testID }: ICollapseProps) {
  const { theme, reducedMotion } = useIspaConfig()
  const c = theme.colors
  const [keys, setKeys] = useValue(value, defaultValue, onChange)
  const opened = accordion ? keys.slice(0, 1) : keys
  // Panels that were opened once stay, hidden, so a form inside keeps its state.
  const [built, setBuilt] = useState<string[]>([])
  const unbuilt = opened.filter((key) => !built.includes(key))
  if (unbuilt.length) setBuilt([...built, ...unbuilt])

  const toggle = (key: string) => {
    if (!reducedMotion) LayoutAnimation.configureNext(LayoutAnimation.create(theme.motion.base, 'easeInEaseOut', 'opacity'))
    setKeys(opened.includes(key) ? opened.filter((k) => k !== key) : accordion ? [key] : [...opened, key])
  }

  const framed = bordered && !ghost
  const [across, down, pad] = size === 'xs' || size === 'sm' ? [12, 8, 12] : size === 'base' ? [16, 12, 16] : [24, 16, 24]

  return (
    <View
      ref={ref}
      testID={testID}
      style={[
        { alignSelf: 'stretch', borderRadius: theme.radius, overflow: ghost ? 'visible' : 'hidden', backgroundColor: ghost ? 'transparent' : c.surfaceSunken },
        framed && { borderWidth: 1, borderColor: c.border },
        style,
      ]}
    >
      {items.map(({ key, header, extra, content, forceRender }, index) => {
        const open = opened.includes(key)
        const words = typeof extra === 'string' || typeof extra === 'number'
        const extraText = textStyle(theme, 14, { color: 'inkMuted' })
        return (
          <View key={key} style={!ghost && index < items.length - 1 && { borderBottomWidth: 1, borderColor: c.border }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Touch onPress={() => toggle(key)} accessibilityRole="button" accessibilityState={{ expanded: open }} style={{ flex: 1 }}>
                {({ active, focused }) => (
                  <View
                    style={{
                      minHeight: theme.tapTarget,
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 12,
                      paddingHorizontal: across,
                      paddingVertical: down,
                      backgroundColor: active ? fade(c.ink, 0.06) : 'transparent',
                    }}
                  >
                    <Arrow open={open} />
                    <View style={{ flex: 1 }}>
                      <Content style={textStyle(theme, 16, { weight: '500' })}>{header}</Content>
                    </View>
                    {words && <Text style={[extraText, { flexShrink: 1, maxWidth: '35%' }]}>{extra}</Text>}
                    <FocusRing visible={focused} radius={theme.radius} gap={-4} />
                  </View>
                )}
              </Touch>
              {!words && extra ? <View style={{ paddingEnd: across, maxWidth: '45%' }}>{extra}</View> : null}
            </View>
            {(built.includes(key) || open || forceRender) && (
              <View
                accessibilityElementsHidden={!open}
                importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
                style={[
                  { display: open ? 'flex' : 'none', paddingHorizontal: pad, paddingTop: ghost ? down : framed ? pad : 4, paddingBottom: ghost ? down : pad },
                  framed && { backgroundColor: c.surface, borderTopWidth: 1, borderColor: c.border },
                ]}
              >
                <Content style={textStyle(theme, 16)}>{content}</Content>
              </View>
            )}
          </View>
        )
      })}
    </View>
  )
}
