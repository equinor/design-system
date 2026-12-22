import figma from '@figma/code-connect'
import { Search } from '.'

/**
 * Code Connect mapping for Search, from Search [EDS Beta] (5898:17371).
 * Hover, Focus, Active and Filled in the State variant are interaction
 * states, not props. The description, info icon and indicator are shown and
 * hidden as layers, not component properties, so the text is read from the
 * layers and the optional parts are left out.
 */
figma.connect(
  Search,
  'https://www.figma.com/design/dz0XQdc5j7AAtjXr1gTfVR/EDS-Core-Components?node-id=5898-17371',
  {
    props: {
      label: figma.textContent('Title'),
      placeholder: figma.textContent('Placeholder'),
      helperMessage: figma.textContent('Helper Message'),
      disabled: figma.enum('State', { Disabled: true }),
      readOnly: figma.enum('State', { 'Read-only': true }),
      invalid: figma.enum('Validation', { Error: true }),
    },
    example: ({
      label,
      placeholder,
      helperMessage,
      disabled,
      readOnly,
      invalid,
    }) => (
      <Search
        label={label}
        placeholder={placeholder}
        helperMessage={helperMessage}
        disabled={disabled}
        readOnly={readOnly}
        invalid={invalid}
      />
    ),
  },
)
