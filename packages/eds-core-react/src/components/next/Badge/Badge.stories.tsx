import type { Meta, StoryFn } from '@storybook/react-vite'
import { check, info_circle, warning_outlined } from '@equinor/eds-icons'
import { Icon } from '../Icon'
import { Badge, type BadgeProps } from '.'

const meta: Meta<typeof Badge> = {
  title: 'Beta/Data Display/Badge',
  component: Badge,
  tags: ['beta'],
  argTypes: {
    tone: {
      control: 'select',
      options: ['neutral', 'accent', 'success', 'info', 'warning', 'danger'],
    },
    emphasis: {
      control: 'select',
      options: ['low', 'medium', 'high'],
    },
    variant: {
      control: 'select',
      options: ['solid', 'outlined'],
    },
    children: {
      control: 'text',
    },
  },
}

export default meta

type IntroductionArgs = BadgeProps & {
  iconPosition?: 'none' | 'before' | 'after'
}

export const Introduction: StoryFn<IntroductionArgs> = ({
  iconPosition,
  children,
  ...args
}) => (
  <Badge {...args}>
    {iconPosition === 'before' && <Icon data={check} />}
    {children}
    {iconPosition === 'after' && <Icon data={check} />}
  </Badge>
)

Introduction.args = {
  tone: 'neutral',
  emphasis: 'low',
  variant: 'solid',
  children: 'Label',
  iconPosition: 'none',
}

Introduction.argTypes = {
  iconPosition: {
    control: 'inline-radio',
    options: ['none', 'before', 'after'],
    description:
      'Only in this playground: shows a check icon before or after the text. In code, put an `Icon` in `children`.',
  },
}

export const Overview: StoryFn<BadgeProps> = () => {
  const overviewRows = [
    { variant: 'solid', emphasis: 'low' },
    { variant: 'solid', emphasis: 'medium' },
    { variant: 'solid', emphasis: 'high' },
    { variant: 'outlined', emphasis: 'low' },
  ] as const

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--eds-spacing-xs)',
      }}
    >
      {overviewRows.map(({ variant, emphasis }) => (
        <div
          key={`${variant}-${emphasis}`}
          style={{
            display: 'flex',
            gap: 'var(--eds-spacing-xs)',
            flexWrap: 'wrap',
          }}
        >
          {(['neutral', 'accent', 'success', 'danger'] as const).map((tone) => (
            <Badge key={tone} tone={tone} variant={variant} emphasis={emphasis}>
              {tone.charAt(0).toUpperCase() + tone.slice(1)}
            </Badge>
          ))}
        </div>
      ))}
    </div>
  )
}

export const Tones: StoryFn<BadgeProps> = () => (
  <div
    style={{ display: 'flex', gap: 'var(--eds-spacing-xs)', flexWrap: 'wrap' }}
  >
    <Badge tone="neutral">Neutral</Badge>
    <Badge tone="accent">Accent</Badge>
    <Badge tone="success">Success</Badge>
    <Badge tone="info">Info</Badge>
    <Badge tone="warning">Warning</Badge>
    <Badge tone="danger">Danger</Badge>
  </div>
)

Tones.parameters = {
  docs: {
    description: {
      story:
        'Six semantic tones cover the full status spectrum. Use `success`, `warning`, and `danger` for operational states; `info` for informational labels; `accent` for categorisation; `neutral` as the default when no semantic meaning is needed.',
    },
  },
}

export const Emphasis: StoryFn<BadgeProps> = () => (
  <div
    style={{ display: 'flex', gap: 'var(--eds-spacing-xs)', flexWrap: 'wrap' }}
  >
    <Badge tone="accent" emphasis="low">
      Low
    </Badge>
    <Badge tone="accent" emphasis="medium">
      Medium
    </Badge>
    <Badge tone="accent" emphasis="high">
      High
    </Badge>
  </div>
)

