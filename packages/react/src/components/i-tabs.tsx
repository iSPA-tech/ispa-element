'use client'

/*
 * What it does: Tabs that show one panel at a time; a panel that was shown keeps its state while hidden.
 * Needs: @ispa-tech/element-css/tabs.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/tabs
 */
import { bemClasses, moveIndicator, rovingKeys, tabsRecipe, watchExpressiveMotion, type IndicatorBox } from '@ispa-tech/element-core'
import { useEffect, useId, useRef, useState, type HTMLAttributes, type KeyboardEvent, type ReactNode } from 'react'
import { cx } from '../cx'
import { useBrowserLayoutEffect } from '../field'

export interface ITabItem {
  key: string
  label: ReactNode
  children?: ReactNode
  disabled?: boolean
}

/** `aria-label` and `aria-labelledby` name the tab bar; every other attribute goes to the root. */
export interface ITabsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange'> {
  items: ITabItem[]
  activeKey?: string
  defaultActiveKey?: string
  onChange?: (key: string) => void
  type?: 'line' | 'card'
  /** `xs`, `base` or `lg`, for line tabs. */
  size?: string
}

export function ITabs({
  items, activeKey, defaultActiveKey, onChange, type = 'line', size, className, 'aria-label': label, 'aria-labelledby': labelledBy, ...rest
}: ITabsProps) {
  const id = useId()
  const [own, setOwn] = useState(defaultActiveKey)
  const first = items.findIndex((item) => !item.disabled)
  const wanted = items.findIndex((item) => item.key === (activeKey ?? own))
  // A key that matches no tab shows the first enabled one.
  const active = wanted >= 0 ? wanted : first
  // The tab that holds the focus after an arrow key; null when the focus is outside the bar.
  const [focused, setFocused] = useState<number | null>(null)
  const stop = focused ?? (items[active]?.disabled ? first : active)

  const visited = useRef(new Set<string>())
  if (items[active]) visited.current.add(items[active].key)

  const list = useRef<HTMLDivElement>(null)
  const mark = useRef<HTMLSpanElement>(null)
  const last = useRef<IndicatorBox | null>(null)
  const tabAt = (index: number) => list.current?.querySelectorAll<HTMLElement>('[role="tab"]')[index]

  // The expressive layer: one line that slides to the chosen tab, instead of a line of each tab.
  const [expressive, setExpressive] = useState(false)
  useEffect(() => watchExpressiveMotion(() => list.current, setExpressive), [])
  const sliding = expressive && type !== 'card'
  useBrowserLayoutEffect(() => {
    const tab = tabAt(active)
    const line = mark.current
    if (!sliding || !tab || !line) return void (last.current = null)
    const next = { offset: tab.offsetLeft, size: tab.offsetWidth }
    moveIndicator(line, last.current, next, { offset: '--x', size: '--w', scale: '--sx' })
    if (!last.current) requestAnimationFrame(() => line.setAttribute('data-ready', ''))
    last.current = next
  })

  const { root, parts } = bemClasses(tabsRecipe, { type, size: type === 'card' ? false : size, sliding })

  function choose(item: ITabItem) {
    setFocused(null)
    if (item.disabled || item.key === items[active]?.key) return
    setOwn(item.key)
    onChange?.(item.key)
  }
  function keyDown(event: KeyboardEvent, index: number) {
    const count = items.length
    let next = rovingKeys(event.nativeEvent, index, count)
    if (next === null) return
    event.preventDefault()
    // Disabled tabs are skipped in the direction of travel; Home looks forward and End looks back.
    const step = ['ArrowRight', 'ArrowDown', 'Home'].includes(event.key) ? 1 : -1
    for (let tries = 0; tries < count && items[next]?.disabled; tries++) next = (next + step + count) % count
    if (items[next]?.disabled) return
    setFocused(next)
    tabAt(next)?.focus()
  }

  return (
    <div {...rest} className={cx(root, className)}>
      <div
        ref={list}
        role="tablist"
        aria-label={label}
        aria-labelledby={labelledBy}
        className={parts.list}
        data-part="tablist"
        onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setFocused(null)}
      >
        {items.map((item, index) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            id={`${id}-tab-${index}`}
            className={parts.tab}
            aria-selected={index === active}
            aria-controls={`${id}-panel-${index}`}
            aria-disabled={item.disabled || undefined}
            tabIndex={index === stop && !item.disabled ? 0 : -1}
            data-part="tab"
            onClick={() => choose(item)}
            onKeyDown={(event) => keyDown(event, index)}
          >
            {item.label}
          </button>
        ))}
        {sliding && <span ref={mark} className={parts.indicator} aria-hidden="true" data-part="indicator" />}
      </div>
      {items.map((item, index) => (
        <div
          key={item.key}
          role="tabpanel"
          id={`${id}-panel-${index}`}
          className={parts.panel}
          aria-labelledby={`${id}-tab-${index}`}
          tabIndex={index === active ? 0 : -1}
          hidden={index !== active}
          data-part="panel"
        >
          {visited.current.has(item.key) && item.children}
        </div>
      ))}
    </div>
  )
}
