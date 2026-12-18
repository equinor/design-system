import type { HTMLAttributes, ReactNode } from 'react'

export type BannerTone = 'info' | 'warning' | 'danger' | 'success'

export type BannerActionsLayout = 'inline' | 'stacked'

export type BannerProps = {
  /** Tone of the message. Sets the colours and the icon, which Banner adds itself.
   * @default 'info'
   */
  tone?: BannerTone
  /**
   * ARIA role. Use `'alert'` for urgent messages that require immediate attention.
   * @default 'status'
   */
  role?: HTMLAttributes<HTMLDivElement>['role']
  /**
   * Shows a close button and is called when it is clicked. Banner does not
   * hide itself, so remove it in your code.
   */
  onDismiss?: () => void
  /**
   * Accessible name of the close button. Override for localisation.
   * @default 'Dismiss'
   */
  dismissLabel?: string
  /** The banner content, built from `Banner.Message` and `Banner.Actions`. */
  children: ReactNode
} & HTMLAttributes<HTMLDivElement>

export type BannerMessageProps = {
  /** The message text. */
  children: ReactNode
} & HTMLAttributes<HTMLParagraphElement>

export type BannerActionsProps = {
  /**
   * How the actions sit relative to the message. `inline` puts them beside
   * the message and `stacked` puts them under it.
   * @default 'inline'
   */
  layout?: BannerActionsLayout
  /** The buttons or links the user can respond to the message with. */
  children: ReactNode
} & HTMLAttributes<HTMLDivElement>
