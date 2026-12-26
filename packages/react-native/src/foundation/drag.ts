import { PanResponder, type GestureResponderHandlers, type PanResponderGestureState } from 'react-native'

export interface Drag {
  /** Whether the finger moves in the way this drag waits for. */
  starts: (g: PanResponderGestureState) => boolean
  onMove?: (g: PanResponderGestureState) => void
  onEnd: (g: PanResponderGestureState) => void
  /** Something else, such as a list that scrolls, took the finger. */
  onCancel?: () => void
}

/**
 * The handlers of a view that waits for a drag, also in a `Modal`. A `Modal` takes each touch that nobody inside takes at its start, and
 * then asks nobody again. So this takes the touch at its start, waits for the movement, and until then lets it go to whoever asks.
 */
export function createDrag({ starts, onMove, onEnd, onCancel }: Drag): GestureResponderHandlers {
  let dragging = false
  let asked = false
  return PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    // From a button inside, which has the touch until it turns out to be a drag.
    onMoveShouldSetPanResponder: (_, g) => (asked = starts(g)),
    onPanResponderGrant: () => {
      dragging = asked
      asked = false
    },
    onPanResponderMove: (_, g) => {
      dragging ||= starts(g)
      if (dragging) onMove?.(g)
    },
    onPanResponderRelease: (_, g) => {
      if (dragging) onEnd(g)
      dragging = false
    },
    onPanResponderTerminate: () => {
      if (dragging) onCancel?.()
      dragging = false
    },
    onPanResponderTerminationRequest: () => !dragging,
    onShouldBlockNativeResponder: () => dragging,
  }).panHandlers
}
