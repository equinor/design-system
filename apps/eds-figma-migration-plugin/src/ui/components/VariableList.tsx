import { useId, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Search } from '@equinor/eds-core-react/next'
import { getNewTextStyle, getNewVariable } from '../../mapping/inventory'
import type { PickerOptions } from '../../mapping/picker'
import { literalValue } from '../../mapping/literal'
import type { ColorScheme } from '../../mapping/scheme'
import { DECIDE_LATER } from '../../scan/mapping'
import type { Density } from '../../scan/types'
import { DECIDE_LATER_LABEL, targetLabel } from '../targets'

type VariableListProps = {
  options: PickerOptions
  /** The chosen target, DECIDE_LATER, or null or undefined when nothing is chosen */
  value: string | null | undefined
  onChange: (value: string) => void
  /** The colour schemes of the layers being changed, for the swatches */
  schemes: ColorScheme[]
  /** A line under each proposed target that says what it is for */
  describe?: (name: string) => string | undefined
}

type Item = {
  value: string
  /** The name shown in the list: the last part of the path, or the full name in Proposed */
  label: string
  /** The full name, for search */
  name: string
}

type Section = { title: string; items: Item[] }

/**
 * Leaves the value for a later run: Apply does not change it, and it counts
 * as not migrated until a target is chosen (mapping.ts, DECIDE_LATER). The
 * picker never offers to keep a legacy variable.
 */
const LATER: Item = {
  value: DECIDE_LATER,
  label: DECIDE_LATER_LABEL,
  name: DECIDE_LATER_LABEL,
}

function splitName(name: string): [string, string] {
  const index = name.lastIndexOf('/')
  return index === -1
    ? ['', name]
    : [name.slice(0, index), name.slice(index + 1)]
}

/** Groups names by their path, as Figma's variable picker does. */
function sections(options: PickerOptions): Section[] {
  const result: Section[] = []
  if (options.proposed.length > 0) {
    result.push({
      title: 'Proposed',
      items: options.proposed.map((name) => ({
        value: name,
        label: targetLabel(name),
        name,
      })),
    })
  }
  // Targets that are no proposal, such as removing a legacy mode anyway,
  // in words, so the search finds them by what they say.
  if (options.extra) {
    result.push({
      title: options.extra.title,
      items: options.extra.targets.map((name) => ({
        value: name,
        label: targetLabel(name),
        name: targetLabel(name),
      })),
    })
  }
  const byPath = new Map<string, Item[]>()
  const plain: Item[] = []
  for (const name of options.others) {
    // A value without a variable, such as 0: its own group, in words
    if (literalValue(name) !== undefined) {
      plain.push({ value: name, label: targetLabel(name), name })
      continue
    }
    const [path, leaf] = splitName(name)
    const items = byPath.get(path) ?? []
    items.push({ value: name, label: leaf, name })
    byPath.set(path, items)
  }
  if (plain.length > 0)
    result.push({ title: 'Without a variable', items: plain })
  for (const [path, items] of byPath) {
    result.push({ title: path || 'Other', items })
  }
  result.push({ title: 'Not now', items: [LATER] })
  return result
}

/**
 * The colour of a new variable in the colour scheme of the layers it goes
 * on, which can differ from the theme of Figma's interface. Layers in both
 * schemes get a swatch split in two, light on the left.
 */
export function Preview({
  name,
  schemes,
}: {
  name: string | null
  schemes: ColorScheme[]
}) {
  if (name === null)
    return <span className="option-preview" aria-hidden="true" />
  const values = getNewVariable(name)?.values
  const colours = schemes
    .map((scheme) => values?.[scheme])
    .filter((colour): colour is string => typeof colour === 'string')
  if (colours.length === 0) {
    return <span className="option-preview" aria-hidden="true" />
  }
  const background =
    colours.length === 1 || colours[0] === colours[1]
      ? colours[0]
      : `linear-gradient(90deg, ${colours[0]} 50%, ${colours[1]} 50%)`
  return (
    <span
      className="swatch"
      style={{ background }}
      title={schemes.length > 1 ? 'Light and dark' : undefined}
      aria-hidden="true"
    />
  )
}

