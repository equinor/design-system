import { render, screen } from '@testing-library/react'
import '@testing-library/jest-dom'
import { axe } from 'jest-axe'
import { Menu, MenuItem } from '.'

const renderListbox = () =>
  render(
    <Menu role="listbox" aria-label="Fruits">
      <MenuItem role="option" aria-selected={false} active>
        Apple
      </MenuItem>
      <MenuItem role="option" aria-selected={false} aria-disabled>
        Banana
      </MenuItem>
      <MenuItem role="option" aria-selected>
        Cherry
      </MenuItem>
      <MenuItem role="presentation" data-status>
        No more options
      </MenuItem>
    </Menu>,
  )

describe('Menu (next)', () => {
  describe('Rendering', () => {
    it('renders the role the caller passes', () => {
      renderListbox()
      expect(screen.getByRole('listbox', { name: 'Fruits' })).toHaveClass(
        'eds-menu',
      )
    })

    it('forwards refs to the list and the items', () => {
      const menuRef = { current: null as HTMLUListElement | null }
      const itemRef = { current: null as HTMLLIElement | null }
      render(
        <Menu ref={menuRef}>
          <MenuItem ref={itemRef}>Apple</MenuItem>
        </Menu>,
      )
      expect(menuRef.current).toBeInstanceOf(HTMLUListElement)
      expect(itemRef.current).toBeInstanceOf(HTMLLIElement)
    })

    it('marks only the active item with data-active', () => {
      renderListbox()
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute(
        'data-active',
      )
      expect(
        screen.getByRole('option', { name: 'Banana' }),
      ).not.toHaveAttribute('data-active')
    })

    it('passes aria-selected through, which the selected style keys on', () => {
      renderListbox()
      expect(
        screen.getByRole('option', { name: 'Cherry', selected: true }),
      ).toHaveAttribute('aria-selected', 'true')
      expect(
        screen.getByRole('option', { name: 'Apple', selected: false }),
      ).toBeInTheDocument()
    })

    it('merges className on items', () => {
      render(
        <Menu>
          <MenuItem className="custom">Apple</MenuItem>
        </Menu>,
      )
      const item = screen.getByText('Apple')
      expect(item).toHaveClass('eds-menu-item')
      expect(item).toHaveClass('custom')
    })

    it('does not set the legacy foundation attributes', () => {
      const { container } = renderListbox()
      const legacy = [
        'data-color-appearance',
        'data-selectable-space',
        'data-space-proportions',
        'data-font-family',
        'data-font-size',
        'data-line-height',
        'data-baseline',
      ]
      /* eslint-disable-next-line testing-library/no-container, testing-library/no-node-access */
      const elements = Array.from(container.querySelectorAll('*'))
      for (const element of elements) {
        for (const attribute of legacy) {
          expect(element).not.toHaveAttribute(attribute)
        }
      }
    })
  })

  describe('Accessibility', () => {
    it('passes axe accessibility test as a listbox', async () => {
      const { container } = renderListbox()
      expect(await axe(container)).toHaveNoViolations()
    })
  })
})
