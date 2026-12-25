'use client'

/*
 * What it does: Read-only list of labels and values, laid out in a grid of columns.
 * Needs: @ispa-tech/element-css/descriptions.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/descriptions
 */
import { bemClasses, descriptionRows, descriptionsRecipe } from '@ispa-tech/element-core'
import { useEffect, useState, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'

/** `xs` is under 576px, `sm` from 576px, `md` 768px, `lg` 992px, `xl` 1200px and `xxl` 1600px. */
export type DescriptionsColumns = Partial<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl', number>>

export interface IDescriptionsItem {
  key?: string
  label?: ReactNode
  value?: ReactNode
  /** How many columns the pair takes. */
  span?: number
}

export interface IDescriptionsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  items?: IDescriptionsItem[]
  /** A number, or a number for each screen width. */
  column?: number | DescriptionsColumns
  bordered?: boolean
  /** `default`, `middle` or `small`. */
  size?: string
}

// From the widest to the narrowest: the first that matches and has a value wins.
const SCREENS = [['xxl', 1600], ['xl', 1200], ['lg', 992], ['md', 768], ['sm', 576], ['xs', 0]] as const
const DEFAULT_COLUMN: DescriptionsColumns = { md: 3, sm: 2, xs: 1 }

function columnsAt(column: number | DescriptionsColumns): number {
  if (typeof column === 'number') return Math.max(1, Math.trunc(column) || 1)
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 3
  const found = SCREENS.find(([name, from]) => column[name] && (from === 0 || window.matchMedia(`(min-width: ${from}px)`).matches))
  return found ? column[found[0]]! : 1
}

export function IDescriptions({ items = [], column = DEFAULT_COLUMN, bordered = false, size, className, ...rest }: IDescriptionsProps) {
  const [, redraw] = useState(0)
  const responsive = typeof column !== 'number'
  useEffect(() => {
    if (!responsive || typeof window.matchMedia !== 'function') return
    const changed = () => redraw((n) => n + 1)
    const queries = SCREENS.filter(([, from]) => from > 0).map(([, from]) => window.matchMedia(`(min-width: ${from}px)`))
    for (const query of queries) query.addEventListener('change', changed)
    return () => queries.forEach((query) => query.removeEventListener('change', changed))
  }, [responsive])

  const { root, parts } = bemClasses(descriptionsRecipe, { size, frame: bordered ? 'bordered' : 'plain' })
  return (
    <div {...rest} className={cx(root, className)}>
      <table className={parts.table}>
        <tbody>
          {descriptionRows(items, columnsAt(column), (item) => item.span).map((row, r) => (
            <tr key={r} className={parts.row}>
              {row.map(({ item, span }, i) =>
                bordered ? (
                  [
                    <th key={`${item.key ?? i}-label`} scope="row" className={parts.head} data-part="label">
                      {item.label}
                    </th>,
                    <td key={`${item.key ?? i}-value`} colSpan={span * 2 - 1} className={parts.cell} data-part="content">
                      {item.value}
                    </td>,
                  ]
                ) : (
                  <td key={item.key ?? i} colSpan={span} className={parts.item}>
                    <div className={parts.pair}>
                      {item.label !== undefined && item.label !== '' && item.label !== null && (
                        <span className={parts.label} data-part="label">
                          {item.label}
                        </span>
                      )}
                      <span className={parts.value} data-part="content">
                        {item.value}
                      </span>
                    </div>
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
