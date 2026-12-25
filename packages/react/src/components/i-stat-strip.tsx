'use client'

/*
 * What it does: One bordered band of stat tiles separated by hairlines, for overview pages.
 * Needs: @ispa-tech/element-css/stat-strip.css and stat-tile.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/stat-strip
 */
import { bemClasses, statStripRecipe } from '@ispa-tech/element-core'
import { Children, createContext, Fragment, isValidElement, type HTMLAttributes, type ReactNode } from 'react'
import { cx } from '../cx'

/** What a strip tells the tile it holds: the tile is a cell of the band, and whether it has to fill the row. */
export const StatStripContext = createContext<{ locale?: string; span: string } | null>(null)

export interface IStatStripProps extends HTMLAttributes<HTMLDivElement> {
  /** Columns at the widest breakpoint (2-6); match the number of tiles so no empty cell shows. */
  cols?: number
  /** BCP 47 locale for the numbers of the tiles; a tile's own wins. */
  locale?: string
}

/** The tiles one by one, those inside fragments too, because the grid counts each of them. */
const cells = (children: ReactNode, prefix = ''): Array<[string, ReactNode]> =>
  Children.toArray(children).flatMap((child, index): Array<[string, ReactNode]> => {
    const key = `${prefix}${isValidElement(child) ? child.key : index}`
    return isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment ? cells(child.props.children, `${key}/`) : [[key, child]]
  })

export function IStatStrip({ cols = 6, locale, className, children, ...rest }: IStatStripProps) {
  const count = [2, 3, 4, 5, 6].includes(cols) ? cols : 6
  const { root } = bemClasses(statStripRecipe, { cols: `cols-${count}` })
  const list = cells(children)
  // On the two-column layout an odd last tile spans both columns, so no empty cell is left in the band.
  const last = list.length % 2 && count >= 4 ? (count === 4 ? 'span-to-lg' : 'span-to-sm') : 'no-span'

  return (
    <div {...rest} className={cx(root, className)}>
      {list.map(([key, child], index) => (
        <StatStripContext.Provider key={key} value={{ locale, span: index === list.length - 1 ? last : 'no-span' }}>
          {child}
        </StatStripContext.Provider>
      ))}
    </div>
  )
}
