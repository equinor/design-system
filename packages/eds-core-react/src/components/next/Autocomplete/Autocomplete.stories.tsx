import { useState, useEffect, useRef } from 'react'
import { useForm, Controller } from 'react-hook-form'
import type { Meta, StoryFn } from '@storybook/react-vite'
import { check_circle_outlined } from '@equinor/eds-icons'
import { Autocomplete, type AutocompleteProps } from '.'
import { Stack } from '../../../../.storybook/components'
import { Banner } from '../Banner'
import { Button } from '../Button'
import { Icon } from '../Icon'
import page from './Autocomplete.docs.mdx'

const meta: Meta<typeof Autocomplete> = {
  title: 'Beta/Inputs/Autocomplete',
  component: Autocomplete,
  tags: ['beta'],
  args: {
    label: 'Element',
    placeholder: 'Search elements',
    disabled: false,
    readOnly: false,
    invalid: false,
    loading: false,
    allowCustomValue: false,
  },
  argTypes: {
    // Core
    options: {
      control: false,
      description: 'Array of options to display in the dropdown.',
      table: { category: 'Core', type: { summary: 'T[]' } },
    },
    placeholder: {
      control: 'text',
      description: 'Placeholder text shown in the input when empty.',
      table: { category: 'Core' },
    },
    noOptionsText: {
      control: 'text',
      description: 'Text shown when no options match the search input.',
      table: { category: 'Core', defaultValue: { summary: 'No options' } },
    },

    // Label
    label: {
      control: 'text',
      description: 'Label for the field.',
      table: { category: 'Label' },
    },
    description: {
      control: 'text',
      description: 'Descriptive text displayed below the label.',
      table: { category: 'Label' },
    },
    helperMessage: {
      control: 'text',
      description: 'Helper or validation message shown below the input.',
      table: { category: 'Label' },
    },

    // States
    disabled: {
      control: 'boolean',
      description: 'Disables all interaction with the field.',
      table: { category: 'States', defaultValue: { summary: 'false' } },
    },
    readOnly: {
      control: 'boolean',
      description: 'Makes the field read-only, visible but not editable.',
      table: { category: 'States', defaultValue: { summary: 'false' } },
    },
    invalid: {
      control: 'boolean',
      description:
        'Shows error styling. Use with `helperMessage` to explain the error.',
      table: { category: 'States', defaultValue: { summary: 'false' } },
    },
    readOnlyLabel: {
      control: 'text',
      description:
        'Text shown next to the label when `readOnly` is set. Override for localisation.',
      table: { category: 'States', defaultValue: { summary: 'Read-only' } },
    },
    loading: {
      control: 'boolean',
      description:
        'Shows a loading spinner while options are being fetched. Combine with `onInputChange` for async search.',
      table: { category: 'States', defaultValue: { summary: 'false' } },
    },
    loadingText: {
      control: 'text',
      description:
        'Text shown inside the dropdown while `loading` is true, and the name of the spinner.',
      table: { category: 'States', defaultValue: { summary: 'Loading…' } },
    },

    // Selection
    value: {
      control: false,
      description:
        'Controlled selected value. Use with `onValueChange`. Must be a reference to one of the `options` items.',
      table: { category: 'Selection', type: { summary: 'T' } },
    },
    inputValue: {
      control: false,
      description:
        'Controlled value of the search input text. Pair with `onInputChange` to update it as the user types.',
      table: { category: 'Selection', type: { summary: 'string' } },
    },
    defaultInputValue: {
      control: 'text',
      description: 'Uncontrolled initial value of the search input.',
      table: { category: 'Selection' },
    },
    allowCustomValue: {
      control: 'boolean',
      description:
        'Allows the user to confirm a typed value not in the options list. Shows an `Add “{value}”` option while typing. Use `onCustomValueConfirm` to handle the new value.',
      table: { category: 'Selection', defaultValue: { summary: 'false' } },
    },

    // Callbacks
    onValueChange: {
      control: false,
      description:
        'Fired when the user selects an option from the list, with the full option value `T`, and with `undefined` when they delete all the text.',
      table: {
        category: 'Callbacks',
        type: { summary: '(value: T | undefined) => void' },
      },
    },
    onCustomValueConfirm: {
      control: false,
      description:
        'Fired when the user confirms a custom value (requires `allowCustomValue`). Receives the typed string.',
      table: {
        category: 'Callbacks',
        type: { summary: '(value: string) => void' },
      },
    },
    onInputChange: {
      control: false,
      description:
        'Fired on every keystroke with the current input text. Use for server-side/async filtering.',
      table: {
        category: 'Callbacks',
        type: { summary: '(value: string) => void' },
      },
    },

    // Advanced
    getOptionLabel: {
      control: false,
      description:
        'Returns the string label for an option. Controls three things: the text shown in the dropdown, what appears in the input after selection, and what is searched when the user types. Required when `T` is not a string.',
      table: {
        category: 'Advanced',
        type: { summary: '(option: T) => string' },
      },
    },
    getOptionValue: {
      control: false,
      description:
        'Returns a stable unique key for an option. Provide when object references may change across renders.',
      table: {
        category: 'Advanced',
        type: { summary: '(option: T) => string' },
      },
    },
    optionDisabled: {
      control: false,
      description: 'Return `true` to disable a specific option.',
      table: {
        category: 'Advanced',
        type: { summary: '(option: T) => boolean' },
      },
    },
    optionsFilter: {
      control: false,
      description:
        'Custom filter function. Return `true` to include the option. Return `true` for all options to disable local filtering when searching server-side.',
      table: {
        category: 'Advanced',
        type: { summary: '(option: T, inputValue: string) => boolean' },
      },
    },
    renderOption: {
      control: false,
      description:
        'Custom rendering for each option row. `getOptionLabel` is still used for filtering and the input display, and `renderOption` only affects the dropdown.',
      table: {
        category: 'Advanced',
        type: {
          summary: '(option: T, state: { isSelected: boolean }) => ReactNode',
        },
      },
    },

    // Styling
    className: {
      control: 'text',
      description:
        'CSS class names applied to the root element (the outer wrapper). Use this to control layout, width, or margin of the entire autocomplete field.',
      table: { category: 'Styling' },
    },
    style: {
      control: 'object',
      description:
        'Inline styles applied to the root element (the outer wrapper).',
      table: { category: 'Styling' },
    },

    // Other
    id: {
      control: 'text',
      description:
        'Unique identifier for the field (auto-generated if omitted).',
      table: { category: 'Other' },
    },
    name: {
      control: 'text',
      description:
        'HTML name attribute, used when the field is part of a form.',
      table: { category: 'Other' },
    },
    required: {
      control: 'boolean',
      description: 'Sets the HTML required attribute for form validation.',
      table: { category: 'Other', defaultValue: { summary: 'false' } },
    },
    onChange: {
      control: false,
      description:
        'Raw DOM change event handler. Prefer `onInputChange` for a cleaner string-only callback.',
      table: { category: 'Other', type: { summary: 'ChangeEventHandler' } },
    },

    // Hide standard HTML attributes that add noise without value
    autoFocus: { table: { disable: true } },
    tabIndex: { table: { disable: true } },
    form: { table: { disable: true } },
    autoComplete: { table: { disable: true } },
  },
  parameters: {
    layout: 'padded',
    docs: {
      page,
    },
  },
}

