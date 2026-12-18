import { render, screen, fireEvent, waitFor, act } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, it, expect, vi, beforeEach } from 'vitest'
import Header from './Header'
import { ThemeProvider } from '../lib/ThemeContext'
import { installVisibleDocumentWithFakeTimers } from '../test-utils'
import { COPY_TOAST_DURATION } from '../lib/clipboard'

// Menu pulls in the full settings surface (over a thousand lines) plus the
// router-aware page tree; the toast contract under test only needs its
// onCopyDebugInfo prop, so a stub button exposes it.
vi.mock('./Menu', () => ({
  default: ({ onCopyDebugInfo }: { onCopyDebugInfo: () => void }) => (
    <button type="button" onClick={onCopyDebugInfo}>
      menu copy debug info
    </button>
  ),
}))

const copyToClipboardMock = vi.hoisted(() => vi.fn())

vi.mock('../lib/clipboard', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/clipboard')>()
  return { ...actual, copyToClipboard: copyToClipboardMock }
})

// jsdom does not implement matchMedia; ThemeProvider reads the color-scheme
// query on mount, so it needs this stub (same shape as ThemeContext.test.tsx).
function stubMatchMedia() {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

function renderHeader() {
  return render(
    <MemoryRouter>
      <ThemeProvider>
        <Header />
      </ThemeProvider>
    </MemoryRouter>,
  )
}

async function showCopyToast() {
  fireEvent.click(screen.getByRole('button', { name: 'menu copy debug info' }))
  await waitFor(() => {
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
  // The toast's document-level Escape listener registers in a passive effect,
  // and the fake-timer environment defers passive effect flushes until the
  // next act drain, so drain once here before any document-level interaction.
  await act(async () => {})
}

describe('Header copy-debug toast auto-clear', () => {
  installVisibleDocumentWithFakeTimers()

  beforeEach(() => {
    localStorage.clear()
    stubMatchMedia()
    copyToClipboardMock.mockReset()
    copyToClipboardMock.mockResolvedValue(true)
  })

  it('shows the toast on copy and clears it after the copy toast duration', async () => {
    renderHeader()
    await showCopyToast()
    expect(screen.getByRole('status')).toHaveTextContent('Debug info copied!')

    act(() => {
      vi.advanceTimersByTime(COPY_TOAST_DURATION - 100)
    })
    expect(screen.getByRole('status')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('replaces the pending clearer on a second copy so the newer toast survives to its own schedule', async () => {
    renderHeader()
    await showCopyToast()

    act(() => {
      vi.advanceTimersByTime(500)
    })
    fireEvent.click(screen.getByRole('button', { name: 'menu copy debug info' }))
    await waitFor(() => {
      expect(screen.getByRole('status')).toBeInTheDocument()
    })

    // Past the first copy's original fire time (t=2000): a stale un-replaced
    // clearer would have wiped the newer toast here.
    act(() => {
      vi.advanceTimersByTime(1500)
    })
    expect(screen.getByRole('status')).toBeInTheDocument()

    // The second toast clears on its own full window, exactly once.
    act(() => {
      vi.advanceTimersByTime(400)
    })
    expect(screen.getByRole('status')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('cancels the clear while a swipe is engaged and re-arms the full duration on release below the threshold', async () => {
    renderHeader()
    await showCopyToast()

    act(() => {
      vi.advanceTimersByTime(1500)
    })

    const toast = screen.getByRole('status')
    fireEvent.pointerDown(toast, { clientX: 0, clientY: 0, pointerId: 1 })
    fireEvent.pointerMove(toast, { clientX: 30, clientY: 0, pointerId: 1 })
    fireEvent.pointerUp(toast, { pointerId: 1 })

    expect(screen.getByRole('status')).toBeInTheDocument()

    // Past the original fire time (t=2000): the engaged swipe must have
    // canceled it, so the toast is still mounted.
    act(() => {
      vi.advanceTimersByTime(600)
    })
    expect(screen.getByRole('status')).toBeInTheDocument()

    // The re-armed window fires a full COPY_TOAST_DURATION after release
    // (t=3500), so it is still mounted 100ms before that.
    act(() => {
      vi.advanceTimersByTime(COPY_TOAST_DURATION - 700)
    })
    expect(screen.getByRole('status')).toBeInTheDocument()

    act(() => {
      vi.advanceTimersByTime(200)
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('dismisses immediately when a swipe crosses the threshold and never resurrects', async () => {
    renderHeader()
    await showCopyToast()

    const toast = screen.getByRole('status')
    fireEvent.pointerDown(toast, { clientX: 0, clientY: 0, pointerId: 1 })
    fireEvent.pointerMove(toast, { clientX: 80, clientY: 0, pointerId: 1 })

    await waitFor(() => {
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    act(() => {
      vi.advanceTimersByTime(COPY_TOAST_DURATION + 1000)
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('dismisses on Escape before the auto-clear fires and stays dismissed', async () => {
    renderHeader()
    await showCopyToast()

    act(() => {
      vi.advanceTimersByTime(500)
    })
    fireEvent.keyDown(document.body, { key: 'Escape' })

    await waitFor(() => {
      expect(screen.queryByRole('status')).not.toBeInTheDocument()
    })

    act(() => {
      vi.advanceTimersByTime(COPY_TOAST_DURATION + 1000)
    })
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  it('cancels the pending clearer on unmount so no clear fires afterward', async () => {
    const { unmount } = renderHeader()
    await showCopyToast()

    unmount()

    expect(() =>
      act(() => {
        vi.advanceTimersByTime(COPY_TOAST_DURATION + 1000)
      }),
    ).not.toThrow()
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