Emphasis.parameters = {
  docs: {
    description: {
      story:
        '`low` (default) uses a light tinted fill, which suits most inline use. `medium` uses a stronger fill, and `high` the strongest, for a badge that has to stand out on its own.',
    },
  },
}

export const Variants: StoryFn<BadgeProps> = () => (
  <div
    style={{ display: 'flex', gap: 'var(--eds-spacing-xs)', flexWrap: 'wrap' }}
  >
    <Badge tone="accent" variant="solid">
      Solid
    </Badge>
    <Badge tone="accent" variant="outlined">
      Outlined
    </Badge>
  </div>
)

Variants.parameters = {
  docs: {
    description: {
      story:
        'Solid (default) suits most contexts. Outlined adds a border and uses a lighter fill than solid at the same emphasis, which is useful when the background is already coloured or when a lighter visual weight is preferable.',
    },
  },
}

export const InlineWithText: StoryFn<BadgeProps> = () => (
  <div
    style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 'var(--eds-spacing-md)',
    }}
  >
    <h3
      style={{
        margin: 0,
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--eds-spacing-xs)',
        fontFamily: 'var(--eds-font-family-header)',
        fontSize: 'var(--eds-typography-header-md-font-size)',
        fontWeight: 'var(--eds-font-weight-bold)',
        lineHeight: 'var(--eds-typography-header-md-line-height)',
      }}
    >
      Well integrity report{' '}
      <Badge tone="danger" emphasis="medium">
        Critical
      </Badge>
    </h3>
    <p
      style={{
        margin: 0,
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--eds-spacing-xs)',
        fontFamily: 'var(--eds-font-family-ui)',
        fontSize: 'var(--eds-typography-body-md-font-size)',
        lineHeight: 'var(--eds-typography-body-md-line-height)',
      }}
    >
      Pressure test <Badge tone="success">Passed</Badge>
    </p>
    <p
      style={{
        margin: 0,
        display: 'flex',
        alignItems: 'center',
        gap: 'var(--eds-spacing-xs)',
        fontFamily: 'var(--eds-font-family-ui)',
        fontSize: 'var(--eds-typography-body-md-font-size)',
        lineHeight: 'var(--eds-typography-body-md-line-height)',
      }}
    >
      API documentation <Badge tone="info">Beta</Badge>
    </p>
  </div>
)

InlineWithText.parameters = {
  docs: {
    description: {
      story:
        'Badges sit inline with headings and body text. Use `align-items: center` on the flex container to align the badge baseline with the surrounding text.',
    },
  },
}

