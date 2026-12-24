'use client'

/*
 * What it does: Page numbers with previous and next, a page size list and a total, as buttons or as real links.
 * Needs: from @ispa-tech/element-css: pagination.css, select.css for the page sizes, input.css for `simple`, and once per page tokens.css.
 * Docs: https://element.ispa.io/components/pagination
 */
import { bemClasses, inputRecipe, paginationRecipe } from '@ispa-tech/element-core'
import { useState, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'
import { FieldContext } from '../field'
import { ISelect } from './i-select'

export interface IPaginationProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'> {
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
  /** Previous, a page field and next, nothing else. */
  simple?: boolean
  /** One page less on each side of the current page, and jumps of three pages. */
  showLessItems?: boolean
  /** `base` or `xs`. */
  size?: 'base' | 'xs'
  disabled?: boolean
  /** Pages are then links to these addresses. */
  getHref?: (page: number) => string
}

/** The page numbers and the jumps: the first and the last page, and those around the current one. */
function pageSlots(current: number, pages: number, less: boolean): Array<number | 'prev' | 'next'> {
  const buffer = less ? 1 : 2
  const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i)
  if (pages <= 3 + buffer * 2) return range(1, pages)
  let left = Math.max(1, current - buffer)
  let right = Math.min(current + buffer, pages)
  if (current - 1 <= buffer) right = 1 + buffer * 2
  if (pages - current <= buffer) left = pages - buffer * 2
  const out: Array<number | 'prev' | 'next'> = range(left, right)
  if (current - 1 >= buffer * 2 && current !== 3) out.unshift('prev')
  if (pages - current >= buffer * 2 && current !== pages - 2) out.push('next')
  if (left !== 1) out.unshift(1)
  if (right !== pages) out.push(pages)
  return out
}

