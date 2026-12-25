'use client'

/*
 * What it does: A block of text cut to a number of lines, with a button that shows the rest and takes it back.
 * Needs: @ispa-tech/element-css/read-more.css, and once per page @ispa-tech/element-css/tokens.css.
 * Docs: https://element.ispa.tech/components/read-more
 */
import { bemClasses, readMoreRecipe, watchClamp } from '@ispa-tech/element-core'
import { useEffect, useId, useRef, useState, type CSSProperties, type HTMLAttributes, type ReactNode } from 'react'
import { useIspaConfig } from '../config'
import { cx } from '../cx'

export interface IReadMoreProps extends HTMLAttributes<HTMLDivElement> {
  /** How many lines show while collapsed. */
  lines?: number
  moreLabel?: ReactNode
  lessLabel?: ReactNode
}

export function IReadMore({ lines = 3, moreLabel, lessLabel, className, children, ...rest }: IReadMoreProps) {
  const { t } = useIspaConfig()
  const id = useId()
  const [expanded, setExpanded] = useState(false)
  const [clamped, setClamped] = useState(false)
  const [measured, setMeasured] = useState(false)
  const { root, parts } = bemClasses(readMoreRecipe, { state: expanded ? 'expanded' : 'collapsed' })

  const body = useRef<HTMLDivElement>(null)
  const open = useRef(false)
  const watcher = useRef<{ check: () => void; stop: () => void }>(null)
  useEffect(() => {
    // While open the clamp is off and nothing is cut: ignore that reading.
    watcher.current = watchClamp(body.current!, (now) => !open.current && setClamped(now))
    setMeasured(true)
    return () => watcher.current?.stop()
  }, [])
  // With the clamp back, or with another number of lines, measure again.
  useEffect(() => {
    open.current = expanded
    if (!expanded) watcher.current?.check()
  }, [expanded, lines])

  return (
    <div {...rest} className={cx('i-read-more', root, className)} data-state={expanded ? 'expanded' : 'collapsed'}>
      <div id={id} ref={body} className={parts.body} style={{ '--lines': String(lines) } as CSSProperties} data-part="body">
        {children}
      </div>
      <div className={parts.row} data-measured={measured} data-part="row">
        {/* Once opened the text fits its box, so the button stays until the visitor closes it. */}
        {(expanded || clamped) && (
          <button type="button" className={parts.toggle} aria-expanded={expanded} aria-controls={id} data-part="toggle" onClick={() => setExpanded(!expanded)}>
            {expanded ? lessLabel || t('ispa.read-more.less', 'Show less') : moreLabel || t('ispa.read-more.more', 'Read more')}
          </button>
        )}
      </div>
    </div>
  )
}
