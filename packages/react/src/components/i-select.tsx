'use client'

/*
 * What it does: Field that opens a list of options of our own: one value or several, with search and a clear button.
 * Needs: @ispa-tech/element-css/select.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/select
 */
import { anchorTo, bemClasses, CLOSE_ICON, createListbox, foldText, isOldAnswer, sameValues, selectRecipe, isImeKey, createComposition, labelText } from '@ispa-tech/element-core'
import {
  forwardRef, useContext, useEffect, useId, useRef, useState, type CSSProperties, type InputHTMLAttributes, type KeyboardEvent, type MouseEvent, type ReactElement, type Ref, type RefAttributes,
} from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { FieldContext, useBrowserLayoutEffect, useField, useForwarded, useFormReset } from '../field'
import { setsWidth } from '../pickers/picker-shell'

export type ISelectValue = string | number
export interface ISelectOption<V extends ISelectValue = ISelectValue> {
  value: V
  label: string
  disabled?: boolean
}
export interface ISelectGroup<V extends ISelectValue = ISelectValue> {
  label: string
  options: Array<ISelectOption<V>>
}

/** `className` and `style` go to the root; `ref` and every other attribute go to the input, which is the combobox. */
export interface ISelectBaseProps<V extends ISelectValue>
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'defaultValue' | 'onChange' | 'size' | 'multiple' | 'type' | 'className' | 'style'> {
  options?: Array<ISelectOption<V> | ISelectGroup<V>>
  /** Type in the field to filter the options. */
  showSearch?: boolean
  /** `true` keeps the options whose label holds the typed text; a function decides for each; `false` leaves it to `onSearch`, for a search on a server. */
  filterOption?: boolean | ((input: string, option: ISelectOption<V>) => boolean)
  /** The person typed or erased text in the field. Choosing an option or closing the list empties the text without it. */
  onSearch?: (text: string) => void
  /**
   * With `filterOption={false}`: the text that `options` answer. Set it together with them. While another text is typed, the options are shown as
   * disabled, so that nobody takes a result of the older search for one of the new.
   */
  optionsFor?: string | null
  allowClear?: boolean
  /** `xs`, `sm`, `base`, `md` or `lg`. */
  size?: string
  /** `error` or `warning`. */
  status?: string
  loading?: boolean
  /** Shown when there is no option. */
  emptyText?: string
  /** A form reads the value from hidden inputs of this name. */
  name?: string
  className?: string
  style?: CSSProperties
}

export type ISelectProps<V extends ISelectValue = string> = ISelectBaseProps<V> &
  (
    | { multiple?: false; value?: V | null; defaultValue?: V; onChange?: (value: V | undefined, option: ISelectOption<V> | undefined) => void }
    | { multiple: true; value?: V[]; defaultValue?: V[]; onChange?: (value: V[], option: Array<ISelectOption<V>>) => void }
  )

type Row<V extends ISelectValue> = ISelectOption<V> & { group?: ISelectGroup<V> }
const listOf = <V,>(value: V | V[] | null | undefined): V[] => (value === null || value === undefined ? [] : Array.isArray(value) ? value : [value])

