import figma from '@figma/code-connect'
import { Select } from '.'

/**
 * Code Connect mapping for Select, from Select [EDS Beta] (2010:3074).
 * Hover, Focus, Active and Filled in the State variant are interaction
 * states, not props. The text is read from the layers, as in Search.
 */
figma.connect(
  Select,
  'https://www.figma.com/design/dz0XQdc5j7AAtjXr1gTfVR/EDS-Core-Components?node-id=2010-3074',
  {
    props: {
      label: figma.textContent('Title'),
      description: figma.textContent('Help with more details'),
      placeholder: figma.textContent('Placeholder'),
      helperMessage: figma.boolean('Has Helper Message', {
        true: figma.textContent('Helper Message'),
        false: undefined,
      }),
      disabled: figma.enum('State', { Disabled: true }),
      readOnly: figma.enum('State', { 'Read Only': true }),
      invalid: figma.boolean('Invalid'),
    },
    example: ({
      label,
      description,
      placeholder,
      helperMessage,
      disabled,
      readOnly,
      invalid,
    }) => (
      <Select
        label={label}
        description={description}
        placeholder={placeholder}
        options={['Option 1', 'Option 2', 'Option 3']}
        disabled={disabled}
        readOnly={readOnly}
        invalid={invalid}
        helperMessage={helperMessage}
      />
    ),
  },
)
