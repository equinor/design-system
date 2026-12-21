import { useState } from 'react'
import type { Meta, StoryFn, StoryObj } from '@storybook/react-vite'
import { ExampleLabel } from './../../../../.storybook/components'
import { Accordion } from '.'
import type { AccordionProps } from '.'
import page from './Accordion.docs.mdx'

const meta: Meta<typeof Accordion> = {
  title: 'Beta/Surface/Accordion',
  component: Accordion,
  tags: ['beta'],
  parameters: {
    docs: {
      page,
    },
  },
  argTypes: {
    exclusive: {
      control: 'boolean',
      description:
        'When true, only one item can be open at a time (native HTML group via the `name` attribute).',
    },
    chevronPosition: {
      control: 'inline-radio',
      options: ['start', 'end'],
      description:
        'Which side of the header the chevron sits on. `end` puts it after the title.',
    },
  },
  args: {
    exclusive: false,
    chevronPosition: 'start',
  },
}

export default meta

export const Introduction: StoryFn<AccordionProps> = (args) => (
  <Accordion {...args}>
    <Accordion.Item defaultOpen>
      <Accordion.Header>First section</Accordion.Header>
      <Accordion.Panel>
        Accordions help manage information density while keeping pages
        scannable.
      </Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item>
      <Accordion.Header>Second section</Accordion.Header>
      <Accordion.Panel>
        Each section is a native &lt;details&gt; element, so keyboard and screen
        reader behaviour comes for free.
      </Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item>
      <Accordion.Header>Third section</Accordion.Header>
      <Accordion.Panel>
        Set <code>exclusive</code> on the root to only allow one open at a time.
      </Accordion.Panel>
    </Accordion.Item>
  </Accordion>
)

export const Overview: StoryFn<AccordionProps> = () => (
  <Accordion>
    <Accordion.Item defaultOpen>
      <Accordion.Header>Delivery</Accordion.Header>
      <Accordion.Panel>
        Orders placed before 14:00 ship the same day.
      </Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item>
      <Accordion.Header>Returns</Accordion.Header>
      <Accordion.Panel>You can return an item within 30 days.</Accordion.Panel>
    </Accordion.Item>
  </Accordion>
)

export const Exclusive: StoryObj<AccordionProps> = {
  args: { exclusive: true },
  parameters: {
    docs: {
      description: {
        story:
          'Set `exclusive` on Accordion so that only one item is open at a time. Opening another item closes the first, using the native `name` grouping of `<details>`.',
      },
    },
  },
  render: (args) => (
    <Accordion {...args}>
      <Accordion.Item>
        <Accordion.Header>Only one open at a time</Accordion.Header>
        <Accordion.Panel>
          Opening another section closes this one automatically.
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item>
        <Accordion.Header>Try me</Accordion.Header>
        <Accordion.Panel>
          The exclusive grouping uses the native HTML <code>name</code>{' '}
          attribute on <code>&lt;details&gt;</code>.
        </Accordion.Panel>
      </Accordion.Item>
      <Accordion.Item>
        <Accordion.Header>And me</Accordion.Header>
        <Accordion.Panel>No JS state machine needed.</Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  ),
}

export const Controlled: StoryFn = () => {
  const [open, setOpen] = useState(true)
  return (
    <Accordion>
      <Accordion.Item open={open} onOpenChange={setOpen}>
        <Accordion.Header>Controlled item</Accordion.Header>
        <Accordion.Panel>
          Open state is held by the parent component. Currently:{' '}
          <strong>{open ? 'open' : 'closed'}</strong>.
        </Accordion.Panel>
      </Accordion.Item>
    </Accordion>
  )
}
Controlled.parameters = {
  docs: {
    description: {
      story:
        'Pass `open` and `onOpenChange` to an item to hold its open state in your own code. Without them, an item keeps its own state and starts open only if you set `defaultOpen`.',
    },
  },
}

