// Shared constants for application
// Grid constants are imported from generated Go source
// Frontend-specific constants are defined below

// =============================================================================
// AUTO-GENERATED GRID CONSTANTS (from Go)
// =============================================================================
import {
  BOARD_SIZE,
  SUBGRID_SIZE,
  TOTAL_CELLS,
  MIN_GIVENS,
  DIFFICULTY_EASY,
  DIFFICULTY_MEDIUM,
  DIFFICULTY_HARD,
  DIFFICULTY_EXTREME,
  DIFFICULTY_IMPOSSIBLE,
  TIER_SIMPLE,
  TIER_MEDIUM,
  TIER_HARD,
  TIER_EXTREME,
  ACTION_ASSIGN,
  ACTION_ELIMINATE,
  ACTION_CONTRADICTION,
  ACTION_CANDIDATE,
  STATUS_COMPLETED,
  STATUS_STALLED,
  STATUS_MAX_STEPS_REACHED,
} from './constants-generated'

// Re-export for backward compatibility
export {
  BOARD_SIZE,
  SUBGRID_SIZE,
  TOTAL_CELLS,
  MIN_GIVENS,
  DIFFICULTY_EASY,
  DIFFICULTY_MEDIUM,
  DIFFICULTY_HARD,
  DIFFICULTY_EXTREME,
  DIFFICULTY_IMPOSSIBLE,
  TIER_SIMPLE,
  TIER_MEDIUM,
  TIER_HARD,
  TIER_EXTREME,
  ACTION_ASSIGN,
  ACTION_ELIMINATE,
  ACTION_CONTRADICTION,
  ACTION_CANDIDATE,
  STATUS_COMPLETED,
  STATUS_STALLED,
  STATUS_MAX_STEPS_REACHED,
}

// =============================================================================
// FRONTEND-SPECIFIC CONSTANTS
// =============================================================================
export const MIN_DIGIT = 1
export const MAX_DIGIT = BOARD_SIZE // Digits 1-9 for 9x9 board

// =============================================================================
// TIMING CONSTANTS (milliseconds)
// =============================================================================
export const PLAY_DELAY = 25
export const TIMER_UPDATE_INTERVAL = 1000 // Reduced from 100ms to 1000ms for battery savings
export const TOAST_DURATION_SUCCESS = 2000
export const TOAST_DURATION_INFO = 3000
export const TOAST_DURATION_ERROR = 4000
export const TOAST_DURATION_FIX_ERROR = 2000
export const TOAST_DURATION_STATUS = 2000

/** The toast message types the Game page's validationMessage carries. */
export type ToastType = 'success' | 'error' | 'info'

const TOAST_TYPE_DURATIONS: Record<ToastType, number> = {
  success: TOAST_DURATION_SUCCESS,
  error: TOAST_DURATION_ERROR,
  info: TOAST_DURATION_INFO,
}

/**
 * Full auto-clear duration for a toast type, used when an aborted swipe
 * re-arms the toast's clear timer (remaining-time bookkeeping does not
 * exist, so the aborted toast gets a fresh full window).
 *
 * @param type - the toast message type
 * @returns the named duration constant for that type, in milliseconds
 */
export function durationForToastType(type: ToastType): number {
  return TOAST_TYPE_DURATIONS[type]
}
export const ERROR_FIX_RESUME_DELAY = 500 // Delay before resuming solve after error fix (shorter than toast)
export const HISTORY_SCROLL_DELAY = 50
export const ANIMATION_STEP_INTERVAL = 2500 // Animation step duration for technique diagrams

// Auto-solve timing
export const AUTO_SOLVE_MAX_TIME = 15000 // Maximum time for auto-solve operations
export const AUTO_SOLVE_STEP_DELAY = 100 // Delay between auto-solve polling steps

// Background/battery management timing
export const EXTENDED_PAUSE_DELAY = 15000 // Suspend all operations after 15 seconds hidden

// =============================================================================
// TIME CONVERSION
// =============================================================================
export const MS_PER_SECOND = 1000
export const SECONDS_PER_MINUTE = 60
export const SECONDS_PER_HOUR = 3600

// =============================================================================
// STORAGE KEYS
// =============================================================================
export const STORAGE_KEYS = {
  SCORES: 'sudoku_scores',
  PREFERENCES: 'sudoku_preferences',
  LAST_DAILY_DIFFICULTY: 'lastDailyDifficulty',
  COLOR_THEME: 'colorTheme',
  MODE: 'mode',
  FONT_SIZE: 'fontSize',
  DEVICE_ID: 'deviceId',
  CUSTOM_PUZZLE_PREFIX: 'custom_puzzle_',
  GAME_STATE_PREFIX: 'sudoku_game_',
  ONBOARDING_COMPLETE: 'sudoku_onboarding_complete',
  DAILY_COMPLETIONS: 'sudoku_daily_completions',
  DAILY_STREAK: 'sudoku_daily_streak',
  DAILY_PROMPT_LAST_SHOWN: 'sudoku_daily_prompt_last_shown',
  SKIP_IN_PROGRESS_CHECK: 'skip_in_progress_check',
} as const

// =============================================================================
// SCORES
// =============================================================================
export const MAX_STORED_SCORES = 100

// =============================================================================
// MEMORY MANAGEMENT
// =============================================================================
export const MAX_MOVE_HISTORY = 500 // Maximum moves to keep in history (prevents unbounded memory growth)

// =============================================================================
// UI CONSTANTS
// =============================================================================
export const MAX_HISTORY_BADGE_COUNT = 99

