import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { Toast } from './Toast'

describe('Toast live-region semantics', () => {
  it('defaults to role=status with aria-live=polite', () => {
    render(<Toast>saved</Toast>)
    const toast = screen.getByRole('status')
    expect(toast).toHaveAttribute('aria-live', 'polite')
    expect(toast).toHaveTextContent('saved')
  })

  it('supports role=alert with aria-live=assertive for errors', () => {
    render(<Toast role="alert">something broke</Toast>)
    const toast = screen.getByRole('alert')
    expect(toast).toHaveAttribute('aria-live', 'assertive')
  })
})

describe('Toast dismissal affordances', () => {
  it('calls onDismiss when a swipe crosses the threshold without waiting for release', () => {
    const onDismiss = vi.fn()
    const onSwipeStart = vi.fn()
    const onSwipeCancel = vi.fn()
    render(
      <Toast onDismiss={onDismiss} onSwipeStart={onSwipeStart} onSwipeCancel={onSwipeCancel}>
        saved
      </Toast>,
    )
    const toast = screen.getByRole('status')

    fireEvent.pointerDown(toast, { clientX: 0, clientY: 0, pointerId: 1 })
    fireEvent.pointerMove(toast, { clientX: 80, clientY: 0, pointerId: 1 })

    expect(onSwipeStart).toHaveBeenCalledTimes(1)
    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(onSwipeCancel).not.toHaveBeenCalled()
  })

  it('calls onSwipeCancel, not onDismiss, when a swipe releases below the threshold', () => {
    const onDismiss = vi.fn()
    const onSwipeCancel = vi.fn()
    render(
      <Toast onDismiss={onDismiss} onSwipeCancel={onSwipeCancel}>
        saved
      </Toast>,
    )
    const toast = screen.getByRole('status')

    fireEvent.pointerDown(toast, { clientX: 0, clientY: 0, pointerId: 1 })
    fireEvent.pointerMove(toast, { clientX: 30, clientY: 0, pointerId: 1 })
    fireEvent.pointerUp(toast, { pointerId: 1 })

    expect(onSwipeCancel).toHaveBeenCalledTimes(1)
    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('composes the mid-drag offset with the centering translate and snaps back on release', () => {
    const onDismiss = vi.fn()
    render(<Toast onDismiss={onDismiss}>saved</Toast>)
    const toast = screen.getByRole('status')

    // Resting: no inline translate, the Tailwind centering class owns it.
    expect(toast.style.translate).toBe('')

    fireEvent.pointerDown(toast, { clientX: 0, clientY: 0, pointerId: 1 })
    fireEvent.pointerMove(toast, { clientX: 30, clientY: 0, pointerId: 1 })
    // The -50% centering offset is carried inside the composed translate.
    expect(toast.style.translate).toBe('calc(-50% + 30px)')
    expect(toast.style.transition).toBe('none')

    fireEvent.pointerUp(toast, { pointerId: 1 })
    expect(toast.style.translate).toBe('')
    expect(toast.style.transition).toBe('')
  })

  it('keeps vertical page scrolling: touch-action is pan-y while dismissible', () => {
    render(<Toast onDismiss={vi.fn()}>saved</Toast>)
    expect(screen.getByRole('status').style.touchAction).toBe('pan-y')
  })

  it('offers a focusable close control with an accessible name that dismisses on click', () => {
    const onDismiss = vi.fn()
    render(<Toast onDismiss={onDismiss}>saved</Toast>)
    const closeButton = screen.getByRole('button', { name: 'Dismiss notification' })

    closeButton.focus()
    expect(closeButton).toHaveFocus()

    fireEvent.click(closeButton)
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('dismisses on Escape and suppresses bubble-phase document handlers', () => {
    const onDismiss = vi.fn()
    const deselectShortcut = vi.fn()
    document.addEventListener('keydown', deselectShortcut)
    render(<Toast onDismiss={onDismiss}>saved</Toast>)

    // Dispatched on body like a real keypress: the capture-phase toast
    // listener consumes it before the bubble-phase document handler runs.
    fireEvent.keyDown(document.body, { key: 'Escape' })

    expect(onDismiss).toHaveBeenCalledTimes(1)
    expect(deselectShortcut).not.toHaveBeenCalled()

    document.removeEventListener('keydown', deselectShortcut)
  })

  it('ignores non-Escape keys', () => {
    const onDismiss = vi.fn()
    render(<Toast onDismiss={onDismiss}>saved</Toast>)

    fireEvent.keyDown(document.body, { key: 'Enter' })

    expect(onDismiss).not.toHaveBeenCalled()
  })

  it('renders no close control and no gesture handling without onDismiss', () => {
    render(<Toast>saved</Toast>)
    const toast = screen.getByRole('status')

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(toast.style.touchAction).toBe('')

    // Pointer events on a non-dismissible toast are inert.
    fireEvent.pointerDown(toast, { clientX: 0, clientY: 0, pointerId: 1 })
    fireEvent.pointerMove(toast, { clientX: 200, clientY: 0, pointerId: 1 })
    expect(toast.style.translate).toBe('')
  })
})
