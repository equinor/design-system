import { createRef } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'jest-axe'
import {
  check_circle_outlined,
  error_outlined,
  info_circle,
  warning_outlined,
} from '@equinor/eds-icons'
import { Banner } from '.'

describe('Banner (next)', () => {
  describe('Rendering', () => {
    it('renders with message', () => {
      render(
        <Banner>
          <Banner.Message>Hello</Banner.Message>
        </Banner>,
      )
      expect(screen.getByText('Hello')).toBeInTheDocument()
    })

    it('renders with actions', () => {
      render(
        <Banner>
          <Banner.Message>With actions</Banner.Message>
          <Banner.Actions>
            <button>Ok</button>
          </Banner.Actions>
        </Banner>,
      )
      expect(screen.getByRole('button', { name: 'Ok' })).toBeInTheDocument()
    })

    it('renders with all sub-components', () => {
      render(
        <Banner onDismiss={() => {}}>
          <Banner.Message>Full banner</Banner.Message>
          <Banner.Actions>
            <button>Action</button>
          </Banner.Actions>
        </Banner>,
      )
      expect(screen.getByText('Full banner')).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Action' })).toBeInTheDocument()
    })

    it('keeps the message and the actions together, apart from the close button', () => {
      render(
        <Banner onDismiss={() => {}}>
          <Banner.Message>Grouped</Banner.Message>
          <Banner.Actions data-testid="actions">
            <button>Ok</button>
          </Banner.Actions>
        </Banner>,
      )
      // eslint-disable-next-line testing-library/no-node-access
      const content = screen.getByText('Grouped').parentElement
      expect(content).toContainElement(screen.getByTestId('actions'))
      expect(content).not.toContainElement(
        screen.getByRole('button', { name: 'Dismiss' }),
      )
    })
  })

  describe('Tones', () => {
    it('defaults to info tone', () => {
      render(
        <Banner>
          <Banner.Message>Info</Banner.Message>
        </Banner>,
      )
      expect(screen.getByRole('status')).toHaveAttribute('data-tone', 'info')
    })

    it('supports warning tone', () => {
      render(
        <Banner tone="warning">
          <Banner.Message>Warning</Banner.Message>
        </Banner>,
      )
      expect(screen.getByRole('status')).toHaveAttribute('data-tone', 'warning')
    })

    it('supports danger tone', () => {
      render(
        <Banner tone="danger">
          <Banner.Message>Danger</Banner.Message>
        </Banner>,
      )
      expect(screen.getByRole('status')).toHaveAttribute('data-tone', 'danger')
    })

    it('supports success tone', () => {
      render(
        <Banner tone="success">
          <Banner.Message>Success</Banner.Message>
        </Banner>,
      )
      expect(screen.getByRole('status')).toHaveAttribute('data-tone', 'success')
    })
  })

  describe('Icon', () => {
    it.each([
      ['info', info_circle],
      ['success', check_circle_outlined],
      ['warning', warning_outlined],
      ['danger', error_outlined],
    ] as const)('shows the %s icon for the tone', (tone, icon) => {
      render(
        <Banner tone={tone}>
          <Banner.Message>Message</Banner.Message>
        </Banner>,
      )
      // eslint-disable-next-line testing-library/no-node-access
      const path = screen.getByTestId('eds-icon').querySelector('path')
      expect(path).toHaveAttribute('d', icon.svgPathData)
    })

    it('hides the icon from assistive technology', () => {
      render(
        <Banner>
          <Banner.Message>Message</Banner.Message>
        </Banner>,
      )
      // eslint-disable-next-line testing-library/no-node-access
      expect(screen.getByTestId('eds-icon').closest('.icon')).toHaveAttribute(
        'aria-hidden',
        'true',
      )
    })
  })

  describe('Actions layout', () => {
    it('defaults to inline layout', () => {
      render(
        <Banner>
          <Banner.Message>Test</Banner.Message>
          <Banner.Actions data-testid="actions">
            <button>Ok</button>
          </Banner.Actions>
        </Banner>,
      )
      expect(screen.getByTestId('actions')).toHaveAttribute(
        'data-layout',
        'inline',
      )
    })

    it('supports stacked layout', () => {
      render(
        <Banner>
          <Banner.Message>Test</Banner.Message>
          <Banner.Actions layout="stacked" data-testid="actions">
            <button>Ok</button>
          </Banner.Actions>
        </Banner>,
      )
      expect(screen.getByTestId('actions')).toHaveAttribute(
        'data-layout',
        'stacked',
      )
    })
  })

  describe('Accessibility', () => {
    it('has role="status" by default', () => {
      render(
        <Banner>
          <Banner.Message>Status</Banner.Message>
        </Banner>,
      )
      expect(screen.getByRole('status')).toBeInTheDocument()
    })

    it('allows role to be overridden to alert', () => {
      render(
        <Banner role="alert">
          <Banner.Message>Alert</Banner.Message>
        </Banner>,
      )
      expect(screen.getByRole('alert')).toBeInTheDocument()
    })

    it('passes axe accessibility test', async () => {
      const { container } = render(
        <Banner>
          <Banner.Message>Accessible banner</Banner.Message>
        </Banner>,
      )
      expect(await axe(container)).toHaveNoViolations()
    })

    it('passes axe with all sub-components', async () => {
      const { container } = render(
        <Banner tone="warning">
          <Banner.Message>Full accessible banner</Banner.Message>
          <Banner.Actions>
            <button>Ok</button>
          </Banner.Actions>
        </Banner>,
      )
      expect(await axe(container)).toHaveNoViolations()
    })
  })

  describe('Dismiss', () => {
    it('renders dismiss button when onDismiss is provided', () => {
      render(
        <Banner onDismiss={() => {}}>
          <Banner.Message>Dismissible</Banner.Message>
        </Banner>,
      )
      expect(
        screen.getByRole('button', { name: 'Dismiss' }),
      ).toBeInTheDocument()
    })

    it('does not render dismiss button without onDismiss', () => {
      render(
        <Banner>
          <Banner.Message>Not dismissible</Banner.Message>
        </Banner>,
      )
      expect(
        screen.queryByRole('button', { name: 'Dismiss' }),
      ).not.toBeInTheDocument()
    })

    it('calls onDismiss when dismiss button is clicked', async () => {
      const handleDismiss = jest.fn()
      render(
        <Banner onDismiss={handleDismiss}>
          <Banner.Message>Click dismiss</Banner.Message>
        </Banner>,
      )
      await userEvent.click(screen.getByRole('button', { name: 'Dismiss' }))
      expect(handleDismiss).toHaveBeenCalledTimes(1)
    })

    it('names the close button with dismissLabel', () => {
      render(
        <Banner onDismiss={() => {}} dismissLabel="Lukk">
          <Banner.Message>Translated</Banner.Message>
        </Banner>,
      )
      expect(screen.getByRole('button', { name: 'Lukk' })).toBeInTheDocument()
    })

    it('passes axe with dismiss button', async () => {
      const { container } = render(
        <Banner onDismiss={() => {}}>
          <Banner.Message>Accessible dismiss</Banner.Message>
        </Banner>,
      )
      expect(await axe(container)).toHaveNoViolations()
    })
  })

  describe('Props', () => {
    it('forwards ref to root element', () => {
      const ref = createRef<HTMLDivElement>()
      render(
        <Banner ref={ref}>
          <Banner.Message>Ref test</Banner.Message>
        </Banner>,
      )
      expect(ref.current).toBeInstanceOf(HTMLDivElement)
    })

    it('forwards ref to Banner.Message', () => {
      const ref = createRef<HTMLParagraphElement>()
      render(
        <Banner>
          <Banner.Message ref={ref}>Test</Banner.Message>
        </Banner>,
      )
      expect(ref.current).toBeInstanceOf(HTMLParagraphElement)
    })

    it('forwards ref to Banner.Actions', () => {
      const ref = createRef<HTMLDivElement>()
      render(
        <Banner>
          <Banner.Message>Test</Banner.Message>
          <Banner.Actions ref={ref}>
            <button>Ok</button>
          </Banner.Actions>
        </Banner>,
      )
      expect(ref.current).toBeInstanceOf(HTMLDivElement)
    })

    it('merges className on root', () => {
      render(
        <Banner className="custom">
          <Banner.Message>Test</Banner.Message>
        </Banner>,
      )
      const banner = screen.getByRole('status')
      expect(banner).toHaveClass('eds-banner', 'custom')
    })

    it('merges className on Banner.Message', () => {
      render(
        <Banner>
          <Banner.Message className="custom-msg" data-testid="msg">
            Test
          </Banner.Message>
        </Banner>,
      )
      expect(screen.getByTestId('msg')).toHaveClass('message', 'custom-msg')
    })

    it('merges className on Banner.Actions', () => {
      render(
        <Banner>
          <Banner.Message>Test</Banner.Message>
          <Banner.Actions className="custom-actions" data-testid="actions">
            <button>Ok</button>
          </Banner.Actions>
        </Banner>,
      )
      expect(screen.getByTestId('actions')).toHaveClass(
        'actions',
        'custom-actions',
      )
    })

    it('spreads additional props', () => {
      render(
        <Banner data-testid="my-banner">
          <Banner.Message>Test</Banner.Message>
        </Banner>,
      )
      expect(screen.getByTestId('my-banner')).toBeInTheDocument()
    })
  })
})
