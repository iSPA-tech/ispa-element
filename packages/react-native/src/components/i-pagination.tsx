import { pageAfterResize, pageCount, pageRange, pageWindow } from '@ispa-tech/element-core/pagination'
import { memo, useState, type ReactNode, type Ref } from 'react'
import { I18nManager, Text, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { FieldContext, useValue } from '../foundation/field'
import { IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { Panel, Sheet } from '../foundation/panel'
import type { IspaSize } from '../foundation/size'
import { Content } from '../foundation/text'
import { FocusRing, Touch, type ViewRef } from '../foundation/touch'
import { fade } from '../theme/color'
import { textStyle } from '../theme/theme'
import { IButton } from './i-button'
import { IInput } from './i-input'

export interface IPaginationProps {
  ref?: Ref<ViewRef>
  /** The page, from 1. Left out, the component keeps it. */
  current?: number
  defaultCurrent?: number
  /** Items on a page. Left out, the component keeps it. */
  pageSize?: number
  defaultPageSize?: number
  total?: number
  onChange?: (page: number, pageSize: number) => void
  /** The text before the pages, from the total and the first and last item number of the page. */
  showTotal?: (total: number, range: [number, number]) => ReactNode
  /** Left out, the page size list shows when there are more than 50 items. */
  showSizeChanger?: boolean
  pageSizeOptions?: number[]
  /** What stays after a new page size: `page`, the number of the page while it exists, or `item`, the first item on screen. */
  keepOnResize?: 'item' | 'page'
  /** Previous, a page field and next, nothing else. */
  simple?: boolean
  /** One page less on each side of the current page, and jumps of three pages. */
  showLessItems?: boolean
  /** `xs` and `sm` are drawn smaller; the target stays as large. */
  size?: IspaSize
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  testID?: string
}

/**
 * Page numbers with previous and next buttons, an optional page size list and an optional total text. Where the numbers do not fit, it
 * shows previous, "page / pages" and next.
 *
 * Contract: packages/contracts/components/pagination.md
 */
export const IPagination = memo(function IPagination({
  ref, current, defaultCurrent = 1, pageSize, defaultPageSize = 10, total = 0, onChange, showTotal, showSizeChanger, pageSizeOptions = [10, 20, 50, 100],
  keepOnResize = 'page', simple, showLessItems = false, size = 'base', disabled = false, style, testID,
}: IPaginationProps) {
  const { theme, t } = useIspaConfig()
  const screen = useWindowDimensions()
  const [width, setWidth] = useState(0)
  const [ownPage, setOwnPage] = useValue(current, defaultCurrent)
  const [per, setPer] = useValue(pageSize, defaultPageSize)
  const [choosing, setChoosing] = useState(false)
  const pages = pageCount(total, per)
  const last = Math.max(1, pages)
  // A page past the end (records were removed) shows the last page.
  const page = Math.min(Math.max(1, ownPage), last)

  // The page field of `simple`.
  const [draft, setDraft] = useState({ page, text: String(page) })
  if (draft.page !== page) setDraft({ page, text: String(page) })

  const go = (to: number) => {
    const next = Math.min(Math.max(1, Math.trunc(to)), last)
    if (disabled || !Number.isFinite(next) || next === page) return
    setOwnPage(next)
    onChange?.(next, per)
  }
  const commit = () => {
    if (draft.text.trim() !== '') go(Number(draft.text))
    // The field shows the page on screen, also when the typed one did not exist.
    setDraft({ page, text: String(page) })
  }
  const resize = (next: number) => {
    setChoosing(false)
    if (next === per) return
    // The page stays when it still exists; with fewer pages it moves to the last one.
    const kept = pageAfterResize(page, per, next, total, keepOnResize)
    setPer(next)
    setOwnPage(kept)
    onChange?.(kept, next)
  }

  const box = size === 'xs' || size === 'sm' ? 32 : 40
  const fontSize = box < 40 ? 13 : 15
  const itemWidth = Math.max(theme.tapTarget, String(pages).length * fontSize * screen.fontScale * 0.6 + 12)
  const room = width || screen.width
  let less = showLessItems
  let slots = pageWindow(page, pages, less)
  if (!less && (slots.length + 2) * itemWidth > room) {
    less = true
    slots = pageWindow(page, pages, less)
  }
  const jump = less ? 3 : 5
  const compact = (slots.length + 2) * itemWidth > room

  const figure = (value: ReactNode, selected = false) =>
    textStyle(theme, fontSize, { weight: selected ? '600' : '400', color: disabled ? 'inkFaint' : selected ? 'primaryInk' : 'ink', tabular: true })

  const item = (key: string | number, label: string, content: ReactNode, onPress: () => void, { selected = false, off = false } = {}) => (
    <Touch
      key={key}
      onPress={onPress}
      disabled={disabled || off}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || off || undefined, selected }}
    >
      {({ active, focused }) => (
        <View
          style={{
            alignSelf: 'center',
            minWidth: box,
            minHeight: box,
            paddingHorizontal: 4,
            alignItems: 'center',
            justifyContent: 'center',
            borderRadius: theme.radius,
            borderWidth: 1,
            borderColor: selected ? theme.colors.primary : 'transparent',
            backgroundColor: selected ? theme.colors.surface : active ? fade(theme.colors.ink, 0.08) : 'transparent',
          }}
        >
          {typeof content === 'string' || typeof content === 'number' ? <Text style={figure(content, selected)}>{content}</Text> : content}
          <FocusRing visible={focused} radius={theme.radius} gap={0} />
        </View>
      )}
    </Touch>
  )

  const step = (forward: boolean) => {
    const off = forward ? page >= pages : page <= 1
    return item(
      forward ? 'next' : 'prev',
      forward ? t('ispa.pagination.next', 'Next Page') : t('ispa.pagination.prev', 'Previous Page'),
      <IIcon icon={forward === !I18nManager.isRTL ? icons.chevronRight : icons.chevronLeft} size={18} color={disabled || off ? theme.colors.inkFaint : theme.colors.ink} />,
      () => go(page + (forward ? 1 : -1)),
      { off },
    )
  }

  const perPage = t('ispa.pagination.perPage', '/ page')
  const sizeText = `${per} ${perPage}`
  const sizeLabel = t('ispa.pagination.pageSize', 'Page size')
  const sizes = pageSizeOptions.includes(per) ? pageSizeOptions : [...pageSizeOptions, per].sort((a, b) => a - b)

  return (
    <View
      ref={ref}
      testID={testID}
      role="navigation"
      aria-label={t('ispa.pagination.label', 'Pagination')}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      style={[{ alignSelf: 'stretch', flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 8, rowGap: 4 }, style]}
    >
      {showTotal && (
        <Content style={textStyle(theme, fontSize, { color: 'inkMuted' })}>{showTotal(total, pageRange(page, per, total))}</Content>
      )}
      <View style={{ flexDirection: 'row', alignItems: 'center', maxWidth: '100%' }}>
        {step(false)}
        {simple ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 }}>
            <View style={{ width: Math.max(64, itemWidth + 16), flexShrink: 1 }}>
              <FieldContext.Provider value={null}>
                <IInput
                  label={t('ispa.pagination.label', 'Pagination')}
                  size={size}
                  value={draft.text}
                  onChange={(text) => setDraft({ page, text })}
                  onPressEnter={commit}
                  onBlur={commit}
                  disabled={disabled}
                  keyboardType="number-pad"
                  returnKeyType="go"
                  textAlign="center"
                />
              </FieldContext.Provider>
            </View>
            <Text style={figure(pages)}>{`/ ${pages}`}</Text>
          </View>
        ) : compact ? (
          <Text style={[figure(page), { flexShrink: 1, paddingHorizontal: 8, textAlign: 'center' }]}>{`${page} / ${pages}`}</Text>
        ) : (
          <>
            {pages === 0 && item(1, '1', 1, () => {}, { off: true })}
            {slots.map((slot) =>
              slot === 'prev'
                ? item(slot, less ? t('ispa.pagination.prev3', 'Previous 3 Pages') : t('ispa.pagination.prev5', 'Previous 5 Pages'), '•••', () => go(page - jump))
                : slot === 'next'
                  ? item(slot, less ? t('ispa.pagination.next3', 'Next 3 Pages') : t('ispa.pagination.next5', 'Next 5 Pages'), '•••', () => go(page + jump))
                  : item(slot, String(slot), slot, () => go(slot), { selected: slot === page }),
            )}
          </>
        )}
        {step(true)}
      </View>
      {(showSizeChanger ?? total > 50) && (
        <>
          <IButton
            size={size}
            accessibilityLabel={`${sizeLabel}, ${sizeText}`}
            trailing={<IIcon icon={icons.chevronDown} />}
            disabled={disabled}
            onPress={() => setChoosing(true)}
          >
            {sizeText}
          </IButton>
          <Panel open={choosing} onClose={() => setChoosing(false)} label={sizeLabel}>
            <Sheet title={sizeLabel}>
              {sizes.map((value) => (
                <Touch key={value} onPress={() => resize(value)} accessibilityRole="button" accessibilityState={{ selected: value === per }}>
                  {() => (
                    <View style={{ minHeight: theme.tapTarget, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={[textStyle(theme, 16), { flex: 1 }]}>{`${value} ${perPage}`}</Text>
                      {value === per && <IIcon icon={icons.check} color={theme.colors.primaryInk} />}
                    </View>
                  )}
                </Touch>
              ))}
            </Sheet>
          </Panel>
        </>
      )}
    </View>
  )
})
