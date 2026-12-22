import figma from '@figma/code-connect'
import { Autocomplete } from '.'

/**
 * Code Connect mapping for Autocomplete, from Autocomplete [EDS Beta]
 * (5909:4001). Hover, Focus, Active and Filled in the State variant are
 * interaction states, not props. Has Label shows and hides the description
 * together with the label.
 */
figma.connect(
  Autocomplete,
  'https://www.figma.com/design/dz0XQdc5j7AAtjXr1gTfVR/EDS-Core-Components?node-id=5909-4001',
  {
    props: {
      label: figma.boolean('Has Label', {
        true: figma.string('↳ Label'),
        false: undefined,
      }),
      description: figma.boolean('Has Label', {
        true: figma.string('↳ Description'),
        false: undefined,
      }),
      placeholder: figma.string('Placeholder'),
      helperMessage: figma.boolean('Has Helper Message', {
        true: figma.string('↳ Helper Message'),
        false: undefined,
      }),
      disabled: figma.enum('State', { Disabled: true }),
      readOnly: figma.enum('State', { 'Read-only': true }),
      allowCustomValue: figma.enum('State', { 'Add Option': true }),
      invalid: figma.enum('Validation', { Error: true }),
    },
    example: ({
      label,
      description,
      placeholder,
      helperMessage,
      disabled,
      readOnly,
      allowCustomValue,
      invalid,
    }) => (
      <Autocomplete
        label={label}
        description={description}
        placeholder={placeholder}
        options={['Option 1', 'Option 2', 'Option 3']}
        disabled={disabled}
        readOnly={readOnly}
        allowCustomValue={allowCustomValue}
        invalid={invalid}
        helperMessage={helperMessage}
      />
    ),
  },
)