export default meta

export const Introduction: StoryFn<AutocompleteProps> = (args) => (
  <Autocomplete {...args} />
)

Introduction.args = {
  options: [
    'Aluminium',
    'Chromium',
    'Cobalt',
    'Copper',
    'Iron',
    'Lead',
    'Magnesium',
    'Molybdenum',
    'Nickel',
    'Platinum',
    'Silicon',
    'Tin',
    'Titanium',
    'Zinc',
  ],
}

Introduction.parameters = {
  docs: {
    description: {
      story:
        'Basic usage with a string array. The input filters options as you type and shows the selected value when you pick one.',
    },
  },
}

export const Overview: StoryFn<AutocompleteProps> = () => {
  const elements = [
    'Aluminium',
    'Copper',
    'Iron',
    'Lead',
    'Nickel',
    'Tin',
    'Titanium',
    'Zinc',
  ]
  return (
    <Stack align="stretch" direction="column">
      <Autocomplete
        label="Element"
        options={elements}
        placeholder="Search elements"
      />
      <Autocomplete
        label="Element (invalid)"
        options={elements}
        placeholder="Search elements"
        invalid
        helperMessage="Choose an element from the list"
      />
    </Stack>
  )
}

export const Controlled: StoryFn = () => {
  const elements = [
    'Aluminium',
    'Copper',
    'Iron',
    'Lead',
    'Nickel',
    'Tin',
    'Titanium',
    'Zinc',
  ]
  const [value, setValue] = useState<string | undefined>()
  return (
    <Autocomplete
      label="Element"
      options={elements}
      placeholder="Search elements"
      value={value}
      onValueChange={setValue}
      helperMessage={value ? `Selected: ${value}` : 'Nothing selected yet'}
    />
  )
}

