'use client'

/*
 * What it does: Field that opens a list of options of our own: one value or several, with search and a clear button.
 * Needs: @ispa-tech/element-css/select.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/select
 */
import { anchorTo, bemClasses, CLOSE_ICON, createListbox, foldText, selectRecipe } from '@ispa-tech/element-core'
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
    options = [], multiple = false, value, defaultValue, onChange, showSearch = false, allowClear, size, status, loading, emptyText, name, placeholder,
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
  useFormReset(input, () => setOwn(listOf<V>(defaultValue)))

  const all: Array<Row<V>> = options.flatMap((item) => ('options' in item ? item.options.map((option) => ({ ...option, group: item })) : [item]))
  const filter = (text: string) => {
    const words = foldText(text.trim())
    return words ? all.filter((option) => foldText(option.label).includes(words)) : all
  }
  const entry = (own: V): Row<V> => all.find((option) => option.value === own) ?? { value: own, label: String(own) }
  const selected = chosen.map(entry)

  // The rows the keys move through. A handler that changes them writes them here before it moves.
  const rows = useRef(all)
  rows.current = filter(query)
  const choose = useRef<(option: Row<V>) => void>(() => {})
  const [keys] = useState(() =>
    createListbox({
      count: () => rows.current.length,
      isDisabled: (index) => rows.current[index]?.disabled === true,
      label: (index) => rows.current[index]?.label ?? '',
      onSelect: (index) => choose.current(rows.current[index]!),
    }),
  )
  useEffect(() => keys.subscribe(setActive), [keys])

  const rowId = (index: number) => `${id}-option-${index}`
  const firstEnabled = () => rows.current.findIndex((option) => !option.disabled)

  function show() {
    if (open || disabled) return
    keys.reset()
    const at = rows.current.findIndex((option) => chosen.includes(option.value) && !option.disabled)
    keys.setActive(at >= 0 ? at : firstEnabled())
    setOpen(true)
  }
  function close() {
    setOpen(false)
    setQuery('')
    keys.reset()
  }
  function commit(next: V[]) {
    if (value === undefined) setOwn(next)
    if (props.multiple) props.onChange?.(next, next.map(entry))
    else props.onChange?.(next[0], next[0] === undefined ? undefined : entry(next[0]))
  }
  const remove = (own: V) => commit(chosen.filter((item) => item !== own))
  choose.current = (option) => {
    if (option.disabled) return
    if (multiple) {
      commit(chosen.includes(option.value) ? chosen.filter((item) => item !== option.value) : [...chosen, option.value])
      setQuery('')
      rows.current = all
      keys.reset()
      keys.setActive(all.findIndex((item) => item.value === option.value))
      return
    }
    if (chosen[0] !== option.value) commit([option.value])
    close()
  }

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
    if (event.nativeEvent.isComposing || disabled) return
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
              if (!showSearch) return
              setQuery(event.target.value)
              rows.current = filter(event.target.value)
              setOpen(true)
              keys.reset()
              keys.setActive(firstEnabled())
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
        aria-label={labelledBy ? undefined : (rest['aria-label'] ?? (placeholder || t('ispa.select.options', 'Options')))}
        // The list never takes the focus from the field.
        onMouseDown={(event) => event.preventDefault()}
      >
        {open &&
          rows.current.map((option, index) => {
            const isChosen = chosen.includes(option.value)
            const look = bemClasses(selectRecipe, {
              size: false, tone: false, active: index === active, chosen: isChosen, off: option.disabled, child: Boolean(option.group),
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
                  aria-disabled={option.disabled || undefined}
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