export const InTable: StoryFn<BadgeProps> = () => (
  <table
    style={{
      borderCollapse: 'collapse',
      width: '100%',
      fontFamily: 'var(--eds-font-family-ui)',
      fontSize: 'var(--eds-typography-label-md-font-size)',
      lineHeight: 'var(--eds-typography-label-md-line-height)',
    }}
  >
    <thead>
      <tr>
        {['Work order', 'Location', 'Status', 'Priority'].map((h) => (
          <th
            key={h}
            style={{
              textAlign: 'left',
              padding: 'var(--eds-spacing-xs) var(--eds-spacing-sm)',
              borderBottom:
                '1px solid var(--eds-border-non-interactive-neutral-muted)',
              fontWeight: 'var(--eds-font-weight-bold)',
            }}
          >
            {h}
          </th>
        ))}
      </tr>
    </thead>
    <tbody>
      {[
        {
          id: 'WO-1042',
          location: 'Oseberg A',
          status: 'Active',
          tone: 'success',
          priority: 'Normal',
          priorityTone: 'neutral',
        },
        {
          id: 'WO-1043',
          location: 'Gullfaks C',
          status: 'Pending',
          tone: 'warning',
          priority: 'High',
          priorityTone: 'warning',
        },
        {
          id: 'WO-1044',
          location: 'Troll B',
          status: 'Critical',
          tone: 'danger',
          priority: 'Critical',
          priorityTone: 'danger',
        },
        {
          id: 'WO-1045',
          location: 'Snorre A',
          status: 'Draft',
          tone: 'neutral',
          priority: 'Normal',
          priorityTone: 'neutral',
        },
      ].map((row) => (
        <tr key={row.id}>
          <td
            style={{
              padding: 'var(--eds-spacing-xs) var(--eds-spacing-sm)',
              borderBottom:
                '1px solid var(--eds-border-non-interactive-neutral-muted)',
            }}
          >
            {row.id}
          </td>
          <td
            style={{
              padding: 'var(--eds-spacing-xs) var(--eds-spacing-sm)',
              borderBottom:
                '1px solid var(--eds-border-non-interactive-neutral-muted)',
            }}
          >
            {row.location}
          </td>
          <td
            style={{
              padding: 'var(--eds-spacing-xs) var(--eds-spacing-sm)',
              borderBottom:
                '1px solid var(--eds-border-non-interactive-neutral-muted)',
            }}
          >
            <Badge tone={row.tone as BadgeProps['tone']}>{row.status}</Badge>
          </td>
          <td
            style={{
              padding: 'var(--eds-spacing-xs) var(--eds-spacing-sm)',
              borderBottom:
                '1px solid var(--eds-border-non-interactive-neutral-muted)',
            }}
          >
            <Badge
              tone={row.priorityTone as BadgeProps['tone']}
              emphasis="medium"
            >
              {row.priority}
            </Badge>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
)

InTable.parameters = {
  docs: {
    description: {
      story:
        'Badges in table columns let users scan status and priority at a glance. Use `emphasis="medium"` for the more prominent priority column.',
    },
  },
}

export const MultipleLabels: StoryFn<BadgeProps> = () => {
  const assets: {
    name: string
    description: string
    tags: { label: string; tone: BadgeProps['tone'] }[]
  }[] = [
    {
      name: 'Oseberg A',
      description: 'Fixed steel jacket platform, North Sea',
      tags: [
        { label: 'Offshore', tone: 'accent' },
        { label: 'Operational', tone: 'success' },
        { label: 'HPHT', tone: 'info' },
      ],
    },
    {
      name: 'Troll B',
      description: 'Semi-submersible floating production platform',
      tags: [
        { label: 'Offshore', tone: 'accent' },
        { label: 'Maintenance', tone: 'warning' },
      ],
    },
    {
      name: 'Mongstad',
      description: 'Refinery and oil terminal, western Norway',
      tags: [
        { label: 'Onshore', tone: 'neutral' },
        { label: 'Operational', tone: 'success' },
      ],
    },
  ]

  return (
    <ul
      style={{
        listStyle: 'none',
        margin: 0,
        padding: 0,
        fontFamily: 'var(--eds-font-family-ui)',
        width: '360px',
      }}
    >
      {assets.map((asset, i) => (
        <li
          key={asset.name}
          style={{
            paddingBlock: 'var(--eds-spacing-sm)',
            borderBottom:
              i < assets.length - 1
                ? '1px solid var(--eds-border-non-interactive-neutral-muted)'
                : undefined,
          }}
        >
          <span
            style={{
              display: 'block',
              fontSize: 'var(--eds-typography-label-md-font-size)',
              fontWeight: 'var(--eds-font-weight-bold)',
              lineHeight: 'var(--eds-typography-label-md-line-height)',
              marginBottom: 'var(--eds-spacing-3xs)',
            }}
          >
            {asset.name}
          </span>
          <span
            style={{
              display: 'block',
              fontSize: 'var(--eds-typography-body-sm-font-size)',
              lineHeight: 'var(--eds-typography-body-sm-line-height)',
              color: 'var(--eds-text-secondary)',
              marginBottom: 'var(--eds-spacing-xs)',
            }}
          >
            {asset.description}
          </span>
          <div
            style={{
              display: 'flex',
              gap: 'var(--eds-spacing-2xs)',
              flexWrap: 'wrap',
            }}
          >
            {asset.tags.map((tag) => (
              <Badge key={tag.label} tone={tag.tone}>
                {tag.label}
              </Badge>
            ))}
          </div>
        </li>
      ))}
    </ul>
  )
}

MultipleLabels.parameters = {
  docs: {
    description: {
      story:
        'Multiple badges per item communicate separate properties without cluttering the layout, for example location type, operational status and technical classification.',
    },
  },
}

export const Density: StoryFn<BadgeProps> = () => {
  const densities = [
    { density: 'compact', title: 'Compact' },
    { density: 'comfortable', title: 'Comfortable (default)' },
    { density: 'relaxed', title: 'Relaxed' },
  ] as const

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--eds-spacing-xl)',
        fontFamily: 'var(--eds-font-family-ui)',
      }}
    >
      {densities.map(({ density, title }) => (
        <div key={density} data-density={density}>
          <p
            style={{
              margin: '0 0 var(--eds-spacing-xs)',
              fontSize: 'var(--eds-typography-label-md-font-size)',
              fontWeight: 'var(--eds-font-weight-bold)',
              lineHeight: 'var(--eds-typography-label-md-line-height)',
            }}
          >
            {title}
          </p>
          <div
            style={{
              display: 'flex',
              gap: 'var(--eds-spacing-xs)',
              flexWrap: 'wrap',
            }}
          >
            <Badge tone="neutral">Draft</Badge>
            <Badge tone="success">
              <Icon data={check} />
              Active
            </Badge>
            <Badge tone="warning">Pending</Badge>
            <Badge tone="danger" emphasis="high">
              Critical
            </Badge>
            <Badge tone="info">Beta</Badge>
          </div>
        </div>
      ))}
    </div>
  )
}