Controlled.parameters = {
  docs: {
    description: {
      story:
        'Use `value` + `onValueChange` for controlled state. `onValueChange` fires with the selected option when the user picks from the list. The helper message updates to show the current value.',
    },
  },
}

export const Invalid: StoryFn<AutocompleteProps> = () => {
  const elements = [
    'Aluminium',
    'Copper',
    'Iron',
    'Lead',
    'Nickel',
    'Tin',
    'Titanium',
    'Zinc',
  ]
  return (
    <Autocomplete
      label="Element"
      options={elements}
      placeholder="Search elements"
      invalid
      helperMessage="This field is required"
    />
  )
}

Invalid.parameters = {
  docs: {
    description: {
      story:
        '`invalid` applies error styling. Pair it with `helperMessage` to say what needs fixing, and it is announced as an alert when it appears.',
    },
  },
}

export const States: StoryFn<AutocompleteProps> = () => {
  const elements = [
    'Aluminium',
    'Copper',
    'Iron',
    'Lead',
    'Nickel',
    'Tin',
    'Titanium',
    'Zinc',
  ]
  return (
    <Stack align="stretch" direction="column">
      <Autocomplete
        label="Default"
        options={elements}
        placeholder="Search elements"
      />
      <Autocomplete
        label="Disabled"
        options={elements}
        value="Copper"
        disabled
      />
      <Autocomplete
        label="Read only"
        options={elements}
        value="Copper"
        readOnly
      />
    </Stack>
  )
}

States.parameters = {
  docs: {
    description: {
      story:
        'An autocomplete can be default, disabled or read only. A disabled field cannot be focused or changed and is left out of form submission. A read only field keeps its value and can be focused, but cannot be changed and does not open its list.',
    },
  },
}

export const ObjectOptions: StoryFn = () => {
  type Well = { id: string; name: string }
  const wells: Well[] = [
    { id: 'w1', name: 'Gullfaks A' },
    { id: 'w2', name: 'Statfjord B' },
    { id: 'w3', name: 'Troll C' },
    { id: 'w4', name: 'Johan Sverdrup' },
    { id: 'w5', name: 'Ekofisk' },
  ]
  const [selected, setSelected] = useState<Well | undefined>()
  return (
    <Autocomplete<Well>
      label="Well"
      options={wells}
      getOptionLabel={(w) => w.name}
      value={selected}
      onValueChange={setSelected}
      placeholder="Search wells"
      helperMessage={
        selected
          ? `Selected: ${selected.name} (ID: ${selected.id})`
          : 'Select a well'
      }
    />
  )
}

ObjectOptions.parameters = {
  docs: {
    description: {
      story: `When your options are objects instead of strings, provide \`getOptionLabel\` to tell the component which field to display and search by. \`onValueChange\` returns the full object. Notice the helper message shows both the name and the \`id\` field, which you would not have with a plain string list.`,
    },
  },
}

export const CustomOptionRendering: StoryFn = () => {
  type Well = { id: string; name: string; type: string }
  const wells: Well[] = [
    { id: 'w1', name: 'Gullfaks A', type: 'Fixed platform' },
    { id: 'w2', name: 'Statfjord B', type: 'Fixed platform' },
    { id: 'w3', name: 'Troll C', type: 'Semi-submersible' },
    { id: 'w4', name: 'Johan Sverdrup', type: 'Fixed platform' },
    { id: 'w5', name: 'Ekofisk', type: 'Jackup' },
  ]
  const [selected, setSelected] = useState<Well | undefined>()
  return (
    <Autocomplete<Well>
      label="Well"
      options={wells}
      getOptionLabel={(w) => w.name}
      optionsFilter={(w, input) =>
        w.name.toLowerCase().includes(input.toLowerCase()) ||
        w.type.toLowerCase().includes(input.toLowerCase())
      }
      renderOption={(w, { isSelected }) => (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--eds-spacing-4xs)',
          }}
        >
          <span
            style={{
              fontWeight: isSelected
                ? 'var(--eds-font-weight-medium)'
                : undefined,
            }}
          >
            {w.name}
          </span>
          <span
            style={{
              fontSize: 'var(--eds-typography-label-sm-font-size)',
              lineHeight: 'var(--eds-typography-label-sm-line-height)',
              color: 'var(--eds-text-secondary)',
            }}
          >
            {w.type}
          </span>
        </div>
      )}
      value={selected}
      onValueChange={setSelected}
      placeholder="Search wells"
      helperMessage={
        selected ? `Type: ${selected.type}` : 'Pick a well to see its type'
      }
    />
  )
}

