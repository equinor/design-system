/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { useState } from 'react'
import {
  render,
  fireEvent,
  screen,
  within,
  waitFor,
} from '@testing-library/react'
import '@testing-library/jest-dom'
import userEvent from '@testing-library/user-event'
import styled from 'styled-components'
import { Autocomplete } from '.'
import { EdsProvider } from '../EdsProvider'

const itemObjects = [{ label: 'One' }, { label: 'Two' }, { label: 'Three' }]
const items = ['One', 'Two', 'Three']
const labelText = 'Select label test'

const mockResizeObserver = jest.fn(() => ({
  observe: jest.fn(),
  disconnect: jest.fn(),
  unobserve: jest.fn(),
}))

jest.mock('@tanstack/react-virtual', () => ({
  useVirtualizer: jest.fn((options) => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
    const count = options?.count || 3
    const items = Array.from({ length: count }, (_, index) => ({
      index,
      start: index * 48,
      size: 48,
      key: index,
    }))

    return {
      getVirtualItems: () => items,
      getTotalSize: () => count * 48,
      scrollToIndex: jest.fn(),
      measureElement: jest.fn(),
      measure: jest.fn(),
    }
  }),
}))

beforeAll(() => {
  window.ResizeObserver = mockResizeObserver

  //https://github.com/TanStack/virtual/issues/641
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  //@ts-ignore
  Element.prototype.getBoundingClientRect = jest.fn(() => {
    return {
      width: 120,
      height: 120,
      top: 0,
      left: 0,
      bottom: 0,
      right: 0,
    }
  })
})

const waitForVirtualizedOptions = async (
  optionsList: HTMLElement,
  expectedCount: number,
) => {
  await waitFor(
    () => {
      const options = within(optionsList).queryAllByRole('option')
      expect(options.length).toBeGreaterThanOrEqual(expectedCount)
    },
    { timeout: 3000 },
  )

  const options = within(optionsList).getAllByRole('option')

  const validOptions = options.filter((option) => {
    const text = option.textContent?.trim()
    return text && text.length > 0
  })

  return validOptions.slice(0, expectedCount)
}

const StyledAutocomplete = styled(Autocomplete)`
  clip-path: unset;
`

