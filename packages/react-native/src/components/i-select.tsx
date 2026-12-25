import { foldText } from '@ispa-tech/element-core/command-filter'
import { useEffect, useRef, useState, type ReactElement, type ReactNode } from 'react'
import { Animated, FlatList, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import { useIspaConfig } from '../config'
import { announce } from '../foundation/announce'
import { FieldContext, PickerField, useField } from '../foundation/field'
import { IconContext, IIcon } from '../foundation/icon'
import { icons } from '../foundation/icons'
import { useAnimatedTo } from '../foundation/motion'
import { Panel, Sheet } from '../foundation/panel'
import { Ring } from '../foundation/ring'
import { SIZES, type IspaSize, type IspaStatus } from '../foundation/size'
import { FocusRing, Touch } from '../foundation/touch'
import { textStyle } from '../theme/theme'
import { IButton } from './i-button'
import { IInput } from './i-input'

export type ISelectValue = string | number
export interface ISelectOption<V extends ISelectValue = ISelectValue> {
  value: V
  label: string
  disabled?: boolean
  /** A second line under the label. */
  description?: string
  /** Before the label in the list. */
  icon?: ReactNode
}
export interface ISelectGroup<V extends ISelectValue = ISelectValue> {
  label: string
  options: Array<ISelectOption<V>>
}

export interface ISelectBaseProps<V extends ISelectValue> {
  options?: Array<ISelectOption<V> | ISelectGroup<V>>
  /** A search field above the list. */
  showSearch?: boolean
  /** False leaves the filtering to the app, which answers `onSearch` with new `options`. */
  filterOption?: boolean
  onSearch?: (text: string) => void
  allowClear?: boolean
  placeholder?: string
  /** What a screen reader says, and the title of the list, for a field without a form item around it. */
  label?: string
  size?: IspaSize
  status?: IspaStatus
  disabled?: boolean
  loading?: boolean
  /** Shown when there is no option. */
  emptyText?: string
  /** Shows that many tags of several values and counts the rest. */
  maxTagCount?: number
  /** The list opened or closed. */
  onOpenChange?: (open: boolean) => void
  style?: StyleProp<ViewStyle>
}

export type ISelectProps<V extends ISelectValue = string> = ISelectBaseProps<V> &
  (
    | { multiple?: false; value?: V | null; defaultValue?: V; onChange?: (value: V | undefined, option: ISelectOption<V> | undefined) => void }
    | { multiple: true; value?: V[]; defaultValue?: V[]; onChange?: (value: V[], option: Array<ISelectOption<V>>) => void }
  )

type Row<V extends ISelectValue> = { heading: string } | { option: ISelectOption<V>; grouped: boolean }
const listOf = <V,>(value: V | V[] | null | undefined): V[] => (value === null || value === undefined ? [] : Array.isArray(value) ? value : [value])
const flat = <V extends ISelectValue>(options: Array<ISelectOption<V> | ISelectGroup<V>>) => options.flatMap((item) => ('options' in item ? item.options : [item]))
const NONE: never[] = []

/**
 * Field that opens a list of options in a sheet from the bottom: one value, or several, with search, option groups and long lists.
 *
 * Contract: packages/contracts/components/select.md
 */
export function ISelect<V extends ISelectValue = string>(props: ISelectProps<V>): ReactElement {
  const {
    options = NONE, showSearch = false, filterOption = true, onSearch, allowClear, placeholder = '', label, size = 'base', status, disabled = false,
    loading = false, emptyText, maxTagCount, onOpenChange, style, multiple = false, value, defaultValue,
  } = props
  const { theme, t } = useIspaConfig()
  const field = useField({ label, status })
  const [own, setOwn] = useState(() => listOf<V>(defaultValue))
  const chosen = value === undefined ? own : listOf<V>(value)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const visible = open && !disabled
  const turn = useAnimatedTo(visible ? 1 : 0)

  // Every option there has been, so that a chosen one keeps its label when a search brings other options.
  const known = (before?: Map<V, ISelectOption<V>>) => new Map([...(before ?? []), ...flat(options).map((option) => [option.value, option] as const)])
  const [seen, setSeen] = useState(() => ({ options, map: known() }))
  if (seen.options !== options) setSeen({ options, map: known(seen.map) })
  const entry = (own: V): ISelectOption<V> => seen.map.get(own) ?? { value: own, label: String(own) }

  const words = showSearch && filterOption ? foldText(query) : ''
  const matches = (option: ISelectOption<V>) => !words || foldText(`${option.label} ${option.description ?? ''}`).includes(words)
  const rows: Array<Row<V>> = options.flatMap((item): Array<Row<V>> => {
    if (!('options' in item)) return matches(item) ? [{ option: item, grouped: false }] : []
    const found = item.options.filter(matches)
    return found.length ? [{ heading: item.label }, ...found.map((option) => ({ option, grouped: true }))] : []
  })
  const empty = emptyText ?? t('ispa.select.empty', 'No data')
  const nothing = visible && !loading && rows.length === 0
  useEffect(() => {
    if (nothing) announce(empty)
  }, [nothing, empty])

  function show(next: boolean) {
    if (next) setQuery('')
    setOpen(next)
    onOpenChange?.(next)
  }
  function commit(next: V[]) {
    if (value === undefined) setOwn(next)
    if (props.multiple) props.onChange?.(next, next.map(entry))
    else props.onChange?.(next[0], next[0] === undefined ? undefined : entry(next[0]))
  }
  function pick(option: ISelectOption<V>) {
    if (multiple) return commit(chosen.includes(option.value) ? chosen.filter((item) => item !== option.value) : [...chosen, option.value])
    if (chosen[0] !== option.value) commit([option.value])
    show(false)
  }

  // The list opens at the chosen option. A row that is not measured yet is first reached by an estimate.
  const list = useRef<FlatList<Row<V>>>(null)
  const placed = useRef(false)
  const first = rows.findIndex((row) => 'option' in row && chosen.includes(row.option.value))
  const reveal = () => list.current?.scrollToIndex({ index: first, viewPosition: 0.5, animated: false })

  const shown = chosen.slice(0, maxTagCount ?? chosen.length).map((item) => entry(item).label)
  if (chosen.length > shown.length) shown.push(`+${chosen.length - shown.length}`)
  const look = SIZES[size]
  const content =
    chosen.length === 0 ? (
      placeholder
    ) : !multiple ? (
      entry(chosen[0]!).label
    ) : (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, paddingVertical: 2 }}>
        {shown.map((text, index) => (
          <View key={index} style={{ maxWidth: '100%', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 4, borderWidth: 1, borderColor: theme.colors.border, backgroundColor: theme.colors.surfaceSunken }}>
            <Text numberOfLines={1} style={textStyle(theme, 13, { color: disabled ? 'inkFaint' : 'ink' })}>
              {text}
            </Text>
          </View>
        ))}
      </View>
    )
  const spinner = (side: number) => (
    <View accessible accessibilityLiveRegion="polite" accessibilityLabel={t('ispa.spin.loading', 'Loading')} style={{ alignSelf: 'center' }}>
      <Ring size={side} color={theme.colors.inkMuted} />
    </View>
  )

  const row = ({ item }: { item: Row<V> }) => {
    if ('heading' in item) {
      return (
        <Text accessibilityRole="header" style={[textStyle(theme, 13, { weight: '500', color: 'inkMuted' }), { paddingHorizontal: 12, paddingTop: 12, paddingBottom: 4 }]}>
          {item.heading}
        </Text>
      )
    }
    const { option, grouped } = item
    const selected = chosen.includes(option.value)
    const ink = option.disabled ? theme.colors.inkFaint : theme.colors.ink
    return (
      <Touch
        onPress={() => pick(option)}
        disabled={option.disabled}
        accessibilityRole={multiple ? 'checkbox' : 'radio'}
        accessibilityLabel={option.description ? `${option.label}, ${option.description}` : option.label}
        accessibilityState={{ checked: selected, selected: multiple ? undefined : selected, disabled: option.disabled || undefined }}
      >
        {({ active, focused }) => (
          <View
            style={{
              minHeight: theme.tapTarget,
              flexDirection: 'row',
              alignItems: 'center',
              paddingStart: grouped ? 24 : 12,
              paddingEnd: 12,
              paddingVertical: 8,
              borderRadius: theme.radius,
              backgroundColor: selected ? theme.colors.primarySoft : active ? theme.colors.surfaceSunken : 'transparent',
            }}
          >
            {option.icon ? (
              <View style={{ marginEnd: 10 }}>
                <IconContext.Provider value={{ size: 20, color: ink }}>{option.icon}</IconContext.Provider>
              </View>
            ) : null}
            <View style={{ flex: 1 }}>
              <Text style={textStyle(theme, 16, { weight: selected ? '600' : '400', color: ink })}>{option.label}</Text>
              {option.description ? <Text style={textStyle(theme, 13, { color: option.disabled ? 'inkFaint' : 'inkMuted' })}>{option.description}</Text> : null}
            </View>
            <View style={{ width: 18, marginStart: 8 }}>{selected && <IIcon icon={icons.check} size={18} color={theme.colors.primaryInk} />}</View>
            <FocusRing visible={focused} radius={theme.radius} gap={0} />
          </View>
        )}
      </Touch>
    )
  }

  const title = field.label ?? (placeholder || undefined)
  return (
    <>
      <PickerField
        onPress={() => show(true)}
        value={chosen.length ? chosen.map((item) => entry(item).label).join(', ') : placeholder}
        empty={chosen.length === 0}
        label={label}
        status={status}
        size={size}
        disabled={disabled}
        expanded={visible}
        suffix={
          loading ? (
            <Ring size={look.icon} color={theme.colors.inkMuted} />
          ) : (
            <Animated.View style={{ transform: [{ rotate: turn.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
              <IIcon icon={icons.chevronDown} />
            </Animated.View>
          )
        }
        clearLabel={t('ispa.select.clear', 'Clear')}
        onClear={allowClear && chosen.length ? () => commit([]) : undefined}
        style={style}
      >
        {content}
      </PickerField>
      <Panel open={visible} onClose={() => show(false)} onClosed={() => (placed.current = false)} label={title}>
        {/* What is in the list is not the control of the form item around the field. */}
        <FieldContext.Provider value={null}>
          <Sheet
            title={title}
            onClose={() => show(false)}
            scrolls={false}
            padding={0}
            header={
              showSearch ? (
                <IInput
                  label={t('ispa.input.search', 'Search')}
                  placeholder={t('ispa.input.search', 'Search')}
                  prefix={<IIcon icon={icons.search} />}
                  allowClear
                  autoCorrect={false}
                  returnKeyType="search"
                  value={query}
                  onChange={(text) => {
                    setQuery(text)
                    onSearch?.(text)
                  }}
                />
              ) : undefined
            }
            footer={
              multiple ? (
                <IButton block variant="primary" onPress={() => show(false)}>
                  {t('ispa.native.done', 'Done')}
                </IButton>
              ) : undefined
            }
          >
            {loading && rows.length > 0 && <View style={{ paddingBottom: 8 }}>{spinner(20)}</View>}
            <FlatList
              ref={list}
              data={rows}
              renderItem={row}
              keyExtractor={(item) => ('heading' in item ? `heading ${item.heading}` : `${typeof item.option.value} ${item.option.value}`)}
              keyboardShouldPersistTaps="handled"
              style={{ flexGrow: 0, flexShrink: 1 }}
              contentContainerStyle={{ paddingHorizontal: 8 }}
              onLayout={() => {
                if (placed.current) return
                placed.current = true
                if (first > 0) reveal()
              }}
              onScrollToIndexFailed={({ index, averageItemLength }) => {
                list.current?.scrollToOffset({ offset: index * averageItemLength, animated: false })
                setTimeout(reveal, 50)
              }}
              ListEmptyComponent={
                <View style={{ paddingHorizontal: 12, paddingVertical: 24 }}>
                  {loading ? (
                    spinner(24)
                  ) : (
                    <Text accessibilityLiveRegion="polite" style={[textStyle(theme, 15, { color: 'inkMuted' }), { textAlign: 'center' }]}>
                      {empty}
                    </Text>
                  )}
                </View>
              }
            />
          </Sheet>
        </FieldContext.Provider>
      </Panel>
    </>
  )
}
