'use client'

/*
 * What it does: Stack of panels whose headers open and close their content.
 * Needs: @ispa-tech/element-css/collapse.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/collapse
 */
import { bemClasses, collapseRecipe, panelIndexOf, recipeValue, REVEAL_EVENT } from '@ispa-tech/element-core'
import { useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'

export interface ICollapseItem {
  key: string
  header: ReactNode
  /** At the end of the header, outside its button. */
  extra?: ReactNode
  content?: ReactNode
  /** Build the content before the panel is first opened (hidden), so fields inside are there. */
  forceRender?: boolean
}

export interface ICollapseProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'children'> {
  items: ICollapseItem[]
  /** Keys of the open panels. Left out, the collapse keeps them itself. */
  value?: string[]
  defaultValue?: string[]
  onChange?: (keys: string[]) => void
  /** One panel open at most. */
  accordion?: boolean
  /** True when left out. */
  bordered?: boolean
  ghost?: boolean
  /** `xs`, `base` or `lg`. */
  size?: string
}

export function ICollapse({ items, value, defaultValue, onChange, accordion, bordered = true, ghost, size, className, ...rest }: ICollapseProps) {
  const uid = useId()
  const [inner, setInner] = useState(defaultValue ?? [])
  const keys = value ?? inner
  const opened = accordion ? keys.slice(0, 1) : keys
  // Panels that were opened once stay in the page, hidden, so a form inside keeps its state.
  const visited = useRef(new Set<string>())

  const toggle = (key: string) => {
    const next = accordion ? (opened[0] === key ? [] : [key]) : opened.includes(key) ? opened.filter((k) => k !== key) : [...opened, key]
    if (value === undefined) setInner(next)
    onChange?.(next)
  }

  // A field inside a closed panel raises `ispa:reveal` (an error summary does); the panel that holds it opens.
  const root = useRef<HTMLDivElement>(null)
  const reveal = useRef<(target: EventTarget | null) => void>(() => {})
  useEffect(() => {
    reveal.current = (target) => {
      const key = items[panelIndexOf(root.current!, target, '[data-part="panel"]')]?.key
      if (key !== undefined && !opened.includes(key)) toggle(key)
    }
  })
  useEffect(() => {
    const el = root.current!
    const onReveal = (event: Event) => reveal.current(event.target)
    el.addEventListener(REVEAL_EVENT, onReveal)
    return () => el.removeEventListener(REVEAL_EVENT, onReveal)
  }, [])

  const picked = recipeValue(collapseRecipe, 'size', size)
  const look = ghost ? 'ghost' : bordered ? 'framed' : 'borderless'
  const classesOf = (open: boolean) => bemClasses(collapseRecipe, { look, size: picked, padding: `${look}-${picked}`, open })

  return (
    <div {...rest} ref={root} className={cx('i-collapse', classesOf(false).root, className)} data-part="root">
      {items.map(({ key, header, extra, content, forceRender }, index) => {
        const id = `${uid}-${index}`
        const open = opened.includes(key)
        if (open) visited.current.add(key)
        const { parts } = classesOf(open)
        return (
          <div key={key} className={parts.panel} data-part="panel">
            <div className={parts.header} data-part="header" onClick={() => toggle(key)}>
              <button type="button" id={`${id}-header`} className={parts.button} aria-expanded={open} aria-controls={`${id}-content`}>
                <svg className={parts.arrow} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" data-part="arrow">
                  <path d="M8 4l6 6-6 6" />
                </svg>
                <span className={parts['header-text']} data-part="header-text">
                  {header}
                </span>
              </button>
              {extra && (
                <div className={parts.extra} data-part="extra">
                  {extra}
                </div>
              )}
            </div>
            <div id={`${id}-content`} role="region" aria-labelledby={`${id}-header`} hidden={!open} className={parts['content-wrap']} data-part="content-wrap">
              {(visited.current.has(key) || forceRender) && (
                <div className={parts.content} data-part="content">
                  {content}
                </div>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