export const ChevronPosition: StoryFn<AccordionProps> = () => (
  <Accordion chevronPosition="end">
    <Accordion.Item defaultOpen>
      <Accordion.Header>Delivery</Accordion.Header>
      <Accordion.Panel>
        Orders placed before 14:00 ship the same day.
      </Accordion.Panel>
    </Accordion.Item>
    <Accordion.Item>
      <Accordion.Header>Returns</Accordion.Header>
      <Accordion.Panel>You can return an item within 30 days.</Accordion.Panel>
    </Accordion.Item>
  </Accordion>
)
ChevronPosition.parameters = {
  docs: {
    description: {
      story:
        'Set `chevronPosition="end"` on Accordion to put the chevron after the title in every item. The panel text still lines up with the title.',
    },
  },
}

export const Density: StoryFn<AccordionProps> = () => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--eds-spacing-3xl)',
    }}
  >
    <div data-density="compact">
      <ExampleLabel>Compact</ExampleLabel>
      <Accordion>
        <Accordion.Item defaultOpen>
          <Accordion.Header>First section</Accordion.Header>
          <Accordion.Panel>
            Spacing and type sizes follow the nearest data-density.
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header>Second section</Accordion.Header>
          <Accordion.Panel>Content hidden until opened.</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </div>
    <div data-density="comfortable">
      <ExampleLabel>Comfortable (default)</ExampleLabel>
      <Accordion>
        <Accordion.Item defaultOpen>
          <Accordion.Header>First section</Accordion.Header>
          <Accordion.Panel>
            Spacing and type sizes follow the nearest data-density.
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header>Second section</Accordion.Header>
          <Accordion.Panel>Content hidden until opened.</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </div>
    <div data-density="relaxed">
      <ExampleLabel>Relaxed</ExampleLabel>
      <Accordion>
        <Accordion.Item defaultOpen>
          <Accordion.Header>First section</Accordion.Header>
          <Accordion.Panel>
            Spacing and type sizes follow the nearest data-density.
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header>Second section</Accordion.Header>
          <Accordion.Panel>Content hidden until opened.</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </div>
  </div>
)
Density.parameters = {
  docs: {
    description: {
      story:
        'Set `data-density` on a parent element to change the spacing and type sizes. The default is comfortable.',
    },
  },
}

export const ColorSchemes: StoryFn<AccordionProps> = () => (
  <div
    style={{
      display: 'flex',
      gap: 'var(--eds-spacing-3xl)',
      alignItems: 'flex-start',
    }}
  >
    <div
      data-color-scheme="light"
      style={{
        flex: 1,
        padding: 'var(--eds-spacing-xl)',
        background: 'var(--eds-background-canvas)',
        color: 'var(--eds-text-primary)',
      }}
    >
      <ExampleLabel>Light</ExampleLabel>
      <Accordion>
        <Accordion.Item defaultOpen>
          <Accordion.Header>Open</Accordion.Header>
          <Accordion.Panel>
            The title turns accent when the item is open.
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header>Closed</Accordion.Header>
          <Accordion.Panel>Hidden until opened.</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </div>
    <div
      data-color-scheme="dark"
      style={{
        flex: 1,
        padding: 'var(--eds-spacing-xl)',
        background: 'var(--eds-background-canvas)',
        color: 'var(--eds-text-primary)',
      }}
    >
      <ExampleLabel>Dark</ExampleLabel>
      <Accordion>
        <Accordion.Item defaultOpen>
          <Accordion.Header>Open</Accordion.Header>
          <Accordion.Panel>
            The title turns accent when the item is open.
          </Accordion.Panel>
        </Accordion.Item>
        <Accordion.Item>
          <Accordion.Header>Closed</Accordion.Header>
          <Accordion.Panel>Hidden until opened.</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    </div>
  </div>
)
ColorSchemes.parameters = {
  docs: {
    description: {
      story:
        'Accordion follows the colour scheme set with `data-color-scheme` on a parent element.',
    },
  },
}
