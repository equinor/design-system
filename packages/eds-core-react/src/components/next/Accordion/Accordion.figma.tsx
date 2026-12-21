import figma from '@figma/code-connect'
import { Accordion } from '.'

figma.connect(
  Accordion,
  'https://www.figma.com/design/dz0XQdc5j7AAtjXr1gTfVR/EDS-Core-Components?node-id=6600-15092&m=dev',
  {
    props: {
      defaultOpen: figma.enum('Open', { On: true, Off: false }),
      chevronPosition: figma.enum('Chevron Position', {
        Left: 'start',
        Right: 'end',
      }),
      title: figma.string('Title'),
      content: figma.string('Content'),
    },
    example: ({ defaultOpen, chevronPosition, title, content }) => (
      <Accordion chevronPosition={chevronPosition}>
        <Accordion.Item defaultOpen={defaultOpen}>
          <Accordion.Header>{title}</Accordion.Header>
          <Accordion.Panel>{content}</Accordion.Panel>
        </Accordion.Item>
      </Accordion>
    ),
  },
)
