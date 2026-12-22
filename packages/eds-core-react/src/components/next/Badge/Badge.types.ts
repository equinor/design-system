import type { HTMLAttributes, ReactNode } from 'react'

/**
 * Colour tone, set as `data-tone`.
 * - `neutral`: Neutral grey tones (default)
 * - `accent`: Brand colour, for categories
 * - `success`: Positive/confirmation
 * - `info`: Informational
 * - `warning`: Caution/alerts
 * - `danger`: Destructive/error
 */
export type BadgeTone =
  'neutral' | 'accent' | 'success' | 'info' | 'warning' | 'danger'

/**
 * Visual emphasis level.
 * - `low`: Light tinted fill or border (default)
 * - `medium`: Stronger fill or border
 * - `high`: Strongest fill or border, for a badge that has to stand out
 */
export type BadgeEmphasis = 'low' | 'medium' | 'high'

/**
 * Visual style variant.
 * - `solid`: Filled background
 * - `outlined`: Border, with a lighter fill than solid at the same emphasis
 */
export type BadgeVariant = 'solid' | 'outlined'

export type BadgeProps = {
  /**
   * Colour tone.
   * @default 'neutral'
   */
  tone?: BadgeTone
  /**
   * Visual emphasis level.
   * @default 'low'
   */
  emphasis?: BadgeEmphasis
  /**
   * Visual style variant.
   * @default 'solid'
   */
  variant?: BadgeVariant
  /**
   * Badge label text. Icons can go before or after the text; Badge sets
   * their size and colour.
   */
  children?: ReactNode
} & HTMLAttributes<HTMLSpanElement>
