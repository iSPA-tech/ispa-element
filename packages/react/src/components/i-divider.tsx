/*
 * What it does: Line between sections, optionally with a short text in it, or a vertical line between inline items.
 * Needs: @ispa-tech/element-css/divider.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.io/components/divider
 */
import { bemClasses, dividerRecipe, recipeValue } from '@ispa-tech/element-core'
import type { HTMLAttributes } from 'react'
import { cx } from '../config'

export interface IDividerProps extends HTMLAttributes<HTMLElement> {
  /** `horizontal` or `vertical`; anything else renders as `horizontal`. */
  type?: string
  /** Where the text sits: `left`, `center` or `right`. */
  orientation?: string
  dashed?: boolean
}

export function IDivider({ type, orientation, dashed, className, children, ...rest }: IDividerProps) {
  const classesOf = (look: string, side: string | false = false) => bemClasses(dividerRecipe, { look: dashed ? `${look}-dashed` : look, orientation: side })

  if (type === 'vertical') return <span {...rest} className={cx('i-divider', classesOf('upright').root, className)} role="separator" aria-orientation="vertical" />

  // With text there is no `role="separator"`: what is inside a separator is not read out, and the text must be.
  if (children !== undefined && children !== null && children !== false) {
    const side = recipeValue(dividerRecipe, 'orientation', orientation)
    const { root, parts } = classesOf('labelled', side)
    return (
      <div {...rest} className={cx('i-divider', root, className)} data-orientation={side}>
        <span className={parts.text} data-part="text">
          {children}
        </span>
      </div>
    )
  }
  return <div {...rest} className={cx('i-divider', classesOf('rule').root, className)} role="separator" />
}
