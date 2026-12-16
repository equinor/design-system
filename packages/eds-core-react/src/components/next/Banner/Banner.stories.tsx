import { useState } from 'react'
import type { Meta, StoryFn } from '@storybook/react-vite'
import { Banner } from '.'
import { Button } from '../Button'
import { Link } from '../Link'
import { ExampleLabel } from './../../../../.storybook/components'
import page from './Banner.docs.mdx'

const meta: Meta<typeof Banner> = {
  title: 'Beta/Feedback/Banner',
  component: Banner,
  tags: ['beta'],
  decorators: [
    (Story) => (
      <div style={{ maxWidth: '640px', margin: '0 auto' }}>
        <Story />
      </div>
    ),
  ],
  parameters: {
    docs: {
      page,
      source: {
        excludeDecorators: true,
      },
    },
  },
  argTypes: {
    tone: {
      control: 'select',
      options: ['info', 'success', 'warning', 'danger'],
    },
  },
  args: {
    tone: 'info',
  },
}

export default meta

export const Introduction: StoryFn<typeof Banner> = (args) => (
  <Banner {...args}>
    <Banner.Message>
      Please make sure this banner is used correctly when used in a manner to
      inform, warn or advice users.
    </Banner.Message>
  </Banner>
)

export const Overview: StoryFn<typeof Banner> = () => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--eds-spacing-md)',
    }}
  >
    <Banner>
      <Banner.Message>Your changes have been saved.</Banner.Message>
    </Banner>
    <Banner tone="warning">
      <Banner.Message>Your session ends in 5 minutes.</Banner.Message>
      <Banner.Actions>
        <Button>Stay signed in</Button>
      </Banner.Actions>
    </Banner>
  </div>
)

export const WithActions: StoryFn<typeof Banner> = () => (
  <Banner>
    <Banner.Message>
      Please make sure this banner is used correctly when used in a manner to
      inform, warn or advice users.
    </Banner.Message>
    <Banner.Actions>
      <Button>Action</Button>
    </Banner.Actions>
  </Banner>
)
WithActions.parameters = {
  docs: {
    description: {
      story:
        'Put buttons in `Banner.Actions`. By default they sit beside the message.',
    },
  },
}

export const ActionsStacked: StoryFn<typeof Banner> = () => (
  <Banner>
    <Banner.Message>
      Please make sure this banner is used correctly when used in a manner to
      inform, warn or advice users.
    </Banner.Message>
    <Banner.Actions layout="stacked">
      <Button>Ok</Button>
      <Button variant="secondary">Cancel</Button>
    </Banner.Actions>
  </Banner>
)
ActionsStacked.parameters = {
  docs: {
    description: {
      story:
        'Set `layout="stacked"` on `Banner.Actions` to put the actions under the message.',
    },
  },
}

export const WithLink: StoryFn<typeof Banner> = () => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--eds-spacing-md)',
    }}
  >
    <Banner>
      <Banner.Message>
        Please make sure this banner is used correctly when used in a manner to
        inform, warn or advice users.
      </Banner.Message>
      <Banner.Actions>
        <Link href="https://eds.equinor.com" variant="standalone">
          Link
        </Link>
      </Banner.Actions>
    </Banner>
    <Banner>
      <Banner.Message>
        Please make sure this banner is used correctly when used in a manner to
        inform, warn or advice users.
      </Banner.Message>
      <Banner.Actions layout="stacked">
        <Link href="https://eds.equinor.com" variant="standalone">
          Link
        </Link>
      </Banner.Actions>
    </Banner>
  </div>
)
WithLink.parameters = {
  docs: {
    description: {
      story:
        'A link in `Banner.Actions` works like a button. It sits beside the message by default, or under it with `layout="stacked"`.',
    },
  },
}

export const Dismissible: StoryFn<typeof Banner> = () => {
  const [visible, setVisible] = useState(true)

  if (!visible) {
    return <Button onClick={() => setVisible(true)}>Show banner</Button>
  }

  return (
    <Banner onDismiss={() => setVisible(false)}>
      <Banner.Message>
        Please make sure this banner is used correctly when used in a manner to
        inform, warn or advice users.
      </Banner.Message>
    </Banner>
  )
}
Dismissible.parameters = {
  docs: {
    description: {
      story:
        'Pass `onDismiss` to show a close button. Banner only calls it, so your code removes the banner, as this example does with state.',
    },
  },
}