Density.parameters = {
  docs: {
    description: {
      story:
        'Badge follows `data-density` on a parent element. The padding, the text size and the icon size change with the density.',
    },
  },
}

export const WithIcons: StoryFn<BadgeProps> = () => (
  <div
    style={{ display: 'flex', gap: 'var(--eds-spacing-xs)', flexWrap: 'wrap' }}
  >
    <Badge tone="success">
      <Icon data={check} />
      Approved
    </Badge>
    <Badge tone="info" variant="outlined" emphasis="medium">
      <Icon data={info_circle} />
      Info
    </Badge>
    <Badge tone="warning" emphasis="high">
      Delayed
      <Icon data={warning_outlined} />
    </Badge>
  </div>
)

WithIcons.parameters = {
  docs: {
    description: {
      story:
        'An icon can go before or after the text. Badge sets the size and colour of the icon, so the `size` prop on `Icon` has no effect inside a badge. A `color` on `Icon` replaces the badge colour. The text carries the meaning, so the icon stays decorative.',
    },
  },
}

export const AllCombinations: StoryFn<BadgeProps> = () => {
  const tones = [
    'neutral',
    'accent',
    'success',
    'info',
    'warning',
    'danger',
  ] as const
  const emphases = ['low', 'medium', 'high'] as const
  const variants = ['solid', 'outlined'] as const

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--eds-spacing-md)',
        fontFamily: 'var(--eds-font-family-ui)',
      }}
    >
      {emphases.map((emphasis) =>
        variants.map((variant) => (
          <div
            key={`${emphasis}-${variant}`}
            style={{
              display: 'flex',
              gap: 'var(--eds-spacing-xs)',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontSize: 'var(--eds-typography-label-sm-font-size)',
                lineHeight: 'var(--eds-typography-label-sm-line-height)',
                width: '120px',
                flexShrink: 0,
              }}
            >
              {emphasis} / {variant}
            </span>
            {tones.map((tone) => (
              <Badge
                key={tone}
                tone={tone}
                emphasis={emphasis}
                variant={variant}
              >
                Label
              </Badge>
            ))}
          </div>
        )),
      )}
    </div>
  )
}

AllCombinations.parameters = {
  docs: {
    description: {
      story:
        'Every combination of tone, emphasis and variant, so you can see the full range at once.',
    },
  },
}