describe('Autocomplete', () => {
  it('Matches snapshot', async () => {
    const { container } = render(
      <Autocomplete options={items} label={labelText} />,
    )

    const autocomplete = screen.getAllByLabelText(labelText)
    const input = autocomplete[0]

    fireEvent.click(input)

    const openAutocomplete = await screen.findAllByLabelText(labelText)
    const optionsList = openAutocomplete[1]

    await waitFor(() => {
      expect(optionsList).toBeInTheDocument()
    })

    // Replace auto-generated IDs with static values for deterministic snapshots
    const htmlString = container.innerHTML
    const normalizedHtml = htmlString
      .replace(/id="downshift-[^"]*"/g, 'id="downshift-test-id"')
      .replace(
        /aria-labelledby="downshift-[^"]*"/g,
        'aria-labelledby="downshift-test-label-id"',
      )
      .replace(
        /aria-controls="downshift-[^"]*"/g,
        'aria-controls="downshift-test-controls"',
      )
      .replace(/for="downshift-[^"]*"/g, 'for="downshift-test-id"')

    expect(normalizedHtml).toMatchSnapshot()
  })
  it('Has provided label', async () => {
    render(<Autocomplete label={labelText} options={items} />)

    // The same label is used for both the input field and the list of options
    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0]
    const optionsList = labeledNodes[1]

    expect(input).toBeDefined()
    expect(input).toHaveAccessibleName(labelText)
    expect(input.nodeName).toBe('INPUT')

    expect(optionsList).toBeDefined()
    expect(optionsList).toHaveAccessibleName(labelText)
    expect(optionsList.nodeName).toBe('UL')
  })

  it('Preserves user-provided id on the input element', () => {
    render(<Autocomplete id="my-custom-id" label={labelText} options={items} />)
    const input = screen.getAllByLabelText(labelText)[0]
    expect(input).toHaveAttribute('id', 'my-custom-id')
  })

  it('Maintains label-input association when custom id is provided', () => {
    render(<Autocomplete id="my-custom-id" label={labelText} options={items} />)
    // getByRole finds the input via its associated label, confirming the for/id link works
    expect(screen.getByRole('combobox', { name: labelText })).toHaveAttribute(
      'id',
      'my-custom-id',
    )
  })

  it('Has provided ReactNode label', async () => {
    render(<Autocomplete label={<div>{labelText}</div>} options={items} />)

    // The same label is used for both the input field and the list of options
    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0]
    const optionsList = labeledNodes[1]

    expect(input).toBeDefined()
    expect(input).toHaveAccessibleName(labelText)
    expect(input.nodeName).toBe('INPUT')

    expect(optionsList).toBeDefined()
    expect(optionsList).toHaveAccessibleName(labelText)
    expect(optionsList.nodeName).toBe('UL')
  })

  it('Has provided option label', async () => {
    const labler = (text: string) => `${text}+1`
    render(
      <Autocomplete
        options={itemObjects}
        label={labelText}
        optionLabel={(item) => labler(item.label)}
      />,
    )
    const labeledNodes = await screen.findAllByLabelText(labelText)
    const optionsList = labeledNodes[1]

    const buttonNode = await screen.findByLabelText('toggle options', {
      selector: 'button',
    })
    expect(optionsList.childNodes).toHaveLength(0)

    fireEvent.click(buttonNode)
    const options = await waitForVirtualizedOptions(optionsList, 3)

    expect(
      within(options[0]).getByText(labler(itemObjects[0].label)),
    ).toBeDefined()
    expect(
      within(options[1]).getByText(labler(itemObjects[1].label)),
    ).toBeDefined()
    expect(
      within(options[2]).getByText(labler(itemObjects[2].label)),
    ).toBeDefined()
  })

  it('Can render custom items with optionComponent', async () => {
    type Item = {
      label: string
    }
    function CustomItem(option: Item) {
      const { label } = option
      return <h1>{label}</h1>
    }
    render(
      <Autocomplete
        options={itemObjects}
        label={labelText}
        optionLabel={(item) => item.label}
        optionComponent={CustomItem}
      />,
    )
    const labeledNodes = await screen.findAllByLabelText(labelText)
    const optionsList = labeledNodes[1]

    const buttonNode = await screen.findByLabelText('toggle options', {
      selector: 'button',
    })
    expect(optionsList.childNodes).toHaveLength(0)

    fireEvent.click(buttonNode)
    const options = await waitForVirtualizedOptions(optionsList, 3)

    expect(within(options[0]).getByText(itemObjects[0].label)).toBeDefined()
    const heading = screen.getByText(itemObjects[0].label)
    expect(heading.nodeName).toBe('H1')
  })

  it('Can be disabled', async () => {
    render(<Autocomplete label={labelText} options={items} disabled />)
    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0]

    expect(input).toBeDisabled()
  })

  it('Can preselect specific options', async () => {
    render(
      <Autocomplete
        options={items}
        label={labelText}
        initialSelectedOptions={['One', 'Two']}
        multiple
      />,
    )
    const input = await screen.findByPlaceholderText('2/3 selected')
    fireEvent.click(input)

    await waitFor(() => {
      const checkboxes = screen.queryAllByRole('checkbox')
      expect(checkboxes.length).toBeGreaterThan(0)
    })

    const checkboxes = await screen.findAllByRole('checkbox')
    const checked = checkboxes.filter((x) => x.hasAttribute('checked'))

    expect(input).toBeDefined()
    expect(checked.length).toBe(2)
  })

  it('Can select all options', async () => {
    const onChange = jest.fn()
    render(
      <StyledAutocomplete
        //a bug in styled-components 6.1.8 breaks the conditional type for optionLabel when using styled(Autocomplete)
        optionLabel={(option: unknown) => option as string}
        label={labelText}
        options={items}
        data-testid="styled-autocomplete"
        multiple={true}
        allowSelectAll={true}
        onOptionsChange={onChange}
      />,
    )

    const labeledNodes = await screen.findAllByLabelText(labelText)
    const optionsList = labeledNodes[1]

    const buttonNode = await screen.findByLabelText('toggle options', {
      selector: 'button',
    })

    fireEvent.click(buttonNode)

    await waitFor(() => {
      const options = within(optionsList).queryAllByRole('option')
      expect(options.length).toBeGreaterThanOrEqual(3)
    })

    const options = within(optionsList).getAllByRole('option')

    const selectAllOption =
      options.find(
        (option) =>
          option.textContent?.includes('Select all') ||
          option.getAttribute('data-testid') === 'select-all',
      ) || options[0]

    fireEvent.click(selectAllOption)

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith({ selectedItems: items })
    })

    fireEvent.click(selectAllOption)

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith({ selectedItems: [] })
    })
  })

  it('Can deselect complex options', async () => {
    const onChange = jest.fn()
    const opts = [
      { label: 'Its', value: 'relationship' },
      { label: 'Complicated', value: 'status' },
    ]
    render(
      <Autocomplete
        optionLabel={(o) => o.label}
        itemToKey={(item) => item?.value}
        label={labelText}
        options={opts}
        data-testid="styled-autocomplete"
        multiple={true}
        onOptionsChange={onChange}
        selectedOptions={[
          {
            label: 'Its',
            value: 'relationship',
          },
        ]}
      />,
    )

    const labeledNodes = await screen.findAllByLabelText(labelText)
    const optionsList = labeledNodes[1]

    const buttonNode = await screen.findByLabelText('toggle options', {
      selector: 'button',
    })

    fireEvent.click(buttonNode)

    await waitFor(() => {
      const options = within(optionsList).queryAllByRole('option')
      expect(options.length).toBeGreaterThanOrEqual(2)
    })

    const options = within(optionsList).getAllByRole('option')
    const firstValidOption = options.find((option) => {
      const text = option.textContent?.trim()
      return text && text.length > 0 && text !== ''
    })

    if (firstValidOption) {
      fireEvent.click(firstValidOption)
    }

    await waitFor(() => {
      expect(onChange).toHaveBeenCalledWith({ selectedItems: [] })
    })
  })

  it('Can open the options on button click', async () => {
    render(<Autocomplete options={items} label={labelText} />)

    const labeledNodes = await screen.findAllByLabelText(labelText)
    const optionsList = labeledNodes[1]

    const buttonNode = await screen.findByLabelText('toggle options', {
      selector: 'button',
    })
    expect(optionsList.childNodes).toHaveLength(0)

    fireEvent.click(buttonNode)

    await waitForVirtualizedOptions(optionsList, 3)
  })

  type ControlledProps = {
    onOptionsChange: () => void
  }

  const ControlledAutoComplete = ({ onOptionsChange }: ControlledProps) => {
    const [selected, setSelected] = useState<string[]>([])
    return (
      <Autocomplete
        multiple
        options={items}
        label={labelText}
        selectedOptions={selected}
        onOptionsChange={(changes) => {
          setSelected(changes.selectedItems)
          onOptionsChange()
        }}
      />
    )
  }

  it('Can be a controlled component', async () => {
    const handleChange = jest.fn()
    render(<ControlledAutoComplete onOptionsChange={handleChange} />)
    const labeledNodes = await screen.findAllByLabelText(labelText)
    const optionsList = labeledNodes[1]
    const buttonNode = await screen.findByLabelText('toggle options', {
      selector: 'button',
    })

    await waitFor(() => {
      expect(handleChange).toHaveBeenCalledTimes(0)
    })
    fireEvent.click(buttonNode)

    const options = await waitForVirtualizedOptions(optionsList, 3)
    fireEvent.click(options[2])

    await waitFor(() => {
      expect(handleChange).toHaveBeenCalledTimes(1)
    })
  })

  it('Can filter results by input value', async () => {
    render(<Autocomplete options={items} label={labelText} />)
    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0]
    const optionsList = labeledNodes[1]

    const buttonNode = await screen.findByLabelText('toggle options', {
      selector: 'button',
    })
    expect(optionsList.childNodes).toHaveLength(0)

    fireEvent.click(buttonNode)

    await waitForVirtualizedOptions(optionsList, 3)

    fireEvent.change(input, {
      target: { value: 'ree' },
    })

    await waitFor(() => {
      const options = within(optionsList).queryAllByRole('option')
      const validOptions = options.filter((option) => {
        const text = option.textContent?.trim()
        return text && text.includes('Three')
      })
      expect(validOptions.length).toBeGreaterThanOrEqual(1)
    })

    const allOptions = within(optionsList).getAllByRole('option')
    const filteredOptions = allOptions.filter((option) => {
      const text = option.textContent?.trim()
      return text && text.includes('Three')
    })

    expect(filteredOptions.length).toBeGreaterThanOrEqual(1)
    expect(filteredOptions[0]).toHaveTextContent('Three')
  })

  it('Second option is first when first option is disabled', async () => {
    render(
      <Autocomplete
        options={items}
        label={labelText}
        optionDisabled={(item) => item === items[0]}
      />,
    )

    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0]
    const optionsList = labeledNodes[1]

    fireEvent.keyDown(input, { key: 'ArrowDown' })

    await waitFor(() => {
      const options = within(optionsList).queryAllByRole('option')
      expect(options.length).toBeGreaterThan(0)
    })

    const options = within(optionsList).getAllByRole('option')
    expect(options).toHaveLength(2) // since one option is disabled
    expect(await within(options[0]).findByText(items[1])).toBeDefined()

    const withDisabledOptions = await within(optionsList).findAllByRole(
      'option',
      {
        hidden: true,
      },
    )
    expect(withDisabledOptions[0]).toHaveAttribute('aria-hidden')
    expect(
      await within(withDisabledOptions[0]).findByText(items[0]),
    ).toBeDefined()
  })

  it('Clears the input text on blur when no option is selected', async () => {
    render(<Autocomplete options={items} label={labelText} />)
    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0]

    fireEvent.change(input, {
      target: { value: 'ree' },
    })

    fireEvent.blur(input)
    expect(input).toHaveValue('')
  })

  it('Correctly handles keypresses up/down when all options are disabled', async () => {
    render(
      <Autocomplete
        options={items}
        label={labelText}
        // Somewhat contrived condition to emulate a scenario where an undefined item would return true for the 'option' being disabled
        optionDisabled={(item) => item !== items[0]}
      />,
    )
    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0]
    const optionsList = labeledNodes[1]

    fireEvent.keyDown(input, { key: 'ArrowDown' })

    await waitFor(() => {
      const options = within(optionsList).queryAllByRole('option')
      expect(options.length).toBeGreaterThan(0)
    })

    const options = within(optionsList).getAllByRole('option')
    expect(options).toHaveLength(1) // since all but one options are disabled

    fireEvent.change(input, {
      target: { value: 'asfsggsdhfj' },
    })

    await waitFor(() => {
      const optionsAfterSearch = within(optionsList).queryAllByRole('option')
      expect(optionsAfterSearch).toHaveLength(0) // since all are filtered out
    })

    // Prevent regression: key up/down when options are disabled causes infinite loop
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.blur(input)
    expect(input).toHaveValue('')
  })

  it('Can extend the css for the component & props are passed correctly to input', async () => {
    const { container } = render(
      <StyledAutocomplete
        optionLabel={(option: unknown) => option as string}
        label="test"
        options={items}
        data-testid="styled-autocomplete"
        style={{ margin: '3px' }}
      />,
    )

    const autocomplete = await screen.findByTestId('styled-autocomplete')

    // CSS testing requires access to container - this is a legitimate testing pattern
    // eslint-disable-next-line testing-library/no-node-access
    expect(container.firstChild).toHaveStyle('margin: 3px')
    expect(autocomplete.nodeName).toBe('INPUT')
  })
})
describe('Autocomplete: Add new options feature', () => {
  it('Can add new options', async () => {
    const onChange = jest.fn()
    const onAddNewOption = jest.fn()
    render(
      <StyledAutocomplete
        label={labelText}
        options={items}
        data-testid="styled-autocomplete"
        onOptionsChange={onChange}
        onAddNewOption={onAddNewOption}
      />,
    )

    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0]
    const optionsList = labeledNodes[1]

    const buttonNode = await screen.findByLabelText('toggle options', {
      selector: 'button',
    })

    fireEvent.click(buttonNode)
    fireEvent.change(input, {
      target: { value: 'New option' },
    })

    const options = await within(optionsList).findAllByRole('option')
    fireEvent.click(options[0])

    await waitFor(() => {
      expect(onAddNewOption).toHaveBeenNthCalledWith(1, 'New option')
    })
  })

  it('Can add new option using arrow down and Enter key', async () => {
    const onAddNewOption = jest.fn()
    render(
      <StyledAutocomplete
        label={labelText}
        options={items}
        data-testid="styled-autocomplete"
        onAddNewOption={onAddNewOption}
      />,
    )

    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0]
    const optionsList = labeledNodes[1]
    const buttonNode = await screen.findByLabelText('toggle options', {
      selector: 'button',
    })

    fireEvent.click(buttonNode)
    fireEvent.change(input, {
      target: { value: 'New option via arrow+enter' },
    })

    const addOption = await within(optionsList).findByTestId('add-item')
    expect(addOption).toBeInTheDocument()

    // Use arrow down to highlight the add option, then Enter
    fireEvent.keyDown(input, { key: 'ArrowDown', code: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' })

    await waitFor(() => {
      expect(onAddNewOption).toHaveBeenCalledWith('New option via arrow+enter')
    })
  })

  it('Does not call onAddNewOption with empty string', async () => {
    const onAddNewOption = jest.fn()
    render(
      <StyledAutocomplete
        label={labelText}
        options={items}
        data-testid="styled-autocomplete"
        onAddNewOption={onAddNewOption}
      />,
    )

    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0]

    fireEvent.focus(input)
    fireEvent.change(input, {
      target: { value: '   ' },
    })

    fireEvent.keyDown(input, { key: 'Enter', code: 'Enter' })

    expect(onAddNewOption).not.toHaveBeenCalled()
  })

  it('Clears input after adding new option', async () => {
    const onAddNewOption = jest.fn()
    render(
      <StyledAutocomplete
        label={labelText}
        options={items}
        data-testid="styled-autocomplete"
        onAddNewOption={onAddNewOption}
      />,
    )

    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0] as HTMLInputElement
    const optionsList = labeledNodes[1]
    const buttonNode = await screen.findByLabelText('toggle options', {
      selector: 'button',
    })

    fireEvent.click(buttonNode)
    fireEvent.change(input, {
      target: { value: 'New option to clear' },
    })

    const options = await within(optionsList).findAllByRole('option')
    fireEvent.click(options[0])

    await waitFor(() => {
      expect(onAddNewOption).toHaveBeenCalledWith('New option to clear')
    })
    expect(input.value).toBe('')
  })

  it('Displays correct aria-label for add option', async () => {
    const onAddNewOption = jest.fn()
    render(
      <StyledAutocomplete
        label={labelText}
        options={items}
        data-testid="styled-autocomplete"
        onAddNewOption={onAddNewOption}
      />,
    )

    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0]
    const buttonNode = await screen.findByLabelText('toggle options', {
      selector: 'button',
    })

    fireEvent.click(buttonNode)
    fireEvent.change(input, {
      target: { value: 'Test option' },
    })

    const addOption = await screen.findByTestId('add-item')
    expect(addOption).toHaveAttribute(
      'aria-label',
      'Add new option: Test option',
    )
  })

  it('Does not show add option when onAddNewOption is not provided', async () => {
    render(
      <StyledAutocomplete
        label={labelText}
        options={items}
        data-testid="styled-autocomplete"
        // no onAddNewOption prop
      />,
    )

    const labeledNodes = await screen.findAllByLabelText(labelText)
    const input = labeledNodes[0]
    const buttonNode = await screen.findByLabelText('toggle options', {
      selector: 'button',
    })

    fireEvent.click(buttonNode)
    fireEvent.change(input, {
      target: { value: 'Should not show add option' },
    })

    const addOption = screen.queryByTestId('add-item')
    expect(addOption).not.toBeInTheDocument()
  })
})

