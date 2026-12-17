import figma from '@figma/code-connect'
import { external_link } from '@equinor/eds-icons'
import { Icon } from '../Icon'
import { Link } from '.'

/**
 * Code Connect mapping for Link, from Link [EDS Beta] (4446:8205).
 * The beta design shows only the standalone variant.
 * Hover, Focus and Visited in the State variant are interaction states, not props.
 */
figma.connect(
  Link,
  'https://www.figma.com/design/dz0XQdc5j7AAtjXr1gTfVR/EDS-Core-Components?node-id=4446-8205',
  {
    props: {
      text: figma.string('Text'),
      externalIcon: figma.enum('External Link', {
        true: <Icon data={external_link} />,
      }),
    },
    example: ({ text, externalIcon }) => (
      <Link href="#" variant="standalone">
        {text}
        {externalIcon}
      </Link>
    ),
  },
)
