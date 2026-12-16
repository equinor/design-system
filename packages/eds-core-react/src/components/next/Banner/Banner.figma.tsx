import figma from '@figma/code-connect'
import { Button } from '../Button'
import { Link } from '../Link'
import { Banner } from '.'

/**
 * Code Connect mapping for Banner, from Banner [EDS Beta] (4514:71001).
 * The icon is fixed per tone in Figma and in code, so it needs no mapping.
 * The close button is not mapped: developers choose it with onDismiss.
 */
figma.connect(
  Banner,
  'https://www.figma.com/design/dz0XQdc5j7AAtjXr1gTfVR/EDS-Core-Components?node-id=4514-71001',
  {
    props: {
      tone: figma.enum('Tone', {
        Info: 'info',
        Success: 'success',
        Warning: 'warning',
        Danger: 'danger',
      }),
      actions: figma.enum('Actions', {
        None: undefined,
        Buttons: (
          <>
            <Button>Ok</Button>
            <Button variant="secondary">Cancel</Button>
          </>
        ),
        Link: (
          <Link href="#" variant="standalone">
            Link
          </Link>
        ),
      }),
      layout: figma.enum('Layout', {
        Inline: 'inline',
        Stacked: 'stacked',
      }),
    },
    example: ({ tone, actions, layout }) => (
      <Banner tone={tone}>
        <Banner.Message>Banner message</Banner.Message>
        {actions && <Banner.Actions layout={layout}>{actions}</Banner.Actions>}
      </Banner>
    ),
  },
)