function Select<V extends ISelectValue>(props: ISelectProps<V>, ref: Ref<HTMLInputElement>) {
  const {
    options = [], multiple = false, value, defaultValue, onChange, showSearch = false, filterOption = true, onSearch, optionsFor, allowClear, size, status, loading, emptyText, name, placeholder,
    disabled = false, className, style, onKeyDown, onBlur, ...rest
  } = props
  const { t } = useIspaConfig()
  const field = useField({ ...rest, status })
  const inItem = useContext(FieldContext) !== null
  const id = useId()
  const [input, setInput] = useForwarded(ref)
  const box = useRef<HTMLSpanElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const [own, setOwn] = useState(() => listOf<V>(defaultValue))
  // A page that clears its value stores undefined. What was chosen here before the page had a value must not come back then.
  const given = value !== undefined
  const [wasGiven, setWasGiven] = useState(given)
  if (wasGiven !== given) {
    setWasGiven(given)
    if (!given) setOwn(listOf<V>(defaultValue))
  }
  const chosen = value === undefined ? own : listOf<V>(value)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(-1)
  // While an input method composes, the text is shown and nothing found for the text before can be chosen, but the page is asked only at a pause: the
  // text is not finished. `untold` is how it was before.
  const [composition] = useState(createComposition)
  const untold = useRef<{ text: string; asked: { text: string; options: unknown; values: V[] | null } } | null>(null)
  useFormReset(input, () => setOwn(listOf<V>(defaultValue)))

  const all: Array<Row<V>> = options.flatMap((item) => ('options' in item ? item.options.map((option) => ({ ...option, group: item })) : [item]))
  const filter = (text: string) => {
    if (filterOption === false || !text.trim()) return all
    if (typeof filterOption === 'function') return all.filter(({ group: _group, ...option }) => filterOption(text.trim(), option as ISelectOption<V>))
    const words = foldText(text.trim())
    return words ? all.filter((option) => foldText(option.label).includes(words)) : all
  }
  // The options of the chosen values as they were last listed: a search on a server brings a list without them, and the field keeps their labels.
  const known = useRef(new Map<V, Row<V>>())
  const entry = (own: V): Row<V> => all.find((option) => option.value === own) ?? known.current.get(own) ?? { value: own, label: String(own) }
  const selected = chosen.map(entry)
  known.current = new Map(filterOption === false ? selected.map((option) => [option.value, option]) : [])

  // The last text that `onSearch` told, and what was listed at that moment.
  const [asked, setAsked] = useState<{ text: string; options: unknown; values: V[] | null }>({ text: '', options: null, values: null })
  // Once other options have come, the noted ones say nothing more: the page can list them again, as it does after a choice.
  if (asked.values && !sameValues(asked.values, all.map((option) => option.value))) setAsked({ text: asked.text, options: null, values: null })
  const oldAnswer =
    filterOption === false && isOldAnswer({ optionsFor, typed: query, asked: asked.text, loading, before: asked.values, now: all.map((option) => option.value) })
  /** Not to be chosen: a disabled option, or one of an older search. */
  const isOff = (option: Row<V> | undefined) => !option || option.disabled === true || oldAnswer

  // The rows the keys move through. A handler that changes them writes them here before it moves.
  const rows = useRef(all)
  rows.current = filter(query)
  const choose = useRef<(option: Row<V>) => void>(() => {})
  const off = useRef(isOff)
  off.current = isOff
  const [keys] = useState(() =>
    createListbox({
      count: () => rows.current.length,
      isDisabled: (index) => off.current(rows.current[index]),
      label: (index) => rows.current[index]?.label ?? '',
      onSelect: (index) => choose.current(rows.current[index]!),
    }),
  )
  useEffect(() => keys.subscribe(setActive), [keys])

  const rowId = (index: number) => `${id}-option-${index}`
  const firstEnabled = () => rows.current.findIndex((option) => !isOff(option))

  function show() {
    if (open || disabled) return
    keys.reset()
    const at = rows.current.findIndex((option) => chosen.includes(option.value) && !isOff(option))
    keys.setActive(at >= 0 ? at : firstEnabled())
    setOpen(true)
  }
  function close() {
    setOpen(false)
    setQuery('')
    untold.current = null
    composition.forget()
    keys.reset()
  }
  function type(text: string, holds: boolean) {
    const before = untold.current
    const dropped = !holds && before?.text === text
    untold.current = holds ? (before ?? { text: query, asked }) : null
    if (untold.current && untold.current.text !== text) composition.paused(() => tell.current(text))
    else composition.forget()
    // For a server a space is no other text. The end of a composition compares with the text before it: what came in between was for that one.
    const told = !holds && before ? before : { text: query, asked }
    const sameText = filterOption === false && text.trim() === told.text.trim()
    setQuery(text)
    rows.current = filter(text)
    setOpen(true)
    if (!sameText) keys.reset()
    // What a server found for the text before is no match of this one: the effect below goes to the first option of the answer.
    // A composition that was dropped goes back to the text before it, which can still wait for its answer.
    const waits = dropped && (optionsFor === undefined || optionsFor === null) && before.asked.options === options
    if (filterOption !== false || dropped) keys.setActive(filterOption === false && waits ? -1 : firstEnabled())
    if (dropped) return setAsked(before.asked)
    setAsked(sameText ? { ...told.asked, text } : { text, options, values: all.map((option) => option.value) })
    if (!holds) onSearch?.(text)
  }
  // The page can have rendered again before the pause.
  const tell = useRef<(text: string) => void>(() => {})
  tell.current = (text) => type(text, false)
  useEffect(() => composition.forget, [composition])
  function commit(next: V[]) {
    if (value === undefined) setOwn(next)
    if (props.multiple) props.onChange?.(next, next.map(entry))
    else props.onChange?.(next[0], next[0] === undefined ? undefined : entry(next[0]))
  }
  const remove = (own: V) => commit(chosen.filter((item) => item !== own))
  choose.current = (option) => {
    if (isOff(option)) return
    known.current.set(option.value, option)
    if (multiple) {
      commit(chosen.includes(option.value) ? chosen.filter((item) => item !== option.value) : [...chosen, option.value])
      setQuery('')
      untold.current = null
      composition.forget()
      rows.current = all
      keys.reset()
      keys.setActive(all.findIndex((item) => item.value === option.value))
      return
    }
    if (chosen[0] !== option.value) commit([option.value])
    close()
  }

  // Options from a server come and go under the active one: it stays while it is listed, else the first one is active. As long as nothing came after
  // the typed text, none is: Enter must not take what was listed before it. With `optionsFor` the text alone decides: the answer can be the same array.
  const listed = useRef<{ query: string; options: unknown; row: Row<V>[]; old: boolean } | null>(null)
  useBrowserLayoutEffect(() => {
    if (filterOption !== false) return
    const before = listed.current
    listed.current = { query, options, row: rows.current, old: oldAnswer }
    if (!open || !before) return
    const sameText = before.query.trim() === query.trim()
    const told = optionsFor !== undefined && optionsFor !== null
    // Typed, and not emptied by a choice.
    const typed = told && !sameText && asked.text === query
    if (before.options === options && before.old === oldAnswer && !typed) return
    const waiting = oldAnswer || (!told && query !== '' && asked.options === options)
    const last = sameText ? before.row[keys.active]?.value : undefined
    const at = waiting ? -1 : rows.current.findIndex((option) => option.value === last && !isOff(option))
    keys.setActive(at >= 0 || waiting ? at : firstEnabled())
  })

  // In the top layer, so that no box around the field cuts the list and a dialog does not hide it.
  useBrowserLayoutEffect(() => {
    const panel = list.current
    if (!open || !panel || !box.current) return
    panel.style.minWidth = `${box.current.offsetWidth}px`
    panel.showPopover?.()
    const stop = anchorTo(box.current, panel, { placement: 'bottom-start', offset: 4 })
    return () => {
      stop()
      panel.hidePopover?.()
      delete panel.dataset.placement
    }
  }, [open])
  useBrowserLayoutEffect(() => {
    if (open && active >= 0) document.getElementById(rowId(active))?.scrollIntoView?.({ block: 'nearest' })
  }, [open, active])

  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    onKeyDown?.(event)
    if (isImeKey(event.nativeEvent) || disabled) return
    const { key } = event
    const typing = key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey
    if (key === 'Escape' && open) {
      // Used up here, so a dialog around the field stays open.
      event.preventDefault()
      event.stopPropagation()
      close()
    } else if (key === 'Tab') close()
    else if (key === 'Backspace' && query === '') {
      const last = chosen.at(-1)
      if (last !== undefined && (multiple || allowClear)) remove(last)
    } else if (!open) {
      if (key === 'ArrowDown' || key === 'ArrowUp' || key === 'Enter' || (key === ' ' && !showSearch)) {
        event.preventDefault()
        show()
      } else if (typing && !showSearch) {
        show()
        keys.typeahead(key)
      }
    } else if (key === ' ' && !showSearch) {
      event.preventDefault()
      const option = rows.current[keys.active]
      if (option) choose.current(option)
    } else if (typing) {
      if (!showSearch) keys.typeahead(key)
    } else if (key === 'Enter' && keys.active < 0) event.preventDefault()
    else keys.onKeydown(event.nativeEvent)
  }
  function fieldDown(event: MouseEvent) {
    if (event.button > 0 || disabled) return
    if ((event.target as Element).closest('button')) return event.preventDefault()
    if (event.target !== input.current) event.preventDefault()
    input.current?.focus()
    if (open && !showSearch) close()
    else show()
  }

  const { root, parts } = bemClasses(selectRecipe, {
    size,
    tone: disabled ? 'default' : field.status,
    full: inItem && !setsWidth(className),
    many: multiple,
    faint: !chosen.length || (showSearch && open),
    fixed: !showSearch,
  })
  const spoken = `${id}-value`
  const labelledBy = rest['aria-labelledby']
  const closeIcon = (className: string | undefined) => (
    <svg className={className} viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d={CLOSE_ICON} />
    </svg>
  )

  return (
    <span
      className={cx(root, className)}
      style={style}
      data-open={open ? '' : undefined}
      data-clearable={allowClear && chosen.length && !disabled ? '' : undefined}
      data-size={size ?? 'base'}
    >
      <span ref={box} className={parts.field} aria-disabled={disabled || undefined} data-part="field" onMouseDown={fieldDown}>
        {multiple &&
          selected.map((option) => (
            <span key={option.value} className={parts.tag} data-part="tag">
              <span className={parts.text}>{option.label}</span>
              {!disabled && (
                <button
                  type="button"
                  tabIndex={-1}
                  className={parts['tag-remove']}
                  aria-label={`${t('ispa.select.remove', 'Remove')} ${option.label}`}
                  data-part="tag-remove"
                  onClick={() => remove(option.value)}
                >
                  {closeIcon(parts['tag-icon'])}
                </button>
              )}
            </span>
          ))}
        <span className={parts.control}>
          {/* Left out rather than hidden: its own `display` would win over the attribute. */}
          {query === '' && !(multiple && chosen.length) && (
            <span className={parts.value} aria-hidden="true" data-part="value">
              <span className={parts.text}>{!multiple && selected[0] ? selected[0].label : placeholder}</span>
            </span>
          )}
          <input
            autoComplete="off"
            {...rest}
            {...field.aria}
            ref={setInput}
            type="text"
            role="combobox"
            className={parts.input}
            value={query}
            readOnly={!showSearch}
            disabled={disabled}
            aria-haspopup="listbox"
            aria-expanded={open}
            aria-controls={`${id}-list`}
            aria-activedescendant={open && active >= 0 ? rowId(active) : undefined}
            aria-autocomplete={showSearch ? 'list' : undefined}
            aria-busy={loading || undefined}
            // The input is empty beside the chosen text, so its description says what is chosen.
            aria-describedby={cx(field.aria['aria-describedby'], spoken)}
            onChange={(event) => {
              if (showSearch) type(event.target.value, composition.holds(event.nativeEvent))
            }}
            onCompositionStart={(event) => {
              composition.start()
              rest.onCompositionStart?.(event)
            }}
            onCompositionEnd={(event) => {
              composition.end()
              // A choice has emptied the field by then.
              if (untold.current) type(event.currentTarget.value, false)
              rest.onCompositionEnd?.(event)
            }}
            onKeyDown={keyDown}
            onBlur={(event) => {
              close()
              onBlur?.(event)
            }}
          />
          <span id={spoken} hidden>
            {selected.map((option) => option.label).join(', ')}
          </span>
        </span>
        <span className={parts.suffix} data-part="suffix">
          {allowClear && chosen.length > 0 && !disabled && (
            <button
              type="button"
              tabIndex={-1}
              className={parts.clear}
              aria-label={t('ispa.select.clear', 'Clear')}
              data-part="clear"
              onClick={() => {
                commit([])
                close()
                input.current?.focus()
              }}
            >
              {closeIcon(parts['clear-icon'])}
            </button>
          )}
          {loading ? (
            <span className={parts.spinner} aria-hidden="true" data-part="loading" />
          ) : (
            <svg className={parts.arrow} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-part="arrow">
              <path d="M5 8l5 5 5-5" />
            </svg>
          )}
        </span>
      </span>
      <div
        ref={list}
        id={`${id}-list`}
        className={parts.list}
        role="listbox"
        popover="manual"
        aria-multiselectable={multiple || undefined}
        aria-labelledby={labelledBy}
        aria-label={labelledBy ? undefined : (rest['aria-label'] ?? labelText(input.current) ?? (placeholder || t('ispa.select.options', 'Options')))}
        // The list never takes the focus from the field.
        onMouseDown={(event) => event.preventDefault()}
      >
        {open &&
          rows.current.map((option, index) => {
            const isChosen = chosen.includes(option.value)
            const look = bemClasses(selectRecipe, {
              size: false, tone: false, active: index === active, chosen: isChosen, off: isOff(option), child: Boolean(option.group),
            }).parts
            return (
              <div key={option.value} role="presentation">
                {option.group && option.group !== rows.current[index - 1]?.group && (
                  <div className={parts.group} role="presentation" data-part="group">
                    {option.group.label}
                  </div>
                )}
                <div
                  id={rowId(index)}
                  className={look.option}
                  role="option"
                  aria-selected={isChosen}
                  aria-disabled={isOff(option) || undefined}
                  onMouseMove={() => keys.setActive(index)}
                  onClick={() => choose.current(option)}
                >
                  <span className={parts.label}>{option.label}</span>
                  {multiple && isChosen && (
                    <svg className={parts.check} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                      <path d="M3.5 8.5l3 3 6-6.5" />
                    </svg>
                  )}
                </div>
              </div>
            )
          })}
        {open && !rows.current.length && (
          <div className={parts.empty} data-part="empty">
            {emptyText ?? t('ispa.select.empty', 'No data')}
          </div>
        )}
      </div>
      {name &&
        // As a native select: one empty value when nothing is chosen, and none for several values.
        (multiple ? chosen : [chosen[0] ?? '']).map((item) => <input key={item} type="hidden" name={name} value={item} disabled={disabled} form={rest.form} />)}
    </span>
  )
}

export const ISelect = forwardRef(Select) as <V extends ISelectValue = string>(props: ISelectProps<V> & RefAttributes<HTMLInputElement>) => ReactElement