CustomOptionRendering.parameters = {
  docs: {
    description: {
      story: `Use \`renderOption\` to show richer content per row, such as icons, subtitles and badges. \`getOptionLabel\` controls what appears in the input field after selection. \`optionsFilter\` controls what is searchable. Here it matches on both name and platform type, so try typing "fixed" or "semi".`,
    },
  },
}

export const DisabledOptions: StoryFn = () => {
  const elements = [
    'Aluminium',
    'Copper',
    'Iron',
    'Lead',
    'Nickel',
    'Tin',
    'Titanium',
    'Zinc',
  ]
  return (
    <Autocomplete
      label="Element"
      options={elements}
      placeholder="Search elements"
      optionDisabled={(option) => ['Lead', 'Tin'].includes(option)}
      helperMessage="Lead and Tin are disabled"
    />
  )
}

DisabledOptions.parameters = {
  docs: {
    description: {
      story:
        'Use `optionDisabled` to prevent specific options from being selected. Disabled options are still visible and keyboard-navigable but cannot be chosen.',
    },
  },
}

export const AllowCustomValue: StoryFn = () => {
  const elements = [
    'Aluminium',
    'Copper',
    'Iron',
    'Lead',
    'Nickel',
    'Tin',
    'Titanium',
    'Zinc',
  ]
  const [options, setOptions] = useState(elements)
  const [selected, setSelected] = useState<string | undefined>()
  return (
    <Autocomplete
      label="Element"
      options={options}
      placeholder="Search or add element"
      allowCustomValue
      value={selected}
      onValueChange={setSelected}
      onCustomValueConfirm={(newValue) => {
        setOptions((prev) => [...prev, newValue])
        setSelected(newValue)
      }}
      helperMessage={
        selected
          ? `Selected: ${selected}`
          : 'Type a value not in the list to add it'
      }
    />
  )
}

AllowCustomValue.parameters = {
  docs: {
    description: {
      story: `Use \`allowCustomValue\` to let users type and confirm a value not in the list. \`onCustomValueConfirm\` fires with the typed string. Use it to add the new value to your list and update the selection. Note: \`onValueChange\` is only called for existing list options; \`onCustomValueConfirm\` handles new values.`,
    },
  },
}

export const Loading: StoryFn = () => (
  <Autocomplete
    label="Element"
    options={[]}
    placeholder="Search elements"
    loading
    helperMessage="Fetching options from server"
  />
)

Loading.parameters = {
  docs: {
    description: {
      story:
        'Set `loading` while fetching async options. A spinner is shown in the field and a loading message in the list. Combine with `onInputChange` to trigger server-side search as the user types.',
    },
  },
}

export const Async: StoryFn = () => {
  type Country = {
    name: { common: string; official: string }
    population: number
    capital: string[]
    flags: { png: string; svg: string; alt: string }
  }

  const [options, setOptions] = useState<Country[]>([])
  const [loading, setLoading] = useState(false)
  const [selected, setSelected] = useState<Country | undefined>()
  const debounce = useRef<ReturnType<typeof setTimeout>>(null)

  useEffect(() => {
    return () => {
      if (debounce.current) clearTimeout(debounce.current)
    }
  }, [])

  const handleInputChange = (input: string) => {
    if (debounce.current) clearTimeout(debounce.current)
    if (input.length < 2) {
      setOptions([])
      return
    }
    debounce.current = setTimeout(() => {
      setLoading(true)
      const controller = new AbortController()
      fetch(`https://restcountries.com/v3.1/name/${input}`, {
        signal: controller.signal,
      })
        .then((r) =>
          r.ok ? r.json() : Promise.reject(new Error(r.statusText)),
        )
        .then((data: Country[]) => {
          setOptions(data)
          setLoading(false)
        })
        .catch(() => {
          setOptions([])
          setLoading(false)
        })
    }, 400)
  }

  return (
    <Autocomplete<Country>
      label="Country"
      options={options}
      loading={loading}
      getOptionLabel={(c) => c.name.common}
      optionsFilter={() => true}
      onInputChange={handleInputChange}
      value={selected}
      onValueChange={setSelected}
      placeholder="Type at least 2 characters…"
      noOptionsText="No countries found"
      renderOption={(c) => (
        <div
          style={{
            display: 'flex',
            gap: 'var(--eds-spacing-sm)',
            alignItems: 'center',
          }}
        >
          <img
            src={c.flags.svg}
            alt=""
            style={{ width: 'var(--eds-spacing-3xl)' }}
          />
          <div>
            <div>{c.name.common}</div>
            <div
              style={{
                fontSize: 'var(--eds-typography-label-sm-font-size)',
                lineHeight: 'var(--eds-typography-label-sm-line-height)',
                color: 'var(--eds-text-secondary)',
              }}
            >
              {c.capital?.[0]} · {new Intl.NumberFormat().format(c.population)}
            </div>
          </div>
        </div>
      )}
      helperMessage={
        selected
          ? `Selected: ${selected.name.official}`
          : 'Start typing to search'
      }
    />
  )
}

