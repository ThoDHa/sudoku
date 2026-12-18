import { useState } from 'react'
import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { Toast } from './Toast'
import { useDialog } from '../hooks/useDialog'

/** Mounts a real useDialog panel so the module-level dialog stack registers
 * an open modal layer, as Menu's embedded dialogs do in the app. */
function DialogHarness({ onClose }: { onClose: () => void }) {
  const dialog = useDialog({ open: true, onClose })
  return <div {...dialog}>dialog</div>
}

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

  it('leaves taps uncaptured so clicks land on the close control and child buttons', () => {
    const onDismiss = vi.fn()
    const actionClick = vi.fn()
    render(
      <Toast onDismiss={onDismiss}>
        saved
        <button type="button" onClick={actionClick}>
          Learn more
        </button>
      </Toast>,
    )
    const toast = screen.getByRole('status')

    // A tap: pointerdown with no engaged move. Capturing here would make a
    // real browser retarget the clicks below to the toast root.
    fireEvent.pointerDown(toast, { clientX: 0, clientY: 0, pointerId: 1 })

    fireEvent.click(screen.getByRole('button', { name: 'Learn more' }))
    expect(actionClick).toHaveBeenCalledTimes(1)
    expect(onDismiss).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('keeps a drifted tap a tap: sub-floor drift clicks its controls with no drag visuals', () => {
    const onDismiss = vi.fn()
    const onSwipeStart = vi.fn()
    const onSwipeCancel = vi.fn()
    const actionClick = vi.fn()
    render(
      <Toast onDismiss={onDismiss} onSwipeStart={onSwipeStart} onSwipeCancel={onSwipeCancel}>
        saved
        <button type="button" onClick={actionClick}>
          Learn more
        </button>
      </Toast>,
    )
    const toast = screen.getByRole('status')

    // A tap drifting 3px horizontally stays below the engagement floor: no
    // drag visuals, no swipe callbacks, and its clicks reach the pressed
    // controls rather than being retargeted to the toast root.
    fireEvent.pointerDown(toast, { clientX: 0, clientY: 0, pointerId: 1 })
    fireEvent.pointerMove(toast, { clientX: 3, clientY: 0, pointerId: 1 })
    fireEvent.pointerUp(toast, { pointerId: 1 })

    expect(toast.style.translate).toBe('')
    expect(onSwipeStart).not.toHaveBeenCalled()
    expect(onSwipeCancel).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Learn more' }))
    expect(actionClick).toHaveBeenCalledTimes(1)
    expect(onDismiss).not.toHaveBeenCalled()

    fireEvent.click(screen.getByRole('button', { name: 'Dismiss notification' }))
    expect(onDismiss).toHaveBeenCalledTimes(1)
  })

  it('defers Escape to an open dialog layer and lets the dialog consume the key', () => {
    const onDismiss = vi.fn()
    const dialogClose = vi.fn()
    const deselectShortcut = vi.fn()
    document.addEventListener('keydown', deselectShortcut)
    render(
      <>
        <Toast onDismiss={onDismiss}>saved</Toast>
        <DialogHarness onClose={dialogClose} />
      </>,
    )

    fireEvent.keyDown(document.body, { key: 'Escape' })

    expect(onDismiss).not.toHaveBeenCalled()
    expect(dialogClose).toHaveBeenCalledTimes(1)
    // The key was not consumed: bubble-phase document handlers still ran.
    expect(deselectShortcut).toHaveBeenCalledTimes(1)

    document.removeEventListener('keydown', deselectShortcut)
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

describe('Toast Escape coordination across multiple dismissible layers', () => {
  /** Host like Game/Header: each dismissal unmounts its toast, popping the
   * coordinator entry, so the previous layer becomes the top. */
  function DualToastHarness({ onDismiss }: { onDismiss: (id: string) => void }) {
    const [toasts, setToasts] = useState(['older', 'newer'])
    return (
      <>
        {toasts.map((id) => (
          <Toast
            key={id}
            onDismiss={() => {
              onDismiss(id)
              setToasts((prev) => prev.filter((t) => t !== id))
            }}
          >
            {id}
          </Toast>
        ))}
      </>
    )
  }

  it('dismisses only the most recently mounted toast per Escape press and suppresses bubble-phase handlers', () => {
    const onDismiss = vi.fn()
    const deselectShortcut = vi.fn()
    document.addEventListener('keydown', deselectShortcut)
    render(<DualToastHarness onDismiss={onDismiss} />)

    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onDismiss).toHaveBeenCalledWith('newer')
    expect(onDismiss).not.toHaveBeenCalledWith('older')
    // The dismissal unmounted the newest layer; the older one remains.
    expect(screen.queryByText('newer')).not.toBeInTheDocument()
    expect(screen.getByText('older')).toBeInTheDocument()
    // The key was consumed by the coordinator: no bubble-phase handler ran.
    expect(deselectShortcut).not.toHaveBeenCalled()

    // The second press reaches the remaining (now topmost) instance.
    fireEvent.keyDown(document.body, { key: 'Escape' })
    expect(onDismiss).toHaveBeenCalledWith('older')
    expect(screen.queryByText('older')).not.toBeInTheDocument()

    document.removeEventListener('keydown', deselectShortcut)
  })

  it('gives a freshly mounted toast the top after older toasts unmount: no leaked stack entries', () => {
    const firstDismiss = vi.fn()
    const first = render(<Toast onDismiss={firstDismiss}>first</Toast>)
    first.unmount()

    const secondDismiss = vi.fn()
    render(<Toast onDismiss={secondDismiss}>second</Toast>)

    fireEvent.keyDown(document.body, { key: 'Escape' })

    expect(secondDismiss).toHaveBeenCalledTimes(1)
    expect(firstDismiss).not.toHaveBeenCalled()
  })

  it('keeps the non-top toast close control and swipe affordances working directly', () => {
    const dismissOlder = vi.fn()
    const dismissNewer = vi.fn()
    render(
      <>
        <Toast onDismiss={dismissOlder}>older</Toast>
        <Toast onDismiss={dismissNewer}>newer</Toast>
      </>,
    )

    // The coordinator gates only the document Escape listener; pointer and
    // click affordances bypass it, so the older layer stays dismissible by
    // direct interaction.
    const olderToast = screen.getByText('older').closest('div')!
    fireEvent.pointerDown(olderToast, { clientX: 0, clientY: 0, pointerId: 1 })
    fireEvent.pointerMove(olderToast, { clientX: 80, clientY: 0, pointerId: 1 })
    expect(dismissOlder).toHaveBeenCalledTimes(1)

    fireEvent.click(screen.getByText('newer').closest('div')!.querySelector('button')!)
    expect(dismissNewer).toHaveBeenCalledTimes(1)
  })

  it('defers Escape to an open dialog layer even with two toasts mounted', () => {
    const onDismiss = vi.fn()
    const dialogClose = vi.fn()
    render(
      <>
        <DualToastHarness onDismiss={onDismiss} />
        <DialogHarness onClose={dialogClose} />
      </>,
    )

    fireEvent.keyDown(document.body, { key: 'Escape' })

    expect(dialogClose).toHaveBeenCalledTimes(1)
    expect(onDismiss).not.toHaveBeenCalled()
  })
})
