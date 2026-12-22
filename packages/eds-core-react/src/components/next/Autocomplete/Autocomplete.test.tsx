// Note: many queries use { hidden: true } because jsdom renders the popover
// listbox as display:none (Popover API not implemented) and getByRole would
// otherwise throw. hidden:true bypasses the visibility filter.
import { useState } from 'react'
import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import '@testing-library/jest-dom'
import { axe } from 'jest-axe'
import { Autocomplete } from '.'

// jsdom does not implement the Popover API — mock showPopover/hidePopover and
// fire a toggle event so React's onToggle handler updates isOpen state.
const showPopoverMock = jest.fn(function (this: HTMLElement) {
  if (this.hasAttribute('data-popover-open')) return
  this.setAttribute('data-popover-open', '')
  const event = Object.assign(new Event('toggle', { bubbles: false }), {
    newState: 'open',
    oldState: 'closed',
  })
  this.dispatchEvent(event)
})
const hidePopoverMock = jest.fn(function (this: HTMLElement) {
  if (!this.hasAttribute('data-popover-open')) return
  this.removeAttribute('data-popover-open')
  const event = Object.assign(new Event('toggle', { bubbles: false }), {
    newState: 'closed',
    oldState: 'open',
  })
  this.dispatchEvent(event)
})

// eslint-disable-next-line @typescript-eslint/unbound-method
const originalMatches = HTMLElement.prototype.matches

beforeAll(() => {
  HTMLElement.prototype.showPopover = showPopoverMock
  HTMLElement.prototype.hidePopover = hidePopoverMock
  HTMLElement.prototype.scrollIntoView = jest.fn()
  HTMLElement.prototype.matches = function (
    this: HTMLElement,
    selector: string,
  ) {
    if (selector === ':popover-open')
      return this.hasAttribute('data-popover-open')
    return Element.prototype.matches.call(this, selector)
  }
})

afterAll(() => {
  HTMLElement.prototype.matches = originalMatches
})

afterEach(() => jest.clearAllMocks())

const options = ['Apple', 'Banana', 'Cherry', 'Date', 'Elderberry']

