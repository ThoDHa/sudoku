import { useCallback, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { ENGAGE_SLOP_PX, SWIPE_DISMISS_THRESHOLD_PX } from '../lib/constants'

export interface UseSwipeToDismissOptions {
  /** Called the moment a horizontal move reaches the dismiss threshold. */
  onDismiss: () => void
  /** Called when the gesture first engages (horizontal movement dominates). */
  onSwipeStart?: (() => void) | undefined
  /** Called when an engaged gesture ends below the threshold (snap-back). */
  onSwipeCancel?: (() => void) | undefined
}

interface SwipeDragState {
  isDragging: boolean
  dx: number
}

export interface SwipeToDismissPointerHandlers {
  onPointerDown: (event: ReactPointerEvent<HTMLElement>) => void
  onPointerMove: (event: ReactPointerEvent<HTMLElement>) => void
  onPointerUp: (event: ReactPointerEvent<HTMLElement>) => void
  onPointerCancel: (event: ReactPointerEvent<HTMLElement>) => void
  onPointerLeave: (event: ReactPointerEvent<HTMLElement>) => void
}

export interface SwipeToDismissResult {
  drag: SwipeDragState
  pointerHandlers: SwipeToDismissPointerHandlers
}

const RESTING_DRAG: SwipeDragState = { isDragging: false, dx: 0 }

/**
 * Horizontal swipe-to-dismiss gesture over raw pointer events, following the
 * Board.tsx multi-select drag precedent (no gesture library).
 *
 * State machine: pointerdown records the origin. The gesture engages on the
 * first horizontal-dominant move (|dx| > |dy|) whose cumulative |dx| from
 * the origin reaches ENGAGE_SLOP_PX; horizontal-dominant drift below that
 * floor stays an ordinary uncaptured tap so its click lands on the control
 * it pressed. The pointer is captured at
 * engagement, never on pointerdown, so taps stay uncaptured and clicks on
 * child controls (the close control, an action button) land on their real
 * targets instead of being retargeted to the gesture surface, while a swipe
 * exiting the element still delivers pointermove and pointerup. A pointer
 * that leaves the surface before engaging cannot deliver its pointerup, so
 * pointerleave ends the gesture and the stale origin cannot turn a later
 * buttonless hover into a drag. Engaged gestures hold the capture, which
 * suppresses leave until release, when the gesture has already ended.
 * Vertical-dominant moves are left
 * to the browser's pan-y scrolling. Once engaged, every move reports the
 * horizontal displacement through `drag`, and crossing
 * SWIPE_DISMISS_THRESHOLD_PX in either direction dismisses immediately
 * (no release wait): the state resets and `onDismiss` fires. An engaged
 * gesture that ends below the threshold (pointerup or pointercancel) snaps
 * back to rest and fires `onSwipeCancel`; a gesture that never engaged ends
 * silently. After a dismissal the hook re-arms, so the host can dismiss
 * repeatedly.
 *
 * @param onDismiss - invoked on a threshold-crossing move, before any
 *   pointerup; the host typically unmounts the toast here
 * @param onSwipeStart - invoked once per gesture at engagement
 * @param onSwipeCancel - invoked when an engaged gesture aborts or releases
 *   below the threshold
 * @returns drag - current gesture state ({ isDragging, dx }), resting at
 *   { isDragging: false, dx: 0 } when no gesture is active
 * @returns pointerHandlers - spread onto the gesture surface element
 */
export function useSwipeToDismiss({
  onDismiss,
  onSwipeStart,
  onSwipeCancel,
}: UseSwipeToDismissOptions): SwipeToDismissResult {
  const originRef = useRef<{ x: number; y: number } | null>(null)
  const engagedRef = useRef(false)
  const [drag, setDrag] = useState<SwipeDragState>(RESTING_DRAG)

  const endGesture = useCallback(() => {
    if (!originRef.current) return false
    originRef.current = null
    const wasEngaged = engagedRef.current
    engagedRef.current = false
    setDrag(RESTING_DRAG)
    return wasEngaged
  }, [])

  const handlePointerDown = useCallback((event: ReactPointerEvent<HTMLElement>) => {
    originRef.current = { x: event.clientX, y: event.clientY }
    engagedRef.current = false
  }, [])

  const handlePointerMove = useCallback(
    (event: ReactPointerEvent<HTMLElement>) => {
      const origin = originRef.current
      if (!origin) return
      const dx = event.clientX - origin.x
      const dy = event.clientY - origin.y
      if (!engagedRef.current) {
        if (Math.abs(dx) <= Math.abs(dy)) return
        if (Math.abs(dx) < ENGAGE_SLOP_PX) return
        engagedRef.current = true
        // Captured at engagement, not pointerdown: a pointerdown-time capture
        // makes browsers retarget the subsequent click to this element, so
        // clicks on child controls (close, action button) never fire. jsdom
        // implements neither capture nor retargeting; the optional chain
        // keeps its no-capture path graceful.
        event.currentTarget.setPointerCapture?.(event.pointerId)
        onSwipeStart?.()
      }
      setDrag({ isDragging: true, dx })
      if (Math.abs(dx) >= SWIPE_DISMISS_THRESHOLD_PX) {
        endGesture()
        onDismiss()
      }
    },
    [onDismiss, onSwipeStart, endGesture],
  )

  const handlePointerUp = useCallback(() => {
    if (endGesture()) onSwipeCancel?.()
  }, [onSwipeCancel, endGesture])

  const handlePointerCancel = handlePointerUp

  const handlePointerLeave = useCallback(() => {
    endGesture()
  }, [endGesture])

  return {
    drag,
    pointerHandlers: {
      onPointerDown: handlePointerDown,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
      onPointerCancel: handlePointerCancel,
      onPointerLeave: handlePointerLeave,
    },
  }
}
