'use client'

/*
 * What it does: Vertical list of events in order, each with a coloured dot on a line.
 * Needs: ITimelineItem; @ispa-tech/element-css/timeline.css and timeline-item.css and, once per page, tokens.css.
 * Docs: https://element.ispa.tech/components/timeline
 */
import { bemClasses, cssColor, timelineItemRecipe, timelineRecipe, watchExpressiveMotion, watchTimeline } from '@ispa-tech/element-core'
import { createContext, useContext, useEffect, useRef, type HTMLAttributes, type LiHTMLAttributes } from 'react'

const ProgressContext = createContext(false)

export interface ITimelineProps extends HTMLAttributes<HTMLOListElement> {
  /** The line fills and the items light up as the page is read, under `data-motion="expressive"` only; otherwise every item is lit and the line is full. */
  progress?: boolean
}

export function ITimeline({ progress = false, className, children, ...rest }: ITimelineProps) {
  const root = useRef<HTMLOListElement>(null)
  // The scroll drives the states only while the motion switch is on and the OS does not ask for less motion.
  useEffect(() => {
    if (!progress) return
    let stop: (() => void) | undefined
    const unwatch = watchExpressiveMotion(
      () => root.current,
      (on) => {
        stop?.()
        stop = on && root.current ? watchTimeline(root.current) : undefined
      },
    )
    return () => {
      unwatch()
      stop?.()
    }
  }, [progress])
  return (
    // `role` is written out: Safari drops the list role of a list without markers.
    <ol role="list" {...rest} ref={root} className={[timelineRecipe.block, className].filter(Boolean).join(' ')}>
      <ProgressContext.Provider value={progress}>{children}</ProgressContext.Provider>
    </ol>
  )
}

export interface ITimelineItemProps extends Omit<LiHTMLAttributes<HTMLLIElement>, 'color'> {
  /** `blue`, `green`, `red`, `gray`, `processing`, `success`, `warning`, `error`, or a hex or rgb colour; anything else renders as `blue`. Not used with `progress`. */
  color?: string
}

export function ITimelineItem({ color, className, children, ...rest }: ITimelineItemProps) {
  const progress = useContext(ProgressContext)
  const custom = progress ? undefined : cssColor(color)
  const classes = bemClasses(timelineItemRecipe, { color: progress || custom ? false : color, progress })
  return (
    // The core finds the dot and the fill by `data-part`.
    <li {...rest} className={[classes.root, className].filter(Boolean).join(' ')} data-state={progress ? 'lit' : undefined}>
      <span className={classes.parts.line} aria-hidden="true" data-part="line">
        {progress && <span className={classes.parts['line-fill']} data-part="line-fill" />}
      </span>
      <span className={classes.parts.dot} style={custom ? { backgroundColor: custom } : undefined} aria-hidden="true" data-part="dot" />
      <div data-part="content">{children}</div>
    </li>
  )
}