export function IPagination({
  current, defaultCurrent = 1, pageSize, defaultPageSize = 10, total = 0, onChange, showTotal, showSizeChanger, pageSizeOptions = [10, 20, 50, 100],
  simple, showLessItems = false, size = 'base', disabled = false, getHref, className, ...rest
}: IPaginationProps) {
  const { t } = useIspaConfig()
  const text = (key: string, fallback: string) => t(`ispa.pagination.${key}`, fallback)
  const [ownPage, setOwnPage] = useState(defaultCurrent)
  const [ownSize, setOwnSize] = useState(defaultPageSize)
  const per = pageSize ?? ownSize
  const count = (of: number) => (of > 0 ? Math.floor((total - 1) / of) + 1 : 0)
  const pages = count(per)
  // A page past the end (records were removed) shows the last page.
  const page = Math.min(Math.max(1, current ?? ownPage), Math.max(1, pages))
  const jump = showLessItems ? 3 : 5
  const { root, parts } = bemClasses(paginationRecipe, { size })

  // The page field of `simple`.
  const [draft, setDraft] = useState({ page, text: String(page) })
  if (draft.page !== page) setDraft({ page, text: String(page) })

  const clamp = (next: number) => Math.min(Math.max(1, Math.trunc(next)), Math.max(1, pages))
  function go(next: number) {
    if (disabled || !Number.isFinite(next) || clamp(next) === page) return
    setOwnPage(clamp(next))
    onChange?.(clamp(next), per)
  }
  function commit() {
    if (draft.text.trim() !== '') go(Number(draft.text))
    // The field shows the page on screen, also when the typed one did not exist.
    setDraft({ page, text: String(page) })
  }
  function resize(next: number) {
    // The page stays when it still exists; with fewer pages it moves to the last one.
    const kept = count(next) > 0 ? Math.min(page, count(next)) : page
    setOwnSize(next)
    setOwnPage(kept)
    onChange?.(kept, next)
  }

  function item(to: number, content: ReactNode, attrs: { part: string; label?: string; current?: boolean; off?: boolean }) {
    const shared = {
      className: parts.item,
      'aria-label': attrs.label,
      'aria-current': attrs.current ? ('page' as const) : undefined,
      title: attrs.label ?? String(to),
      'data-part': attrs.part,
    }
    const off = disabled || attrs.off
    if (!getHref)
      return (
        <button type="button" {...shared} disabled={off} onClick={() => go(to)}>
          {content}
        </button>
      )
    if (off)
      return (
        <a {...shared} role="link" aria-disabled="true">
          {content}
        </a>
      )
    return (
      <a
        {...shared}
        href={getHref(clamp(to))}
        onClick={(event: MouseEvent) => {
          // A click that opens another tab leaves this page as it is.
          if (!event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) go(to)
        }}
      >
        {content}
      </a>
    )
  }
  const chevron = (d: string) => (
    <svg className={parts.icon} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
  const entry = (key: string | number, content: ReactNode, part?: string) => (
    <li key={key} className={parts.entry} data-part={part}>
      {content}
    </li>
  )
  const field = bemClasses(inputRecipe, { size })
  const sizes = pageSizeOptions.includes(per) ? pageSizeOptions : [...pageSizeOptions, per].sort((a, b) => a - b)

  return (
    <nav aria-label={text('label', 'Pagination')} {...rest} className={cx(root, className)}>
      <ul className={parts.list}>
        {showTotal && (
          <li className={parts.total} data-part="total">
            {showTotal(total, [total === 0 ? 0 : (page - 1) * per + 1, Math.min(page * per, total)])}
          </li>
        )}
        {entry('previous', item(page - 1, chevron('M12.5 4 6.5 10l6 6'), { part: 'prev', label: text('prev', 'Previous Page'), off: page <= 1 }))}
        {simple ? (
          <li className={parts.entry} style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }} data-part="simple">
            <span className={field.root}>
              <span className={field.parts.field} style={{ padding: 0 }}>
                <input
                  className={field.parts.input}
                  style={{ width: '48px', flex: 'none', textAlign: 'center', fontSize: '14px' }}
                  inputMode="numeric"
                  aria-label={text('label', 'Pagination')}
                  value={draft.text}
                  disabled={disabled}
                  onChange={(event) => setDraft({ page, text: event.target.value })}
                  onKeyDown={(event) => event.key === 'Enter' && commit()}
                  onBlur={commit}
                />
              </span>
            </span>
            <span>{`/ ${pages}`}</span>
          </li>
        ) : (
          <>
            {pages === 0 && entry(1, item(1, 1, { part: 'item', off: true }))}
            {pageSlots(page, pages, showLessItems).map((slot) =>
              slot === 'prev'
                ? entry(slot, item(page - jump, '•••', { part: 'jump-prev', label: showLessItems ? text('prev3', 'Previous 3 Pages') : text('prev5', 'Previous 5 Pages') }))
                : slot === 'next'
                  ? entry(slot, item(page + jump, '•••', { part: 'jump-next', label: showLessItems ? text('next3', 'Next 3 Pages') : text('next5', 'Next 5 Pages') }))
                  : entry(slot, item(slot, slot, { part: 'item', current: slot === page })),
            )}
          </>
        )}
        {entry('following', item(page + 1, chevron('m7.5 4 6 6-6 6'), { part: 'next', label: text('next', 'Next Page'), off: page >= pages }))}
        {(showSizeChanger ?? total > 50) &&
          entry(
            'sizes',
            <FieldContext.Provider value={null}>
              <ISelect<number>
                style={{ width: '112px', minWidth: '112px' }}
                value={per}
                options={sizes.map((value) => ({ value, label: `${value} ${text('perPage', '/ page')}` }))}
                size={size}
                disabled={disabled}
                aria-label={text('pageSize', 'Page size')}
                onChange={(next) => next !== undefined && resize(next)}
              />
            </FieldContext.Provider>,
            'size-changer',
          )}
      </ul>
    </nav>
  )
}