describe('Autocomplete: Scroll position and navigation memory', () => {
  const longItemsList = Array.from({ length: 20 }, (_, i) => `Option ${i + 1}`)
  const uniqueLabelText = 'Scroll test autocomplete'

  it('Maintains selected option when reopening single-select', async () => {
    const AutocompleteWithState = () => {
      const [selectedItem, setSelectedItem] = useState<string | null>(null)

      return (
        <Autocomplete
          label={uniqueLabelText}
          options={longItemsList}
          multiple={false}
          selectedOptions={selectedItem ? [selectedItem] : []}
          onOptionsChange={(changes) => {
            if (changes.selectedItems.length > 0) {
              setSelectedItem(changes.selectedItems[0])
            }
          }}
        />
      )
    }

    render(<AutocompleteWithState />)
    const input = screen.getByRole('combobox')

    // Open autocomplete and select option 5
    fireEvent.click(input)
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(20))

    for (let i = 0; i < 4; i++) {
      fireEvent.keyDown(input, { key: 'ArrowDown' })
    }
    fireEvent.keyDown(input, { key: 'Enter' })

    await waitFor(() =>
      expect(screen.queryByRole('option')).not.toBeInTheDocument(),
    )
    expect(input).toHaveValue('Option 5')

    // Reopen - should maintain selection
    fireEvent.click(input)
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(20))
    expect(input).toHaveValue('Option 5')
  })

  it('Keyboard navigation works correctly with preselected option', async () => {
    render(
      <Autocomplete
        label={uniqueLabelText}
        options={longItemsList}
        multiple={false}
        selectedOptions={['Option 5']}
      />,
    )

    const input = screen.getByRole('combobox')
    expect(input).toHaveValue('Option 5')

    fireEvent.click(input)
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(20))

    // Wait for scroll restoration (component uses 10ms setTimeout for scroll positioning)
    await new Promise((resolve) => setTimeout(resolve, 50))

    // Get current highlighted option ID
    const currentHighlightedId = input.getAttribute('aria-activedescendant')
    expect(currentHighlightedId).toBeTruthy()

    // Verify the selected option (Option 5) is visible in the dropdown
    expect(screen.getByRole('option', { name: 'Option 5' })).toBeDefined()

    // Test arrow down navigation from current position
    fireEvent.keyDown(input, { key: 'ArrowDown' })

    await waitFor(() => {
      const newHighlightedId = input.getAttribute('aria-activedescendant')
      expect(newHighlightedId).not.toBe(currentHighlightedId)
    })

    // Test arrow up navigation goes back
    fireEvent.keyDown(input, { key: 'ArrowUp' })
    await waitFor(() => {
      expect(input.getAttribute('aria-activedescendant')).toBe(
        currentHighlightedId,
      )
    })
  })

  it('Handles empty selection correctly', async () => {
    render(
      <Autocomplete
        label={uniqueLabelText}
        options={longItemsList}
        multiple={false}
      />,
    )

    const input = screen.getByRole('combobox')

    fireEvent.click(input)
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(20))
    expect(input).toHaveAttribute('aria-activedescendant')

    fireEvent.keyDown(input, { key: 'Escape' })
    await waitFor(() =>
      expect(screen.queryByRole('option')).not.toBeInTheDocument(),
    )

    fireEvent.click(input)
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(20))
    expect(input).toHaveAttribute('aria-activedescendant')
  })

  it('Multiselect behavior remains unchanged', async () => {
    render(
      <Autocomplete
        label={uniqueLabelText}
        options={longItemsList}
        multiple={true}
      />,
    )

    const input = screen.getByRole('combobox')

    fireEvent.click(input)
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(20))

    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })
    fireEvent.keyDown(input, { key: 'ArrowDown' })
    fireEvent.keyDown(input, { key: 'Enter' })

    expect(screen.getAllByRole('option')).toHaveLength(20)
    expect(input).toHaveAttribute('placeholder', '2/20 selected')
  })

  it('Preserves behavior across open/close cycles', async () => {
    const AutocompleteWithState = () => {
      const [selectedItem, setSelectedItem] = useState<string>('Option 8')

      return (
        <Autocomplete
          label={uniqueLabelText}
          options={longItemsList}
          multiple={false}
          selectedOptions={[selectedItem]}
          onOptionsChange={(changes) => {
            if (changes.selectedItems.length > 0) {
              setSelectedItem(changes.selectedItems[0])
            }
          }}
        />
      )
    }

    render(<AutocompleteWithState />)
    const input = screen.getByRole('combobox')

    expect(input).toHaveValue('Option 8')

    fireEvent.click(input)
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(20))

    fireEvent.keyDown(input, { key: 'Escape' })
    await waitFor(() =>
      expect(screen.queryByRole('option')).not.toBeInTheDocument(),
    )

    fireEvent.click(input)
    await waitFor(() => expect(screen.getAllByRole('option')).toHaveLength(20))

    expect(input).toHaveValue('Option 8')
  })

  it('Shows chips when selectionDisplay is set to chips', async () => {
    render(
      <Autocomplete
        label={labelText}
        options={items}
        multiple
        selectionDisplay="chips"
        initialSelectedOptions={['One', 'Two']}
      />,
    )

    const chip1 = await screen.findByText('One')
    const chip2 = await screen.findByText('Two')

    expect(chip1).toBeInTheDocument()
    expect(chip2).toBeInTheDocument()
  })

  it('Shows + N more chips if chipCount is set', async () => {
    render(
      <Autocomplete
        label={labelText}
        options={items}
        multiple
        selectionDisplay="chips"
        chipCount={1}
        initialSelectedOptions={['One', 'Two']}
      />,
    )

    const chip1 = await screen.findByText('One')
    const chip2 = await screen.findByText('+1 more')

    expect(chip1).toBeInTheDocument()
    expect(chip2).toBeInTheDocument()
  })

  it('Removes chip when clicking the chip remove button', async () => {
    const handleChange = jest.fn()
    render(
      <Autocomplete
        label={labelText}
        options={items}
        multiple
        selectionDisplay="chips"
        initialSelectedOptions={['One', 'Two']}
        onOptionsChange={handleChange}
      />,
    )

    const chip1 = await screen.findByText('One')
    expect(chip1).toBeInTheDocument()

    const closeIcons = screen.getAllByTitle('close')
    fireEvent.click(closeIcons[0])

    await waitFor(() => {
      expect(handleChange).toHaveBeenCalledWith({ selectedItems: ['Two'] })
    })
  })

  it('Moves focus to next chip when removing a chip with Enter key', async () => {
    render(
      <Autocomplete
        label={labelText}
        options={items}
        multiple
        selectionDisplay="chips"
        initialSelectedOptions={['One', 'Two', 'Three']}
      />,
    )

    const chip1 = await screen.findByText('One')
    const chip2 = await screen.findByText('Two')

    expect(chip1).toBeInTheDocument()
    expect(chip2).toBeInTheDocument()

    const chip1Button = screen.getByRole('button', { name: /One/i })
    chip1Button?.focus()
    fireEvent.keyDown(chip1Button, { key: 'Enter' })

    await waitFor(() => {
      expect(screen.queryByText('One')).not.toBeInTheDocument()
    })

    const chip2Button = screen.getByRole('button', { name: /Two/i })
    expect(chip2Button).toHaveFocus()
  })
})

