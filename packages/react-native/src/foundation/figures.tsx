import { countUp } from '@ispa-tech/element-core/count'
import { Children, createContext, Fragment, isValidElement, useEffect, useRef, useState, type ReactNode } from 'react'

/** What a strip tells the tile it holds: the tile is a cell of the band, and the locale of the strip. */
export const StatStripContext = createContext<{ locale?: string } | null>(null)

/** The children one by one with their keys, those inside fragments too. */
export const flatChildren = (children: ReactNode, prefix = ''): Array<[string, ReactNode]> =>
  Children.toArray(children).flatMap((child, index): Array<[string, ReactNode]> => {
    const key = `${prefix}${isValidElement(child) ? child.key : index}`
    return isValidElement<{ children?: ReactNode }>(child) && child.type === Fragment ? flatChildren(child.props.children, `${key}/`) : [[key, child]]
  })

const decimals = (n: number) => {
  const text = String(n)
  const dot = text.indexOf('.')
  return dot < 0 || text.includes('e') ? 0 : text.length - dot - 1
}

/**
 * The number to draw for `amount`: it counts from the number on screen to a new one in `ms` milliseconds, never on the first render and
 * never to or from `null`. The steps have no more decimals than the old and the new number, and at most `most`.
 */
export function useCountUp(amount: number | null, ms: number, most = 3): number | null {
  const [shown, setShown] = useState(amount)
  const onScreen = useRef(amount)
  useEffect(() => {
    const from = onScreen.current
    if (Object.is(from, amount)) return
    const draw = (n: number | null) => {
      onScreen.current = n
      setShown(n)
    }
    if (from === null || amount === null || ms <= 0) return draw(amount)
    const scale = 10 ** Math.min(most, Math.max(decimals(from), decimals(amount)))
    const run = countUp({ from, to: amount, duration: ms, onFrame: (n) => draw(n === amount ? n : Math.round(n * scale) / scale) })
    return () => run.cancel()
  }, [amount, ms, most])
  return ms <= 0 || amount === null ? amount : shown
}
