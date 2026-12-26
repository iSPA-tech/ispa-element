import { useEffect, useMemo, useRef } from 'react'
import { PanResponder, type GestureResponderHandlers } from 'react-native'

export interface SideDrag {
  /** A press without a movement, at this distance from the left edge. */
  onTap: (x: number) => void
  /** Each place of a sideways drag. */
  onDrag: (x: number) => void
  /** The drag is over; `cancelled` when something else took the finger. */
  onDragEnd: (cancelled: boolean) => void
}

const SLOP = 6

/**
 * Taps and sideways drags on a rail or a row of stars. Nothing happens before the finger moves clearly sideways or lifts in place, so a
 * page that scrolls up and down under it stays free to do so. The view it is on must be the only target: its children take no touches.
 */
export function useSideDrag(handlers: SideDrag): GestureResponderHandlers {
  const latest = useRef(handlers)
  useEffect(() => void (latest.current = handlers))
  const state = useRef({ start: 0, dragging: false })
  return useMemo(() => {
    const finish = (cancelled: boolean) => {
      if (!state.current.dragging) return false
      state.current.dragging = false
      latest.current.onDragEnd(cancelled)
      return true
    }
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: (event) => {
        state.current = { start: event.nativeEvent.locationX, dragging: false }
      },
      onPanResponderMove: (_, g) => {
        if (!state.current.dragging && !(Math.abs(g.dx) > SLOP && Math.abs(g.dx) > Math.abs(g.dy))) return
        state.current.dragging = true
        latest.current.onDrag(state.current.start + g.dx)
      },
      onPanResponderRelease: (_, g) => {
        if (!finish(false) && Math.abs(g.dx) <= SLOP && Math.abs(g.dy) <= SLOP) latest.current.onTap(state.current.start)
      },
      onPanResponderTerminate: () => void finish(true),
      onPanResponderTerminationRequest: () => !state.current.dragging,
      onShouldBlockNativeResponder: () => false,
    }).panHandlers
  }, [])
}