describe('Autocomplete: Density mode', () => {
  it('Has 36px minHeight in comfortable density with multiple chips', () => {
    const { container } = render(
      <EdsProvider density="comfortable">
        <Autocomplete
          label={labelText}
          options={items}
          multiple
          selectionDisplay="chips"
        />
      </EdsProvider>,
    )

    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const inputContainer = container.querySelector(
      '[style*="min-height: 36px"]',
    )

    expect(inputContainer).toBeInTheDocument()
  })

  it('Has 24px minHeight in compact density with multiple chips', () => {
    const { container } = render(
      <EdsProvider density="compact">
        <Autocomplete
          label={labelText}
          options={items}
          multiple
          selectionDisplay="chips"
        />
      </EdsProvider>,
    )

    // eslint-disable-next-line testing-library/no-container, testing-library/no-node-access
    const inputContainer = container.querySelector(
      '[style*="min-height: 24px"]',
    )

    expect(inputContainer).toBeInTheDocument()
  })
})

describe('Autocomplete: Multiple input click area', () => {
  const renderWithChips = () =>
    render(
      <Autocomplete
        label={labelText}
        options={items}
        multiple
        selectionDisplay="chips"
        initialSelectedOptions={['One']}
      />,
    )

  it('Opens the menu and focuses the input when clicking the padding beside a chip', async () => {
    renderWithChips()
    const input = screen.getByRole('combobox')
    // eslint-disable-next-line testing-library/no-node-access
    const wrapper = input.parentElement?.parentElement as HTMLElement

    await userEvent.click(wrapper)

    expect(input).toHaveFocus()
    expect(input).toHaveAttribute('aria-expanded', 'true')
  })

  it('Keeps the menu open when clicking the padding while it is open', async () => {
    renderWithChips()
    const input = screen.getByRole('combobox')
    // eslint-disable-next-line testing-library/no-node-access
    const wrapper = input.parentElement?.parentElement as HTMLElement

    await userEvent.click(wrapper)
    await userEvent.click(wrapper)

    expect(input).toHaveFocus()
    expect(input).toHaveAttribute('aria-expanded', 'true')
  })

  it('Opens the menu and focuses the input when clicking the gap between chips', async () => {
    renderWithChips()
    const input = screen.getByRole('combobox')
    // eslint-disable-next-line testing-library/no-node-access
    const chipContainer = input.parentElement as HTMLElement

    await userEvent.click(chipContainer)

    expect(input).toHaveFocus()
    expect(input).toHaveAttribute('aria-expanded', 'true')
  })

  it('Removes a chip without opening the menu when clicking it', async () => {
    renderWithChips()
    const input = screen.getByRole('combobox')

    await userEvent.click(screen.getByText('One'))

    expect(screen.queryByText('One')).not.toBeInTheDocument()
    expect(input).toHaveAttribute('aria-expanded', 'false')
  })
})