Async.parameters = {
  docs: {
    description: {
      story: `Server-side search pattern: pass \`optionsFilter={() => true}\` to skip local filtering, use \`onInputChange\` to trigger fetches, and toggle \`loading\` while waiting. The debounce avoids a request on every keystroke. \`renderOption\` adds richer rows without affecting what is searched or displayed in the input.`,
    },
  },
}

export const WithReactHookForm: StoryFn = () => {
  const elements = [
    'Aluminium',
    'Copper',
    'Iron',
    'Lead',
    'Nickel',
    'Tin',
    'Titanium',
    'Zinc',
  ]
  type Well = { id: string; name: string }
  type FormValues = { element: string | undefined; well: Well | undefined }
  const wells: Well[] = [
    { id: 'w1', name: 'Gullfaks A' },
    { id: 'w2', name: 'Statfjord B' },
    { id: 'w3', name: 'Troll C' },
    { id: 'w4', name: 'Johan Sverdrup' },
  ]

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: { element: undefined, well: undefined },
  })

  const [submitted, setSubmitted] = useState<FormValues | null>(null)

  return submitted ? (
    <div style={{ maxWidth: '480px' }}>
      <Banner tone="success">
        <Banner.Icon>
          <Icon data={check_circle_outlined} />
        </Banner.Icon>
        <Banner.Message>
          🎉 All done! You picked {submitted.element}
          {submitted.well ? ` at ${submitted.well.name}` : ''}.
        </Banner.Message>
        <Banner.Actions>
          <Button
            variant="secondary"
            onClick={() => {
              setSubmitted(null)
              reset()
            }}
          >
            Start over
          </Button>
        </Banner.Actions>
      </Banner>
    </div>
  ) : (
    <form
      onSubmit={handleSubmit((data) => setSubmitted(data))}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--eds-spacing-md)',
        maxWidth: '320px',
      }}
    >
      <Controller
        control={control}
        name="element"
        rules={{ required: 'Select an element' }}
        render={({ field }) => (
          <Autocomplete
            label="Element"
            options={elements}
            value={field.value}
            onValueChange={field.onChange}
            invalid={!!errors.element}
            helperMessage={errors.element?.message}
            placeholder="Search elements"
          />
        )}
      />
      <Controller
        control={control}
        name="well"
        render={({ field }) => (
          <Autocomplete<Well>
            label="Well (optional)"
            options={wells}
            getOptionLabel={(w) => w.name}
            getOptionValue={(w) => w.id}
            value={field.value}
            onValueChange={field.onChange}
            placeholder="Search wells"
          />
        )}
      />
      <Button type="submit">Submit</Button>
    </form>
  )
}

WithReactHookForm.parameters = {
  docs: {
    description: {
      story: `Use \`Controller\` from react-hook-form and wire \`value\` / \`onValueChange\` to \`field.value\` / \`field.onChange\`. Deleting all the text also resets the form value. \`invalid\` and \`helperMessage\` connect validation errors. A valid submit shows a success banner with a button to start over.`,
    },
  },
}

export const DensityModes: StoryFn = () => {
  const elements = [
    'Aluminium',
    'Copper',
    'Iron',
    'Lead',
    'Nickel',
    'Tin',
    'Titanium',
    'Zinc',
  ]
  return (
    <div style={{ display: 'flex', gap: 'var(--eds-spacing-3xl)' }}>
      {(['compact', 'comfortable', 'relaxed'] as const).map((density) => (
        <div key={density} data-density={density} style={{ width: '320px' }}>
          <Autocomplete
            label={density.charAt(0).toUpperCase() + density.slice(1)}
            options={elements}
            placeholder="Search elements"
          />
        </div>
      ))}
    </div>
  )
}

DensityModes.parameters = {
  docs: {
    description: {
      story:
        'Set `data-density` on a parent element to change the size. The default is comfortable. The dropdown items follow the density as well.',
    },
  },
}
