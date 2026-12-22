import { forwardRef } from 'react'
import {
  check_circle_outlined,
  close,
  error_outlined,
  info_circle,
  warning_outlined,
} from '@equinor/eds-icons'
import { Button } from '../Button'
import { Icon } from '../Icon'
import type {
  BannerProps,
  BannerTone,
  BannerMessageProps,
  BannerActionsProps,
} from './Banner.types'

/* The icon of each tone, as in Figma. It is fixed: the tone decides it. */
const toneIcons = {
  info: info_circle,
  success: check_circle_outlined,
  warning: warning_outlined,
  danger: error_outlined,
} satisfies Record<BannerTone, unknown>

const BannerMessage = forwardRef<HTMLParagraphElement, BannerMessageProps>(
  function BannerMessage({ className, children, ...rest }, ref) {
    return (
      <p
        ref={ref}
        className={['message', className].filter(Boolean).join(' ')}
        {...rest}
      >
        {children}
      </p>
    )
  },
)

const BannerActions = forwardRef<HTMLDivElement, BannerActionsProps>(
  function BannerActions(
    { layout = 'inline', className, children, ...rest },
    ref,
  ) {
    return (
      <div
        ref={ref}
        className={['actions', className].filter(Boolean).join(' ')}
        data-layout={layout}
        {...rest}
      >
        {children}
      </div>
    )
  },
)

const BannerComponent = forwardRef<HTMLDivElement, BannerProps>(function Banner(
  {
    tone = 'info',
    role = 'status',
    onDismiss,
    dismissLabel = 'Dismiss',
    className,
    children,
    ...rest
  },
  ref,
) {
  return (
    <div
      ref={ref}
      className={['eds-banner', className].filter(Boolean).join(' ')}
      data-tone={tone}
      role={role}
      {...rest}
    >
      {/* Decorative: the message says what the banner means */}
      <span className="icon" aria-hidden="true">
        <Icon data={toneIcons[tone]} />
      </span>
      {/* The message and the actions, as Figma's Container frame */}
      <div className="content">{children}</div>
      {onDismiss && (
        <Button
          variant="ghost"
          icon
          round
          className="dismiss"
          aria-label={dismissLabel}
          onClick={onDismiss}
        >
          <Icon data={close} />
        </Button>
      )}
    </div>
  )
})

BannerMessage.displayName = 'Banner.Message'
BannerActions.displayName = 'Banner.Actions'
BannerComponent.displayName = 'Banner'

type CompoundBanner = typeof BannerComponent & {
  Message: typeof BannerMessage
  Actions: typeof BannerActions
}

export const Banner = BannerComponent as CompoundBanner

Banner.Message = BannerMessage
Banner.Actions = BannerActions