describe('Autocomplete: onInputChange', () => {
  // Picking an option must not report the input value, which re-ran async
  // search (#4879). Typing, blur and clear still report it.
  const setup = (props: { multiple?: boolean } = {}) => {
    const onInputChange = jest.fn()
    render(
      <StyledAutocomplete
        label={labelText}
        options={items}
        onInputChange={onInputChange}
        {...props}
      />,
    )
    const input = screen.getByRole('combobox')
    return { onInputChange, input }
  }

  const pickOption = async (name: string) => {
    const option = await screen.findByRole('option', { name })
    await userEvent.click(option)
  }

  it('is called with the text the user types', async () => {
    const { onInputChange, input } = setup()
    await userEvent.type(input, 'Tw')
    expect(onInputChange).toHaveBeenLastCalledWith('Tw')
    expect(onInputChange).toHaveBeenCalledTimes(2)
  })

  it('is not called when an option is picked with a click', async () => {
    const { onInputChange, input } = setup()
    await userEvent.type(input, 'Tw')
    onInputChange.mockClear()
    await pickOption('Two')
    expect(input).toHaveValue('Two')
    expect(onInputChange).not.toHaveBeenCalled()
  })

  it('is not called when an option is picked with Enter', async () => {
    const { onInputChange, input } = setup()
    await userEvent.type(input, 'Tw')
    onInputChange.mockClear()
    await userEvent.keyboard('{ArrowDown}{Enter}')
    expect(input).toHaveValue('Two')
    expect(onInputChange).not.toHaveBeenCalled()
  })

  it('is called with an empty string when the field is cleared', async () => {
    const { onInputChange, input } = setup()
    await userEvent.type(input, 'Tw')
    await pickOption('Two')
    onInputChange.mockClear()
    await userEvent.click(screen.getByLabelText('clear options'))
    expect(input).toHaveValue('')
    expect(onInputChange).toHaveBeenCalledWith('')
  })

  it('is called when leaving the field resets typed text', async () => {
    const { onInputChange, input } = setup()
    await userEvent.type(input, 'Tw')
    onInputChange.mockClear()
    await userEvent.tab()
    expect(input).toHaveValue('')
    expect(onInputChange).toHaveBeenCalledWith('')
  })

  it('is not called when the input empties after a pick in multiple mode', async () => {
    const { onInputChange, input } = setup({ multiple: true })
    await userEvent.type(input, 'Tw')
    onInputChange.mockClear()
    await pickOption('Two')
    expect(onInputChange).not.toHaveBeenCalled()
  })
})
