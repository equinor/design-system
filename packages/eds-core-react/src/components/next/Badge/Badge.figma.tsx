import figma from '@figma/code-connect'
import { Badge } from '.'

figma.connect(
  Badge,
  'https://www.figma.com/design/dz0XQdc5j7AAtjXr1gTfVR/EDS-Core-Components?node-id=10561-18291',
  {
    props: {
      tone: figma.enum('Tone', {
        Neutral: 'neutral',
        Accent: 'accent',
        Success: 'success',
        Info: 'info',
        Warning: 'warning',
        Error: 'danger',
      }),
      emphasis: figma.enum('Emphasis', {
        Low: 'low',
        Medium: 'medium',
        High: 'high',
      }),
      variant: figma.enum('Variant', {
        Solid: 'solid',
        Outlined: 'outlined',
      }),
      // The icons only exist in the Custom composition
      leftIcon: figma.enum('Composition', {
        '💠 Custom': figma.boolean('Has Left icon', {
          true: figma.instance('↳ Left Icon'),
          false: undefined,
        }),
        Default: undefined,
      }),
      rightIcon: figma.enum('Composition', {
        '💠 Custom': figma.boolean('Has Right Icon', {
          true: figma.instance('↳ Right Icon'),
          false: undefined,
        }),
        Default: undefined,
      }),
      children: figma.string('Text'),
    },
    example: ({ tone, emphasis, variant, leftIcon, rightIcon, children }) => (
      <Badge tone={tone} emphasis={emphasis} variant={variant}>
        {leftIcon}
        {children}
        {rightIcon}
      </Badge>
    ),
  },
)