/** A number as the window writes it: px, except font weights, which have no unit. */
export function px(name: string, value: number): string {
  return name.startsWith('font-weight/') ? String(value) : `${value}px`
}

/** Several numbers, smallest first: “8px”, or “4px, 8px”. */
export function pxList(name: string, numbers: number[]): string | undefined {
  const distinct = [...new Set(numbers)].sort((a, b) => a - b)
  if (distinct.length === 0) return undefined
  return distinct.map((value) => px(name, value)).join(', ')
}

/**
 * The value of a target: its number in the densities given (comfortable when
 * none are), or a text style's size and font.
 */
export function valueText(
  name: string | null,
  densities: Density[] = ['comfortable'],
): string | undefined {
  if (name === null) return undefined
  const values = getNewVariable(name)?.values
  if (values?.comfortable !== undefined) {
    const numbers = densities
      .map((density) => values[density])
      .filter((value): value is number => value !== undefined)
    return pxList(name, numbers)
  }
  const style = getNewTextStyle(name)
  if (style) {
    return `${style.fontSize}px, ${style.fontFamily} ${style.fontStyle}`
  }
  return undefined
}

/**
 * The list of targets in the picker: a search field, the proposed targets,
 * then every other fitting variable or text style grouped by its path, with
 * a colour swatch or a value, like Figma's variable picker. The Beta has no
 * listbox with groups and swatches, so it is built here (BETA-GAPS.md).
 */
export function VariableList({
  options,
  value,
  onChange,
  schemes,
  describe,
}: VariableListProps) {
  const id = useId()
  const [query, setQuery] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  const all = useMemo(() => sections(options), [options])
  const shown = all
    .map((section) => ({
      ...section,
      items: section.items.filter((item) =>
        item.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    }))
    .filter((section) => section.items.length > 0)

  const optionsInList = () => [
    ...(listRef.current?.querySelectorAll<HTMLElement>('[role="option"]') ??
      []),
  ]

  const onKeyDown = (event: KeyboardEvent<HTMLElement>, item: Item) => {
    const list = optionsInList()
    const index = list.indexOf(event.currentTarget)
    const move = (to: number) => {
      event.preventDefault()
      list[Math.max(0, Math.min(list.length - 1, to))]?.focus()
    }
    if (event.key === 'ArrowDown') move(index + 1)
    else if (event.key === 'ArrowUp') move(index - 1)
    else if (event.key === 'Home') move(0)
    else if (event.key === 'End') move(list.length - 1)
    else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onChange(item.value)
    }
  }

  // The chosen option, or the first one, is the one Tab reaches.
  const focusable =
    shown
      .flatMap((section) => section.items)
      .find((item) => item.value === value) ?? shown[0]?.items[0]

  return (
    <div className="variable-list">
      <Search
        aria-label="Search variables and styles"
        placeholder="Search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onClear={() => setQuery('')}
      />
      <div
        ref={listRef}
        className="variable-options"
        role="listbox"
        aria-label="Targets"
      >
        {shown.length === 0 && <p className="muted">Nothing matches.</p>}
        {shown.map((section, sectionIndex) => (
          <div
            key={section.title}
            role="group"
            aria-labelledby={`${id}-${sectionIndex}`}
            className="variable-group"
          >
            <div id={`${id}-${sectionIndex}`} className="variable-group-title">
              {section.title}
            </div>
            {section.items.map((item) => {
              const selected = item.value === value
              const extra = valueText(item.value)
              return (
                <div
                  key={item.name}
                  role="option"
                  aria-selected={selected}
                  tabIndex={item === focusable ? 0 : -1}
                  className="variable-option"
                  title={item.name}
                  onClick={() => onChange(item.value)}
                  onKeyDown={(event) => onKeyDown(event, item)}
                >
                  <Preview name={item.value} schemes={schemes} />
                  <span className="option-text">
                    <span className="option-label">{item.label}</span>
                    {describe &&
                      (section.title === 'Proposed' ||
                        section.title === options.extra?.title) &&
                      describe(item.value) && (
                        <span className="option-meaning">
                          {describe(item.value)}
                        </span>
                      )}
                  </span>
                  {extra && <span className="option-value">{extra}</span>}
                </div>
              )
            })}
          </div>
        ))}
      </div>
    </div>
  )
}
