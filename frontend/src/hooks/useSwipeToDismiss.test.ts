import { createElement } from 'react'
import { act, renderHook, fireEvent, render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import '@testing-library/jest-dom/vitest'
import { useSwipeToDismiss } from './useSwipeToDismiss'
import { ENGAGE_SLOP_PX, SWIPE_DISMISS_THRESHOLD_PX } from '../lib/constants'
import type { UseSwipeToDismissOptions } from './useSwipeToDismiss'

/**
 * Mounts the hook through renderHook and spreads its pointer handlers onto a
 * host div, mirroring how Toast.tsx spreads them onto the toast root. The
 * host div is the gesture surface the tests drive with fireEvent.
 */
function renderSwipeHost(options: UseSwipeToDismissOptions) {
  const hook = renderHook(() => useSwipeToDismiss(options))
  // createElement rather than JSX: the file stays .ts per the plan while the
  // host div still spreads the live pointer handlers as its props.
  render(
    createElement('div', {
      'data-testid': 'swipe-host',
      ...hook.result.current.pointerHandlers,
    }),
  )
  const host = screen.getByTestId('swipe-host')
  const drag = () => hook.result.current.drag
  const pointerDown = (clientX = 0, clientY = 0) =>
    fireEvent.pointerDown(host, { clientX, clientY, pointerId: 1 })
  const pointerMove = (clientX: number, clientY: number) =>
    fireEvent.pointerMove(host, { clientX, clientY, pointerId: 1 })
  const pointerUp = () => fireEvent.pointerUp(host, { pointerId: 1 })
  const pointerCancel = () => fireEvent.pointerCancel(host, { pointerId: 1 })
  const pointerLeave = () => fireEvent.pointerLeave(host)
  return { hook, host, drag, pointerDown, pointerMove, pointerUp, pointerCancel, pointerLeave }
}

describe('useSwipeToDismiss', () => {
  it('engages on a horizontal-dominant move and tracks the displacement', () => {
    const onSwipeStart = vi.fn()
    const { drag, pointerDown, pointerMove } = renderSwipeHost({ onDismiss: vi.fn(), onSwipeStart })

    pointerDown(100, 50)
    expect(drag()).toEqual({ isDragging: false, dx: 0 })

    act(() => pointerMove(130, 50))
    expect(drag()).toEqual({ isDragging: true, dx: 30 })
    expect(onSwipeStart).toHaveBeenCalledTimes(1)
  })

  it('dismisses immediately when a move reaches the exact threshold', () => {
    const onDismiss = vi.fn()
    const onSwipeStart = vi.fn()
    const onSwipeCancel = vi.fn()
    const { drag, pointerDown, pointerMove } = renderSwipeHost({
      onDismiss,
      onSwipeStart,
      onSwipeCancel,
    })

    pointerDown(0, 0)
    act(() => pointerMove(SWIPE_DISMISS_THRESHOLD_PX, 0))

    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(onSwipeCancel).not.toHaveBeenCalled()
    expect(onSwipeStart).toHaveBeenCalledTimes(1)
    // The gesture reset to rest so the hook is armed for the next swipe.
    expect(drag()).toEqual({ isDragging: false, dx: 0 })
  })

  it('dismisses past the threshold in both directions without waiting for release', () => {
    const onDismiss = vi.fn()
    const { drag, pointerDown, pointerMove } = renderSwipeHost({ onDismiss })

    pointerDown(0, 0)
    act(() => pointerMove(SWIPE_DISMISS_THRESHOLD_PX + 40, 0))
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(drag()).toEqual({ isDragging: false, dx: 0 })

    pointerDown(0, 0)
    act(() => pointerMove(-SWIPE_DISMISS_THRESHOLD_PX - 40, 0))
    expect(onDismiss).toHaveBeenCalledTimes(2)
    expect(drag()).toEqual({ isDragging: false, dx: 0 })
  })

  it('snaps back below the threshold on release and fires onSwipeCancel, not onDismiss', () => {
    const onDismiss = vi.fn()
    const onSwipeCancel = vi.fn()
    const { drag, pointerDown, pointerMove, pointerUp } = renderSwipeHost({
      onDismiss,
      onSwipeCancel,
    })

    pointerDown(0, 0)
    act(() => pointerMove(SWIPE_DISMISS_THRESHOLD_PX - 1, 0))
    expect(drag()).toEqual({ isDragging: true, dx: SWIPE_DISMISS_THRESHOLD_PX - 1 })

    act(() => pointerUp())
    expect(onDismiss).not.toHaveBeenCalled()
    expect(onSwipeCancel).toHaveBeenCalledTimes(1)
    expect(drag()).toEqual({ isDragging: false, dx: 0 })
  })

  it('pins the threshold boundary in the negative direction (-56 dismisses, -55 does not)', () => {
    const onDismiss = vi.fn()
    const { drag, pointerDown, pointerMove, pointerUp } = renderSwipeHost({ onDismiss })

    pointerDown(0, 0)
    act(() => pointerMove(-SWIPE_DISMISS_THRESHOLD_PX, 0))
    expect(onDismiss).toHaveBeenCalledTimes(1)

    pointerDown(0, 0)
    act(() => pointerMove(-SWIPE_DISMISS_THRESHOLD_PX + 1, 0))
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(drag()).toEqual({ isDragging: true, dx: -(SWIPE_DISMISS_THRESHOLD_PX - 1) })

    act(() => pointerUp())
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('never engages on a vertical-dominant move and leaves the gesture silent', () => {
    const onDismiss = vi.fn()
    const onSwipeStart = vi.fn()
    const onSwipeCancel = vi.fn()
    const { drag, pointerDown, pointerMove, pointerUp } = renderSwipeHost({
      onDismiss,
      onSwipeStart,
      onSwipeCancel,
    })

    pointerDown(100, 100)
    act(() => pointerMove(110, 140))
    expect(drag()).toEqual({ isDragging: false, dx: 0 })
    expect(onSwipeStart).not.toHaveBeenCalled()

    act(() => pointerUp())
    expect(onSwipeCancel).not.toHaveBeenCalled()
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('stays engaged once locked, even when later moves turn vertical-dominant', () => {
    const onSwipeStart = vi.fn()
    const onSwipeCancel = vi.fn()
    const { drag, pointerDown, pointerMove, pointerUp } = renderSwipeHost({
      onDismiss: vi.fn(),
      onSwipeStart,
      onSwipeCancel,
    })

    pointerDown(100, 100)
    act(() => pointerMove(110, 100))
    expect(onSwipeStart).toHaveBeenCalledTimes(1)

    act(() => pointerMove(112, 160))
    expect(drag()).toEqual({ isDragging: true, dx: 12 })

    act(() => pointerUp())
    expect(onSwipeCancel).toHaveBeenCalledTimes(1)
  })

  it('snaps back on pointercancel of an engaged gesture and fires onSwipeCancel', () => {
    const onDismiss = vi.fn()
    const onSwipeCancel = vi.fn()
    const { drag, pointerDown, pointerMove, pointerCancel } = renderSwipeHost({
      onDismiss,
      onSwipeCancel,
    })

    pointerDown(0, 0)
    act(() => pointerMove(20, 0))
    act(() => pointerCancel())

    expect(onDismiss).not.toHaveBeenCalled()
    expect(onSwipeCancel).toHaveBeenCalledTimes(1)
    expect(drag()).toEqual({ isDragging: false, dx: 0 })
  })

  it('ends silently when a tap never moves (no swipe callbacks)', () => {
    const onDismiss = vi.fn()
    const onSwipeStart = vi.fn()
    const onSwipeCancel = vi.fn()
    const { pointerDown, pointerUp } = renderSwipeHost({
      onDismiss,
      onSwipeStart,
      onSwipeCancel,
    })

    pointerDown(10, 10)
    act(() => pointerUp())

    expect(onDismiss).not.toHaveBeenCalled()
    expect(onSwipeStart).not.toHaveBeenCalled()
    expect(onSwipeCancel).not.toHaveBeenCalled()
  })

  it('re-arms after a dismissal so a following swipe dismisses again', () => {
    const onDismiss = vi.fn()
    const { pointerDown, pointerMove } = renderSwipeHost({ onDismiss })

    pointerDown(0, 0)
    act(() => pointerMove(SWIPE_DISMISS_THRESHOLD_PX, 0))
    expect(onDismiss).toHaveBeenCalledTimes(1)

    pointerDown(0, 0)
    act(() => pointerMove(-SWIPE_DISMISS_THRESHOLD_PX - 10, 0))
    expect(onDismiss).toHaveBeenCalledTimes(2)
  })

  it('ignores pointermove and pointerup that follow no pointerdown', () => {
    const onDismiss = vi.fn()
    const onSwipeCancel = vi.fn()
    const { drag, pointerMove, pointerUp, pointerCancel } = renderSwipeHost({
      onDismiss,
      onSwipeCancel,
    })

    pointerMove(40, 0)
    pointerUp()
    pointerCancel()

    expect(onDismiss).not.toHaveBeenCalled()
    expect(onSwipeCancel).not.toHaveBeenCalled()
    expect(drag()).toEqual({ isDragging: false, dx: 0 })
  })

  it('ends an unengaged gesture when the pointer leaves, keeping later hover moves inert', () => {
    const onDismiss = vi.fn()
    const onSwipeStart = vi.fn()
    const onSwipeCancel = vi.fn()
    const { drag, pointerDown, pointerLeave, pointerMove } = renderSwipeHost({
      onDismiss,
      onSwipeStart,
      onSwipeCancel,
    })

    // A mouse press that exits pre-engagement delivers its pointerup
    // elsewhere; without this teardown a buttonless hover would compute its
    // displacement against the stale origin and drag the toast.
    pointerDown(0, 0)
    act(() => pointerLeave())
    act(() => pointerMove(40, 0))

    expect(onSwipeStart).not.toHaveBeenCalled()
    expect(onDismiss).not.toHaveBeenCalled()
    expect(onSwipeCancel).not.toHaveBeenCalled()
    expect(drag()).toEqual({ isDragging: false, dx: 0 })
  })

  it('does not capture on a bare pointerdown and captures when the swipe engages', () => {
    const { host, pointerDown, pointerMove } = renderSwipeHost({ onDismiss: vi.fn() })
    const capture = vi.fn()
    host.setPointerCapture = capture

    // An uncaptured tap: the click that follows pointerdown must land on its
    // real target, so no capture may happen before the gesture engages.
    pointerDown(0, 0)
    expect(capture).not.toHaveBeenCalled()

    act(() => pointerMove(30, 0))
    expect(capture).toHaveBeenCalledTimes(1)
    expect(capture).toHaveBeenCalledWith(1)
  })

  it('never captures when the gesture stays vertical-dominant', () => {
    const { host, pointerDown, pointerMove, pointerUp } = renderSwipeHost({ onDismiss: vi.fn() })
    const capture = vi.fn()
    host.setPointerCapture = capture

    pointerDown(0, 0)
    act(() => pointerMove(2, 40))
    expect(capture).not.toHaveBeenCalled()

    act(() => pointerUp())
    expect(capture).not.toHaveBeenCalled()
  })

  it('captures at engagement and dismisses on the threshold-crossing swipe', () => {
    const onDismiss = vi.fn()
    const { host, pointerDown, pointerMove } = renderSwipeHost({ onDismiss })
    const capture = vi.fn()
    host.setPointerCapture = capture

    pointerDown(0, 0)
    act(() => pointerMove(30, 0))
    expect(capture).toHaveBeenCalledTimes(1)
    expect(onDismiss).not.toHaveBeenCalled()

    act(() => pointerMove(SWIPE_DISMISS_THRESHOLD_PX, 0))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('never engages a sub-floor horizontal drift and leaves the tap uncaptured', () => {
    const onDismiss = vi.fn()
    const onSwipeStart = vi.fn()
    const onSwipeCancel = vi.fn()
    const { host, drag, pointerDown, pointerMove, pointerUp } = renderSwipeHost({
      onDismiss,
      onSwipeStart,
      onSwipeCancel,
    })
    const capture = vi.fn()
    host.setPointerCapture = capture

    // Touch tap jitter drifts a few pixels horizontally; the drift must stay
    // an ordinary tap: no engagement, no capture, so the click that follows
    // lands on the control it pressed instead of the gesture surface.
    pointerDown(0, 0)
    act(() => pointerMove(ENGAGE_SLOP_PX - 1, 0))
    act(() => pointerUp())

    expect(drag()).toEqual({ isDragging: false, dx: 0 })
    expect(onSwipeStart).not.toHaveBeenCalled()
    expect(onSwipeCancel).not.toHaveBeenCalled()
    expect(onDismiss).not.toHaveBeenCalled()
    expect(capture).not.toHaveBeenCalled()
  })

  it('pins the engagement floor boundary (8 engages with dx 8, 7 does not)', () => {
    const onSwipeStart = vi.fn()
    const { host, drag, pointerDown, pointerMove } = renderSwipeHost({
      onDismiss: vi.fn(),
      onSwipeStart,
    })
    const capture = vi.fn()
    host.setPointerCapture = capture

    pointerDown(0, 0)
    act(() => pointerMove(ENGAGE_SLOP_PX - 1, 0))
    expect(drag()).toEqual({ isDragging: false, dx: 0 })
    expect(onSwipeStart).not.toHaveBeenCalled()
    expect(capture).not.toHaveBeenCalled()

    act(() => pointerMove(ENGAGE_SLOP_PX, 0))
    expect(drag()).toEqual({ isDragging: true, dx: ENGAGE_SLOP_PX })
    expect(onSwipeStart).toHaveBeenCalledTimes(1)
    expect(capture).toHaveBeenCalledTimes(1)
    expect(capture).toHaveBeenCalledWith(1)
  })

  it('pins the engagement floor in the negative direction (-8 engages)', () => {
    const onSwipeStart = vi.fn()
    const { drag, pointerDown, pointerMove } = renderSwipeHost({
      onDismiss: vi.fn(),
      onSwipeStart,
    })

    pointerDown(0, 0)
    act(() => pointerMove(-ENGAGE_SLOP_PX, 0))
    expect(drag()).toEqual({ isDragging: true, dx: -ENGAGE_SLOP_PX })
    expect(onSwipeStart).toHaveBeenCalledTimes(1)
  })

  it('engages only on the move whose cumulative displacement crosses the floor and reports the full displacement', () => {
    const onSwipeStart = vi.fn()
    const { drag, pointerDown, pointerMove } = renderSwipeHost({
      onDismiss: vi.fn(),
      onSwipeStart,
    })

    // Per-move deltas 3, 2, 4 each sit below the floor; the floor reads the
    // cumulative displacement from the pointerdown origin, so the third
    // move crosses it and drag.dx reports the full 9, not the 4px delta.
    pointerDown(0, 0)
    act(() => pointerMove(3, 0))
    act(() => pointerMove(5, 0))
    expect(drag()).toEqual({ isDragging: false, dx: 0 })
    expect(onSwipeStart).not.toHaveBeenCalled()

    act(() => pointerMove(9, 0))
    expect(drag()).toEqual({ isDragging: true, dx: 9 })
    expect(onSwipeStart).toHaveBeenCalledTimes(1)
  })

  it('never engages a vertical-dominant move even when its horizontal component passes the floor', () => {
    const onSwipeStart = vi.fn()
    const onSwipeCancel = vi.fn()
    const { host, drag, pointerDown, pointerMove, pointerUp } = renderSwipeHost({
      onDismiss: vi.fn(),
      onSwipeStart,
      onSwipeCancel,
    })
    const capture = vi.fn()
    host.setPointerCapture = capture

    pointerDown(0, 0)
    act(() => pointerMove(30, 80))
    expect(drag()).toEqual({ isDragging: false, dx: 0 })
    expect(onSwipeStart).not.toHaveBeenCalled()
    expect(capture).not.toHaveBeenCalled()

    act(() => pointerUp())
    expect(onSwipeCancel).not.toHaveBeenCalled()
  })
})
