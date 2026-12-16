import { useEffect } from 'react'
import { type ReactNode } from 'react'
import { XMarkIcon } from '@heroicons/react/24/outline'
import { useSwipeToDismiss } from '../hooks/useSwipeToDismiss'
import { hasOpenDialogs } from '../hooks/useDialog'

interface ToastProps {
  children: ReactNode
  // role="status" -> aria-live="polite" (non-critical info).
  // role="alert"  -> aria-live="assertive" (errors requiring attention).
  role?: 'status' | 'alert'
  className?: string
  /** Manual dismissal (swipe past threshold, close control, Escape). When
   * absent the toast renders exactly as before: no gesture handlers, no close
   * control, no listeners. */
  onDismiss?: () => void
  /** The swipe just engaged: cancel the auto-clear so the toast cannot
   * unmount under an active pointer. */
  onSwipeStart?: () => void
  /** The swipe aborted below the threshold: re-arm the auto-clear. */
  onSwipeCancel?: () => void
}

const noop = () => {}

export function Toast({
  children,
  role = 'status',
  className = '',
  onDismiss,
  onSwipeStart,
  onSwipeCancel,
}: ToastProps) {
  const dismissible = onDismiss !== undefined
  const { drag, pointerHandlers } = useSwipeToDismiss({
    onDismiss: onDismiss ?? noop,
    onSwipeStart,
    onSwipeCancel,
  })

  // Capture phase so Escape is consumed before the bubble-phase document
  // handlers (the deselect shortcut, menus, dialogs) act on it: dismissing
  // the toast must not also wipe the hint highlight underneath it. A dialog
  // layer sits above the toast, though, and owns the key: decline there so
  // the visible dialog closes before an invisible toast does.
  useEffect(() => {
    if (!onDismiss) return
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (hasOpenDialogs()) return
      event.stopPropagation()
      event.preventDefault()
      onDismiss()
    }
    document.addEventListener('keydown', handleKeyDown, true)
    return () => {
      document.removeEventListener('keydown', handleKeyDown, true)
    }
  }, [onDismiss])

  // The swipe offset composes with the centering offset through the inline
  // translate property: the Tailwind v4 -translate-x-1/2 class compiles to
  // `translate: var(--tw-translate-x) var(--tw-translate-y)`, so a transform
  // here would stack on top of it and double the offset. The class-based
  // transition (transition-transform duration-150) animates the snap-back;
  // it is disabled inline while dragging so the toast follows the finger.
  const swipeStyle = dismissible
    ? {
        touchAction: 'pan-y',
        ...(drag.isDragging ? { translate: `calc(-50% + ${drag.dx}px)`, transition: 'none' } : {}),
      }
    : undefined

  return (
    <div
      role={role}
      aria-live={role === 'alert' ? 'assertive' : 'polite'}
      className={dismissible ? `${className} transition-transform duration-150` : className}
      style={swipeStyle}
      {...(dismissible ? pointerHandlers : {})}
    >
      {children}
      {dismissible && (
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={onDismiss}
          className="shrink-0 rounded p-0.5 opacity-80 hover:opacity-100"
        >
          <XMarkIcon className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  )
}