export const DismissibleWithActions: StoryFn<typeof Banner> = () => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--eds-spacing-md)',
    }}
  >
    <Banner tone="warning" onDismiss={() => {}}>
      <Banner.Message>
        Please make sure this banner is used correctly when used in a manner to
        inform, warn or advice users.
      </Banner.Message>
      <Banner.Actions>
        <Link href="https://eds.equinor.com" variant="standalone">
          Link
        </Link>
      </Banner.Actions>
    </Banner>
    <Banner tone="warning" onDismiss={() => {}}>
      <Banner.Message>
        Please make sure this banner is used correctly when used in a manner to
        inform, warn or advice users.
      </Banner.Message>
      <Banner.Actions layout="stacked">
        <Button>Ok</Button>
        <Button variant="secondary">Cancel</Button>
      </Banner.Actions>
    </Banner>
  </div>
)
DismissibleWithActions.parameters = {
  docs: {
    description: {
      story:
        'The close button works with any actions and layout. It stays in the top right corner, and the message and actions keep clear of it.',
    },
  },
}

export const Density: StoryFn<typeof Banner> = () => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--eds-spacing-xl)',
    }}
  >
    {(['compact', 'comfortable', 'relaxed'] as const).map((density) => (
      <div key={density} data-density={density}>
        <ExampleLabel>
          {density.charAt(0).toUpperCase() + density.slice(1)}
        </ExampleLabel>
        <Banner onDismiss={() => {}}>
          <Banner.Message>
            Please make sure this banner is used correctly when used in a manner
            to inform, warn or advice users.
          </Banner.Message>
          <Banner.Actions>
            <Button>Ok</Button>
            <Button variant="secondary">Cancel</Button>
          </Banner.Actions>
        </Banner>
      </div>
    ))}
  </div>
)
Density.parameters = {
  docs: {
    description: {
      story:
        'Set `data-density` on a parent element to change the padding, the gaps, the text, the icon and the close button. The default is comfortable.',
    },
  },
}

export const AllVariants: StoryFn<typeof Banner> = () => {
  const actionVariants = [
    { label: 'No actions' },
    {
      label: 'Buttons',
      layout: 'inline',
      actions: (
        <>
          <Button>Ok</Button>
          <Button variant="secondary">Cancel</Button>
        </>
      ),
    },
    {
      label: 'Buttons, stacked',
      layout: 'stacked',
      actions: (
        <>
          <Button>Ok</Button>
          <Button variant="secondary">Cancel</Button>
        </>
      ),
    },
    {
      label: 'Link',
      layout: 'inline',
      actions: (
        <Link href="https://eds.equinor.com" variant="standalone">
          Link
        </Link>
      ),
    },
    {
      label: 'Link, stacked',
      layout: 'stacked',
      actions: (
        <Link href="https://eds.equinor.com" variant="standalone">
          Link
        </Link>
      ),
    },
  ] as const

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--eds-spacing-3xl)',
      }}
    >
      {(['info', 'success', 'warning', 'danger'] as const).map((tone) => (
        <div
          key={tone}
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--eds-spacing-md)',
          }}
        >
          <ExampleLabel style={{ textTransform: 'capitalize' }}>
            {tone}
          </ExampleLabel>
          {actionVariants.map((variant) => (
            <Banner key={variant.label} tone={tone}>
              <Banner.Message>
                Please make sure this banner is used correctly when used in a
                manner to inform, warn or advice users.
              </Banner.Message>
              {'actions' in variant && (
                <Banner.Actions layout={variant.layout}>
                  {variant.actions}
                </Banner.Actions>
              )}
            </Banner>
          ))}
        </div>
      ))}
    </div>
  )
}
AllVariants.parameters = {
  docs: {
    description: {
      story:
        'Every tone with no actions, with buttons and with a link, beside the message and under it. Info is the default. Use warning for something that may need attention, danger for an error and success to confirm that something went well. Each tone has its own icon.',
    },
  },
}
