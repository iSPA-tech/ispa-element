'use client'

/*
 * What it does: Grey lines with a moving band that stand in for content while it loads.
 * Needs: @ispa-tech/element-css/skeleton.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/skeleton
 */
import { bemClasses, skeletonRecipe } from '@ispa-tech/element-core'
import type { HTMLAttributes } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface ISkeletonProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  /** Number of text lines; the last one is shorter. */
  lines?: number
  /** Round block before the lines. */
  avatar?: boolean
}

export function ISkeleton({ lines = 3, avatar, className, ...rest }: ISkeletonProps) {
  const { t } = useIspaConfig()
  const { root, parts } = bemClasses(skeletonRecipe)
  const count = Math.max(1, Math.trunc(lines) || 1)
  return (
    <div role="status" aria-busy="true" {...rest} className={cx(root, className)}>
      <span className={parts.label} data-part="label">
        {t('ispa.skeleton.loading', 'Loading')}
      </span>
      {avatar && <span className={parts.avatar} aria-hidden="true" data-part="avatar" />}
      <span className={parts.blocks} aria-hidden="true" data-part="blocks">
        {Array.from({ length: count }, (_, i) => (
          <span key={i} className={count > 1 && i === count - 1 ? parts['line-end'] : parts.line} data-part="line" />
        ))}
      </span>
    </div>
  )
}