// Horizontal swipe distance (px) past which a dismissible toast dismisses, in
// either direction. Roughly a third of the 336px toast on a Pixel 5 viewport:
// above tap jitter, within short-flick range.
export const SWIPE_DISMISS_THRESHOLD_PX = 56

// Horizontal distance (px) from the pointerdown origin at which the swipe
// gesture engages, measured cumulatively across moves in either direction.
// Sits above the 2 to 3px band a drifting touch tap jitters, so jittered
// taps stay taps whose clicks land on their real targets, and is small
// against the 56px dismiss threshold.
export const ENGAGE_SLOP_PX = 8

// =============================================================================
// DIFFICULTIES & TIERS
// =============================================================================
export const TIERS = ['Simple', 'Medium', 'Hard', 'NotImplemented'] as const
export type Tier = (typeof TIERS)[number]

export const DIFFICULTIES = [
  DIFFICULTY_EASY,
  DIFFICULTY_MEDIUM,
  DIFFICULTY_HARD,
  DIFFICULTY_EXTREME,
  DIFFICULTY_IMPOSSIBLE,
] as const
export type Difficulty = (typeof DIFFICULTIES)[number]

// Shared Tailwind badge class strings grouped by hue. Centralizing them keeps
// the tier/technique color tables free of repeated multi-class literals.
const BADGE = {
  green: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  yellow: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200',
  red: 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200',
  orange: 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200',
  purple: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
  pink: 'bg-pink-100 text-pink-800 dark:bg-pink-900 dark:text-pink-200',
  indigo: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200',
} as const

// Tier colors for technique badges
export const TIER_COLORS: Record<string, string> = {
  simple: BADGE.green,
  medium: BADGE.yellow,
  hard: BADGE.red,
  auto: 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200',
  notimplemented: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
}

// Technique-specific colors for history view (more granular than tier)
export const TECHNIQUE_COLORS: Record<string, string> = {
  'Naked Single': BADGE.green,
  'Hidden Single': BADGE.green,
  'Pointing Pair': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  'Box-Line Reduction': 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
  'Naked Pair': BADGE.yellow,
  'Hidden Pair': BADGE.yellow,
  'Naked Triple': BADGE.orange,
  'Hidden Triple': BADGE.orange,
  'Naked Quad': BADGE.orange,
  'Hidden Quad': BADGE.orange,
  'X-Wing': BADGE.purple,
  Swordfish: BADGE.purple,
  Jellyfish: BADGE.purple,
  'XY-Wing': BADGE.pink,
  'W-Wing': BADGE.pink,
  'Simple Coloring': BADGE.indigo,
  Skyscraper: BADGE.indigo,
  'X-Chain': BADGE.indigo,
  'XY-Chain': BADGE.indigo,
  'Unique Rectangle': BADGE.red,
  BUG: BADGE.red,
  'Finned X-Wing': BADGE.purple,
  'Empty Rectangle': BADGE.indigo,
}

export function getTierColor(tier: string): string {
  return TIER_COLORS[tier.toLowerCase()] ?? TIER_COLORS['auto'] ?? ''
}

export function getTechniqueColor(technique: string): string {
  return (
    TECHNIQUE_COLORS[technique] || 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200'
  )
}

// =============================================================================
// NAVIGATION UTILITIES
// =============================================================================
export function generatePuzzleSeed(): string {
  return `P${Date.now()}`
}

export function createGameRoute(difficulty: string): string {
  return `/${generatePuzzleSeed()}?d=${difficulty}`
}

// =============================================================================
// MENU CONFIGURATION
// =============================================================================
import type { ColorTheme } from './ThemeContext'
import type { AutoSolveSpeed } from './preferences'

// Auto-solve speed options with SVG icon paths
export const SPEED_OPTIONS: {
  speed: AutoSolveSpeed
  iconPaths: string[]
  hasRect?: boolean
  label: string
}[] = [
  { speed: 'step', iconPaths: ['M6 4h4v16H6zM14 4h4v16h-4z'], label: 'Step' },
  { speed: 'slow', iconPaths: ['M8 5v14l11-7z'], label: '1x' },
  { speed: 'normal', iconPaths: ['M4 5v14l8-7z', 'M12 5v14l8-7z'], label: '2x' },
  { speed: 'fast', iconPaths: ['M2 5v14l6-7z', 'M9 5v14l6-7z', 'M16 5v14l6-7z'], label: '3x' },
  {
    speed: 'instant',
    iconPaths: ['M2 5v14l5-7z', 'M8 5v14l5-7z', 'M14 5v14l5-7z'],
    hasRect: true,
    label: 'Skip',
  },
]

// Color theme options - open-source community themes
export const COLOR_THEMES: { key: ColorTheme; color: string; label: string }[] = [
  { key: 'tokyonight', color: 'bg-[#7aa2f7]', label: 'Tokyo Night' },
  { key: 'dracula', color: 'bg-[#bd93f9]', label: 'Dracula' },
  { key: 'nord', color: 'bg-[#88c0d0]', label: 'Nord' },
  { key: 'catppuccin', color: 'bg-[#cba6f7]', label: 'Catppuccin' },
  { key: 'gruvbox', color: 'bg-[#fabd2f]', label: 'Gruvbox' },
  { key: 'rosepine', color: 'bg-[#ebbcba]', label: 'Rosé Pine' },
  { key: 'solarized', color: 'bg-[#2aa198]', label: 'Solarized' },
  { key: 'onedark', color: 'bg-[#61afef]', label: 'One Dark' },
]
