import { useCallback, useEffect, useRef } from 'react'

type VisibilitySetTimeout = (callback: () => void, delay: number) => () => void

/**
 * Schedules a single replaceable toast-clear timeout.
 *
 * Each call cancels any still-pending clearer from the previous call so a
 * stale auto-clear can never fire and wipe a newer toast. The clearer is also
 * canceled on unmount. Visibility awareness (cancel on tab hide) is inherited
 * from the injected `visibilitySetTimeout`, which comes from
 * `useVisibilityAwareTimeout` so the host keeps a single visibility-hook
 * instance.
 *
 * @param visibilitySetTimeout - the visibility-aware setTimeout to layer on
 * @returns scheduleToastClear(delay, onClear) - schedules `onClear` after
 *   `delay`, replacing any prior pending clearer
 * @returns cancelToastClear() - cancels the still-pending clearer, if any,
 *   without scheduling a replacement (used by manual toast dismissal so no
 *   stale auto-clear fires afterward)
 */
export function useToastClearTimer(visibilitySetTimeout: VisibilitySetTimeout) {
  const cancelRef = useRef<(() => void) | null>(null)

  const cancelToastClear = useCallback(() => {
    if (cancelRef.current) {
      cancelRef.current()
      cancelRef.current = null
    }
  }, [])

  const scheduleToastClear = useCallback(
    (delay: number, onClear: () => void) => {
      // Cancel any still-pending clearer so a stale auto-clear from an older
      // toast cannot fire and wipe the newer one.
      cancelToastClear()
      cancelRef.current = visibilitySetTimeout(() => {
        cancelRef.current = null
        onClear()
      }, delay)
    },
    [visibilitySetTimeout, cancelToastClear],
  )

  useEffect(
    () => {
      return () => {
        if (cancelRef.current) {
          cancelRef.current()
          cancelRef.current = null
        }
      }
    },
    /* Stryker disable next-line ArrayDeclaration: the only generated replacement is ["Stryker was here"], a constant; the cleanup captures only the stable timer ref, so any deps content is observationally identical across renders */ [],
  )

  return { scheduleToastClear, cancelToastClear }
}