describe('Autocomplete (next)', () => {
  describe('Rendering', () => {
    it('renders with default props', () => {
      render(<Autocomplete label="Fruit" options={options} />)
      expect(screen.getByRole('combobox')).toBeInTheDocument()
    })

    it('renders label', () => {
      render(<Autocomplete label="Fruit" options={options} />)
      expect(screen.getByText('Fruit')).toBeInTheDocument()
    })

    it('renders placeholder', () => {
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          placeholder="Search..."
        />,
      )
      expect(screen.getByPlaceholderText('Search...')).toBeInTheDocument()
    })

    it('renders helper message', () => {
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          helperMessage="Select a fruit"
        />,
      )
      expect(screen.getByText('Select a fruit')).toBeInTheDocument()
    })

    it('listbox has popover="auto" attribute', () => {
      render(<Autocomplete label="Fruit" options={options} />)
      expect(screen.getByRole('listbox', { hidden: true })).toHaveAttribute(
        'popover',
        'auto',
      )
    })

    it('forwards ref to input element', () => {
      const ref = { current: null as HTMLInputElement | null }
      render(<Autocomplete ref={ref} label="Fruit" options={options} />)
      expect(ref.current).toBeInstanceOf(HTMLInputElement)
    })
  })

  describe('Styling', () => {
    it('applies className and style to the root wrapper element', () => {
      const { container } = render(
        <Autocomplete
          label="Fruit"
          options={options}
          className="custom-class"
          style={{ marginTop: '8px' }}
        />,
      )
      // eslint-disable-next-line testing-library/no-node-access
      expect(container.firstChild).toHaveClass('eds-autocomplete')
      // eslint-disable-next-line testing-library/no-node-access
      expect(container.firstChild).toHaveClass('custom-class')
      // eslint-disable-next-line testing-library/no-node-access
      expect(container.firstChild).toHaveStyle({ marginTop: '8px' })
    })
  })

  describe('Dropdown behavior', () => {
    it('calls showPopover on focus', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      expect(showPopoverMock).toHaveBeenCalled()
    })

    it('shows all options when opened', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      expect(screen.getAllByRole('option', { hidden: true })).toHaveLength(
        options.length,
      )
    })

    it('shows all options when reopened after selection', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      await user.click(
        screen.getByRole('option', { name: 'Apple', hidden: true }),
      )
      // Reopen
      await user.click(screen.getByRole('combobox'))
      expect(screen.getAllByRole('option', { hidden: true })).toHaveLength(
        options.length,
      )
    })

    it('filters options based on input value', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.type(screen.getByRole('combobox'), 'an')
      expect(
        screen.getByRole('option', { name: 'Banana', hidden: true }),
      ).toBeInTheDocument()
      expect(
        screen.queryByRole('option', { name: 'Apple', hidden: true }),
      ).not.toBeInTheDocument()
    })

    it('shows noOptionsText when no options match', async () => {
      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          noOptionsText="Nothing found"
        />,
      )
      await user.type(screen.getByRole('combobox'), 'zzz')
      expect(screen.getByText('Nothing found')).toBeInTheDocument()
    })

    it('calls hidePopover when option is selected', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      await user.click(
        screen.getByRole('option', { name: 'Apple', hidden: true }),
      )
      expect(hidePopoverMock).toHaveBeenCalled()
    })

    it('calls onValueChange with selected option', async () => {
      const onValueChange = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          onValueChange={onValueChange}
        />,
      )
      await user.click(screen.getByRole('combobox'))
      await user.click(
        screen.getByRole('option', { name: 'Apple', hidden: true }),
      )
      expect(onValueChange).toHaveBeenCalledWith('Apple')
    })

    it('sets input value to selected option', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      await user.click(
        screen.getByRole('option', { name: 'Apple', hidden: true }),
      )
      expect(screen.getByRole('combobox')).toHaveValue('Apple')
    })
  })

  describe('Keyboard navigation', () => {
    it('ArrowDown opens listbox and activates first option', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      await user.keyboard('{ArrowDown}')
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-activedescendant',
        expect.stringContaining('option-0'),
      )
    })

    it('ArrowDown moves to next option', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      await user.keyboard('{ArrowDown}{ArrowDown}')
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-activedescendant',
        expect.stringContaining('option-1'),
      )
    })

    it('ArrowUp opens listbox and activates last option', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      await user.keyboard('{ArrowUp}')
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-activedescendant',
        expect.stringContaining(`option-${options.length - 1}`),
      )
    })

    it('Escape closes the listbox', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      await user.keyboard('{Escape}')
      expect(hidePopoverMock).toHaveBeenCalled()
    })

    it('Enter selects the active option', async () => {
      const onValueChange = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          onValueChange={onValueChange}
        />,
      )
      await user.click(screen.getByRole('combobox'))
      await user.keyboard('{ArrowDown}{Enter}')
      expect(onValueChange).toHaveBeenCalledWith('Apple')
    })

    it('ArrowDown starts at previously selected option on reopen', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      // Select "Banana" (index 1)
      await user.click(screen.getByRole('combobox'))
      await user.keyboard('{ArrowDown}{ArrowDown}{Enter}')
      expect(screen.getByRole('combobox')).toHaveValue('Banana')
      // Reopen and press ArrowDown — should start at Banana (index 1)
      await user.click(screen.getByRole('combobox'))
      await user.keyboard('{ArrowDown}')
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-activedescendant',
        expect.stringContaining('option-1'),
      )
    })
  })

  describe('States', () => {
    it('is disabled when disabled prop is true', () => {
      render(<Autocomplete label="Fruit" options={options} disabled />)
      expect(screen.getByRole('combobox')).toBeDisabled()
    })

    it('does not call showPopover when disabled', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} disabled />)
      await user.click(screen.getByRole('combobox'))
      expect(showPopoverMock).not.toHaveBeenCalled()
    })

    it('is readonly when readOnly prop is true', () => {
      render(<Autocomplete label="Fruit" options={options} readOnly />)
      expect(screen.getByRole('combobox')).toHaveAttribute('readonly')
    })

    it('shows invalid state', () => {
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          invalid
          helperMessage="Required"
        />,
      )
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-invalid',
        'true',
      )
    })
  })

  describe('Appearance', () => {
    const icons = (container: HTMLElement) =>
      /* eslint-disable-next-line testing-library/no-container, testing-library/no-node-access */
      container.querySelectorAll('.eds-input > .adornment .eds-icon')

    it.each([
      ['default', {}],
      ['disabled', { disabled: true }],
      ['read-only', { readOnly: true }],
      ['invalid', { invalid: true }],
      ['loading', { loading: true }],
      ['with a custom value', { allowCustomValue: true }],
    ])('does not set the legacy foundation attributes (%s)', (_, props) => {
      const { container } = render(
        <Autocomplete
          label="Fruit"
          description="Pick one"
          helperMessage="Required"
          options={options}
          defaultInputValue="Apple"
          {...props}
        />,
      )
      const legacy = [
        'data-color-appearance',
        'data-selectable-space',
        'data-space-proportions',
        'data-font-family',
        'data-font-size',
        'data-line-height',
        'data-baseline',
        'data-icon-size',
      ]
      /* eslint-disable-next-line testing-library/no-container, testing-library/no-node-access */
      const all = Array.from(container.querySelectorAll('*'))
      for (const element of all) {
        for (const attribute of legacy) {
          expect(element).not.toHaveAttribute(attribute)
        }
      }
    })

    it('replaces the search icon with the error icon when invalid', () => {
      const { container, rerender } = render(
        <Autocomplete label="Fruit" options={options} />,
      )
      /* eslint-disable-next-line testing-library/no-container, testing-library/no-node-access */
      const errorIcon = () => container.querySelector('.error-icon')
      // Search icon and arrow
      expect(icons(container)).toHaveLength(2)
      expect(errorIcon()).not.toBeInTheDocument()

      rerender(<Autocomplete label="Fruit" options={options} invalid />)
      expect(icons(container)).toHaveLength(1)
      expect(errorIcon()).toBeInTheDocument()
    })

    it('shows the read-only marker next to the label', () => {
      const { rerender } = render(
        <Autocomplete label="Fruit" options={options} />,
      )
      expect(screen.queryByText('Read-only')).not.toBeInTheDocument()

      rerender(<Autocomplete label="Fruit" options={options} readOnly />)
      expect(screen.getByText('Read-only')).toBeInTheDocument()

      rerender(
        <Autocomplete
          label="Fruit"
          options={options}
          readOnly
          readOnlyLabel="Skrivebeskyttet"
        />,
      )
      expect(screen.getByText('Skrivebeskyttet')).toBeInTheDocument()
    })

    it('names the loading spinner by loadingText', () => {
      render(
        <Autocomplete
          label="Fruit"
          options={[]}
          loading
          loadingText="Henter"
        />,
      )
      expect(screen.getByRole('img', { name: 'Henter' })).toBeInTheDocument()
    })
  })

  describe('Arrow', () => {
    const arrow = (container: HTMLElement) =>
      /* eslint-disable-next-line testing-library/no-container, testing-library/no-node-access */
      container.querySelector<HTMLButtonElement>('.arrow-button')

    it('opens the list and focuses the input', async () => {
      const user = userEvent.setup()
      const { container } = render(
        <Autocomplete label="Fruit" options={options} />,
      )
      await user.click(arrow(container))
      const input = screen.getByRole('combobox')
      expect(input).toHaveFocus()
      expect(input).toHaveAttribute('aria-expanded', 'true')
    })

    it('closes an open list and keeps focus in the input', async () => {
      const user = userEvent.setup()
      const { container } = render(
        <Autocomplete label="Fruit" options={options} />,
      )
      await user.click(arrow(container))
      await user.click(arrow(container))
      const input = screen.getByRole('combobox')
      expect(input).toHaveFocus()
      expect(input).toHaveAttribute('aria-expanded', 'false')
    })

    it('does not reopen when light-dismiss closes the list first', async () => {
      const user = userEvent.setup()
      const { container } = render(
        <Autocomplete label="Fruit" options={options} />,
      )
      await user.click(arrow(container))
      // The browser closes the popover between pointerdown and click
      await user.pointer({ keys: '[MouseLeft>]', target: arrow(container) })
      act(() => screen.getByRole('listbox', { hidden: true }).hidePopover())
      await user.pointer({ keys: '[/MouseLeft]', target: arrow(container) })
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-expanded',
        'false',
      )
    })

    it.each([
      ['disabled', { disabled: true }],
      ['read-only', { readOnly: true }],
    ])('does not open the list when %s', async (_, props) => {
      const user = userEvent.setup()
      const { container } = render(
        <Autocomplete label="Fruit" options={options} {...props} />,
      )
      expect(arrow(container)).toBeDisabled()
      await user.click(arrow(container))
      expect(showPopoverMock).not.toHaveBeenCalled()
    })

    it('is not a tab stop or exposed to assistive technology', async () => {
      const user = userEvent.setup()
      const { container } = render(
        <Autocomplete label="Fruit" options={options} />,
      )
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
      await user.tab()
      expect(screen.getByRole('combobox')).toHaveFocus()
      await user.tab()
      expect(arrow(container)).not.toHaveFocus()
    })
  })

  describe('Clearing the selection', () => {
    const selectedOption = () =>
      screen.queryByRole('option', { selected: true, hidden: true })

    it('resets the selection when all the text is deleted', async () => {
      const onValueChange = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          onValueChange={onValueChange}
        />,
      )
      await user.type(screen.getByRole('combobox'), 'Banana{Enter}')
      expect(selectedOption()).toHaveTextContent('Banana')

      await user.clear(screen.getByRole('combobox'))
      expect(onValueChange).toHaveBeenCalledTimes(2)
      expect(onValueChange).toHaveBeenLastCalledWith(undefined)
      expect(selectedOption()).not.toBeInTheDocument()
    })

    it('resets a controlled value when all the text is deleted', async () => {
      const Controlled = () => {
        const [value, setValue] = useState<string | undefined>('Banana')
        return (
          <>
            <Autocomplete
              label="Fruit"
              options={options}
              value={value}
              onValueChange={setValue}
            />
            <output>{value ?? 'none'}</output>
          </>
        )
      }
      const user = userEvent.setup()
      render(<Controlled />)
      await user.type(screen.getByRole('combobox'), '{Backspace>6/}')
      expect(screen.getByRole('combobox')).toHaveValue('')
      expect(screen.getByText('none')).toBeInTheDocument()
      expect(selectedOption()).not.toBeInTheDocument()
    })

    it('resets a custom value when all the text is deleted', async () => {
      const onValueChange = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          allowCustomValue
          onValueChange={onValueChange}
        />,
      )
      await user.type(screen.getByRole('combobox'), 'Mango{Enter}')
      expect(selectedOption()).toHaveTextContent('Mango')

      await user.clear(screen.getByRole('combobox'))
      expect(onValueChange).toHaveBeenCalledWith(undefined)
      expect(selectedOption()).not.toBeInTheDocument()
    })

    it('resets the selection when the text is replaced with spaces', async () => {
      const onValueChange = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          onValueChange={onValueChange}
        />,
      )
      const input = screen.getByRole<HTMLInputElement>('combobox')
      await user.type(input, 'Banana{Enter}')
      input.setSelectionRange(0, input.value.length)
      await user.keyboard('  ')
      expect(onValueChange).toHaveBeenCalledTimes(2)
      expect(onValueChange).toHaveBeenLastCalledWith(undefined)

      // Show the whole list again, so a selected option would be in it
      await user.click(input)
      expect(screen.getAllByRole('option', { hidden: true })).toHaveLength(
        options.length,
      )
      expect(selectedOption()).not.toBeInTheDocument()
    })

    it('keeps the selection while some of the text is left', async () => {
      const onValueChange = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          onValueChange={onValueChange}
        />,
      )
      await user.type(screen.getByRole('combobox'), 'Banana{Enter}')
      await user.type(screen.getByRole('combobox'), '{Backspace}')
      expect(onValueChange).toHaveBeenCalledTimes(1)
      expect(selectedOption()).toHaveTextContent('Banana')
    })

    it('does not call onValueChange when nothing was selected', async () => {
      const onValueChange = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          onValueChange={onValueChange}
        />,
      )
      await user.type(screen.getByRole('combobox'), 'Ban')
      await user.clear(screen.getByRole('combobox'))
      expect(onValueChange).not.toHaveBeenCalled()
    })
  })

  describe('allowCustomValue', () => {
    it('shows Add option when typing a value not in the list', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} allowCustomValue />)
      await user.type(screen.getByRole('combobox'), 'Mango')
      expect(screen.getByRole('option', { name: /Mango/ })).toBeInTheDocument()
    })

    it('shows placeholder text when allowCustomValue and no custom value typed', () => {
      render(<Autocomplete label="Fruit" options={options} allowCustomValue />)
      expect(screen.getByText('Type to add new option')).toBeInTheDocument()
    })

    it('shows disabled Add option when typed value matches an existing option', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} allowCustomValue />)
      await user.type(screen.getByRole('combobox'), 'Apple')
      const addOption = screen.getByRole('option', {
        name: 'Type to add new option',
      })
      expect(addOption).toHaveAttribute('aria-disabled', 'true')
    })

    it('shows enabled Add option when typed value only partially matches an option', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} allowCustomValue />)
      await user.type(screen.getByRole('combobox'), 'App')
      expect(screen.getByRole('option', { name: 'Apple' })).toBeInTheDocument()
      expect(screen.getByRole('option', { name: 'Add “App”' })).toHaveAttribute(
        'aria-disabled',
        'false',
      )
    })

    it('treats a case-insensitive match as an existing option', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} allowCustomValue />)
      await user.type(screen.getByRole('combobox'), 'apple')
      expect(
        screen.getByRole('option', { name: 'Type to add new option' }),
      ).toHaveAttribute('aria-disabled', 'true')
    })

    it('treats an exact match the filter drops as an existing option', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} allowCustomValue />)
      // The trailing space makes the default filter drop 'Apple'
      await user.type(screen.getByRole('combobox'), 'Apple ')
      expect(
        screen.getByRole('option', { name: 'Type to add new option' }),
      ).toHaveAttribute('aria-disabled', 'true')
    })

    it('confirms a custom value on Enter without navigation when no options match', async () => {
      const onCustomValueConfirm = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          allowCustomValue
          onCustomValueConfirm={onCustomValueConfirm}
        />,
      )
      await user.type(screen.getByRole('combobox'), 'Mango')
      await user.keyboard('{Enter}')
      expect(onCustomValueConfirm).toHaveBeenCalledWith('Mango')
    })

    it('does not add a custom value on Enter when matching options arrive after typing', async () => {
      const onCustomValueConfirm = jest.fn()
      const user = userEvent.setup()
      const props = {
        label: 'Fruit',
        allowCustomValue: true,
        optionsFilter: () => true,
        onCustomValueConfirm,
      }
      const { rerender } = render(<Autocomplete {...props} options={[]} />)
      await user.type(screen.getByRole('combobox'), 'App')
      // Simulates async search results landing after the keystroke
      rerender(<Autocomplete {...props} options={['Apple']} />)
      await user.keyboard('{Enter}')
      expect(onCustomValueConfirm).not.toHaveBeenCalled()
    })

    it('confirms a partially matching custom value via the Add option', async () => {
      const onCustomValueConfirm = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          allowCustomValue
          onCustomValueConfirm={onCustomValueConfirm}
        />,
      )
      await user.type(screen.getByRole('combobox'), 'App')
      await user.click(screen.getByRole('option', { name: 'Add “App”' }))
      expect(onCustomValueConfirm).toHaveBeenCalledWith('App')
    })

    it('does not add a custom value on Enter without navigation while matches are shown', async () => {
      const onCustomValueConfirm = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          allowCustomValue
          onCustomValueConfirm={onCustomValueConfirm}
        />,
      )
      // 'e' matches several options, so nothing is active
      await user.type(screen.getByRole('combobox'), 'e')
      await user.keyboard('{Enter}')
      expect(onCustomValueConfirm).not.toHaveBeenCalled()
    })

    it('does not show Add option without allowCustomValue prop', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.type(screen.getByRole('combobox'), 'Mango')
      expect(
        screen.queryByText('Type to add new option'),
      ).not.toBeInTheDocument()
    })

    it('calls onCustomValueConfirm with typed value when Add option is selected via Enter', async () => {
      const onCustomValueConfirm = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          allowCustomValue
          onCustomValueConfirm={onCustomValueConfirm}
        />,
      )
      // 'Mango' matches nothing — Add option is the only item (index 0)
      await user.type(screen.getByRole('combobox'), 'Mango')
      await user.keyboard('{ArrowDown}{Enter}')
      expect(onCustomValueConfirm).toHaveBeenCalledWith('Mango')
    })

    it('sets input value to typed value when Add option is selected via click', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} allowCustomValue />)
      await user.type(screen.getByRole('combobox'), 'Mango')
      await user.click(screen.getByRole('option', { name: /Mango/ }))
      expect(screen.getByRole('combobox')).toHaveValue('Mango')
    })
  })

  describe('defaultInputValue', () => {
    it('shows defaultInputValue when no value is provided', () => {
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          defaultInputValue="Apple"
        />,
      )
      expect(screen.getByRole('combobox')).toHaveValue('Apple')
    })

    it('shows defaultInputValue even when value is also provided', () => {
      render(
        <Autocomplete
          label="Fruit"
          options={options}
          defaultInputValue="Ban"
          value="Apple"
        />,
      )
      expect(screen.getByRole('combobox')).toHaveValue('Ban')
    })
  })

  describe('Regression', () => {
    it('does not overwrite typed input when parent re-renders with inline getOptionLabel', async () => {
      type Fruit = { id: string; name: string }
      const fruits: Fruit[] = [
        { id: '1', name: 'Apple' },
        { id: '2', name: 'Banana' },
      ]

      const user = userEvent.setup()
      const { rerender } = render(
        <Autocomplete
          label="Fruit"
          options={fruits}
          getOptionLabel={(o) => o.name}
        />,
      )
      await user.type(screen.getByRole('combobox'), 'Ban')

      // Re-render with a new inline arrow — simulates a parent re-render where
      // getOptionLabel is defined inline and gets a new reference each cycle.
      rerender(
        <Autocomplete
          label="Fruit"
          options={fruits}
          getOptionLabel={(o) => o.name}
        />,
      )

      expect(screen.getByRole('combobox')).toHaveValue('Ban')
    })

    it('renders two options with duplicate labels without key collision', async () => {
      type Fruit = { id: string; name: string }
      const fruits: Fruit[] = [
        { id: '1', name: 'Apple' },
        { id: '2', name: 'Apple' },
      ]

      const user = userEvent.setup()
      render(
        <Autocomplete
          label="Fruit"
          options={fruits}
          getOptionLabel={(o) => o.name}
          getOptionValue={(o) => o.id}
        />,
      )
      await user.click(screen.getByRole('combobox'))
      expect(
        screen.getAllByRole('option', { name: 'Apple', hidden: true }),
      ).toHaveLength(2)
    })
  })

  describe('Generic options', () => {
    type FruitObject = { id: string; name: string }
    const objectOptions: FruitObject[] = [
      { id: '1', name: 'Apple' },
      { id: '2', name: 'Banana' },
    ]

    it('renders options using getOptionLabel', async () => {
      const user = userEvent.setup()
      render(
        <Autocomplete<FruitObject>
          label="Fruit"
          options={objectOptions}
          getOptionLabel={(o) => o.name}
        />,
      )
      await user.click(screen.getByRole('combobox'))
      expect(
        screen.getByRole('option', { name: 'Apple', hidden: true }),
      ).toBeInTheDocument()
    })

    it('calls onValueChange with the full object when option is selected', async () => {
      const onValueChange = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete<FruitObject>
          label="Fruit"
          options={objectOptions}
          getOptionLabel={(o) => o.name}
          onValueChange={onValueChange}
        />,
      )
      await user.click(screen.getByRole('combobox'))
      await user.click(
        screen.getByRole('option', { name: 'Apple', hidden: true }),
      )
      expect(onValueChange).toHaveBeenCalledWith(objectOptions[0])
    })

    it('sets input to getOptionLabel result when option is selected', async () => {
      const user = userEvent.setup()
      render(
        <Autocomplete<FruitObject>
          label="Fruit"
          options={objectOptions}
          getOptionLabel={(o) => o.name}
        />,
      )
      await user.click(screen.getByRole('combobox'))
      await user.click(
        screen.getByRole('option', { name: 'Apple', hidden: true }),
      )
      expect(screen.getByRole('combobox')).toHaveValue('Apple')
    })

    it('calls onCustomValueConfirm (not onValueChange) for custom values', async () => {
      const onValueChange = jest.fn()
      const onCustomValueConfirm = jest.fn()
      const user = userEvent.setup()
      render(
        <Autocomplete<FruitObject>
          label="Fruit"
          options={objectOptions}
          getOptionLabel={(o) => o.name}
          allowCustomValue
          onValueChange={onValueChange}
          onCustomValueConfirm={onCustomValueConfirm}
        />,
      )
      await user.type(screen.getByRole('combobox'), 'Mango')
      await user.keyboard('{ArrowDown}{Enter}')
      expect(onCustomValueConfirm).toHaveBeenCalledWith('Mango')
      expect(onValueChange).not.toHaveBeenCalled()
    })
  })

  describe('Accessibility', () => {
    // aria-valid-attr-value is suppressed because aria-controls referencing a
    // display:none popover is a known axe-core false positive (axe-core #3141).
    // WAI-ARIA 1.2 explicitly permits aria-controls to reference hidden elements.
    const axeOptions = {
      rules: { 'aria-valid-attr-value': { enabled: false } },
    }

    it('applies a provided id verbatim to the input', () => {
      render(
        <Autocomplete label="Fruit" options={options} id="my-autocomplete" />,
      )
      const input = screen.getByRole('combobox', { name: 'Fruit' })
      expect(input).toHaveAttribute('id', 'my-autocomplete')
    })

    it('has no accessibility violations', async () => {
      const { container } = render(
        <Autocomplete label="Fruit" options={options} />,
      )
      expect(await axe(container, axeOptions)).toHaveNoViolations()
    })

    it('has no accessibility violations in error state', async () => {
      const { container } = render(
        <Autocomplete
          label="Fruit"
          options={options}
          invalid
          helperMessage="This field is required"
        />,
      )
      expect(await axe(container, axeOptions)).toHaveNoViolations()
    })

    it('has no accessibility violations when disabled', async () => {
      const { container } = render(
        <Autocomplete label="Fruit" options={options} disabled />,
      )
      expect(await axe(container, axeOptions)).toHaveNoViolations()
    })

    it('has no accessibility violations when read-only', async () => {
      const { container } = render(
        <Autocomplete label="Fruit" options={options} readOnly />,
      )
      expect(await axe(container, axeOptions)).toHaveNoViolations()
    })

    it('has no accessibility violations when loading', async () => {
      const { container } = render(
        <Autocomplete label="Fruit" options={[]} loading />,
      )
      expect(await axe(container, axeOptions)).toHaveNoViolations()
    })

    it('input has aria-controls pointing to listbox', () => {
      render(<Autocomplete label="Fruit" options={options} />)
      const input = screen.getByRole('combobox')
      const listboxId = input.getAttribute('aria-controls')
      expect(listboxId).toBeTruthy()
      expect(screen.getByRole('listbox', { hidden: true })).toHaveAttribute(
        'id',
        listboxId,
      )
    })

    it('input has aria-expanded false when closed', () => {
      render(<Autocomplete label="Fruit" options={options} />)
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-expanded',
        'false',
      )
    })

    it('input has aria-expanded true when open', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      expect(screen.getByRole('combobox')).toHaveAttribute(
        'aria-expanded',
        'true',
      )
    })

    it('sets aria-activedescendant when option is keyboard-focused', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      await user.keyboard('{ArrowDown}')
      expect(
        screen.getByRole('combobox').getAttribute('aria-activedescendant'),
      ).toBeTruthy()
    })

    it('clears aria-activedescendant when listbox closes', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      await user.keyboard('{ArrowDown}{Escape}')
      expect(
        screen.queryByRole('combobox').getAttribute('aria-activedescendant'),
      ).toBeFalsy()
    })

    it('clears aria-activedescendant when tabbing away', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.tab()
      await user.keyboard('{ArrowDown}')
      expect(
        screen.getByRole('combobox').getAttribute('aria-activedescendant'),
      ).toBeTruthy()
      await user.tab()
      expect(
        screen.queryByRole('combobox').getAttribute('aria-activedescendant'),
      ).toBeFalsy()
    })

    it('marks selected option with aria-selected', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} value="Apple" />)
      await user.click(screen.getByRole('combobox'))
      expect(
        screen.getByRole('option', { name: 'Apple', hidden: true }),
      ).toHaveAttribute('aria-selected', 'true')
    })

    it('has a live region for announcing result count', async () => {
      const user = userEvent.setup()
      render(<Autocomplete label="Fruit" options={options} />)
      await user.click(screen.getByRole('combobox'))
      expect(screen.getByRole('status')).toBeInTheDocument()
    })
  })
})
