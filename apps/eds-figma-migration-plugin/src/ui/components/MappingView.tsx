import { useState } from 'react'
import type { ReactNode } from 'react'
import { Button, Chip } from '@equinor/eds-core-react/next'
import { resetEffectsText } from '../../scan/classify'
import {
  bindingOutcome,
  isUndecided,
  keptModeText,
  NO_KEPT_MODES,
} from '../../scan/mapping'
import type {
  KeptModes,
  MappingBinding,
  MappingGroup,
  MappingRow,
  Overrides,
} from '../../scan/mapping'
import { PROPERTY_GROUPS } from '../../scan/types'
import type { PropertyGroup } from '../../scan/types'
import {
  CATEGORY_LABELS,
  nothingLeftText,
  plural,
  propertyLabel,
  values,
} from '../labels'
import { pathBelow } from '../paths'
import type { Selection } from '../selection'
import { BindingRow } from './BindingRow'
import { IndirectChain } from './IndirectChain'
import {
  bindingTarget,
  ChangeRow,
  looksDifferent,
  selectableBinding,
  WhyDialog,
} from './ChangeRow'
import type { Item } from './ChangeRow'
import { Tabs } from './Tabs'
import { InfoNote } from './InfoButton'

/** The tabs in Changes: a kind of value, or the legacy Typography component */
export type ChangesTab = PropertyGroup | 'typography-component'

type MappingViewProps = {
  groups: MappingGroup[]
  overrides: Overrides
  /**
   * The legacy modes the next Apply keeps, from the plugin: one that is
   * only cleared shows as Waiting, with what it waits for
   */
  kept?: KeptModes
  /** Entry id → name, to say which frame a binding is in */
  entryNames: Map<string, string>
  selection: Selection
  /** Show the number of layers in each row, from the settings menu */
  showCounts?: boolean
  /** Legacy values inside instances in the scope, which Changes leaves out */
  inInstances?: number
  /**
   * Indirect values in the scope. Changes lists every one it can decide on,
   * so with no rows left they are layers that read a legacy library through
   * something the plugin does not follow, which have Go to only.
   */
  indirect?: number
  /** Where the values listed are, for the count at the end: “in the scope” by default */
  where?: string
  /** Opens the Instances tab, when nothing is left here but values inside instances */
  onShowInstances?: () => void
  /**
   * The selected tab, when the overview keeps it so the Instances tab can
   * open one. Without it, the view keeps its own (in a frame).
   */
  tab?: ChangesTab
  onTab?: (tab: ChangesTab) => void
  /**
   * The Typography tab, after the kinds of value: the instances of the
   * legacy Typography component, and the view that converts them
   */
  typography?: { count: number; content: ReactNode }
  onSelectOld: (oldKey: string) => void
  onSelectLayer: (nodeIds: string[]) => void
  onChangeRow: (group: MappingGroup, row: MappingRow) => void
  onChangeBinding: (
    group: MappingGroup,
    row: MappingRow,
    binding: MappingBinding,
  ) => void
}

type Status = 'all' | 'sure' | 'check' | 'byHand' | 'none' | 'indirect'

const STATUSES: Exclude<Status, 'all'>[] = [
  'sure',
  'check',
  'byHand',
  'none',
  'indirect',
]

/** Sections inside a tab, by what the values are on, as in Figma's Check designs. */
const SECTION_LABELS: Record<string, string> = {
  fill: 'Fill',
  textFill: 'Text colour',
  stroke: 'Stroke',
  effect: 'Effect colour',
  spacing: 'Padding and gaps',
  size: 'Width and height',
  radius: 'Corner radius',
  strokeWeight: 'Stroke weight',
  opacity: 'Opacity',
  typography: 'Text style',
  modes: 'Mode',
  other: 'Other',
}

/** Short tab labels, so all six fit in the window (final review FR8). */
const TAB_LABELS: Record<PropertyGroup, string> = {
  colour: 'Colour',
  typography: 'Type',
  spacing: 'Spacing',
  size: 'Size',
  radius: 'Radius',
  modes: 'Modes',
  other: 'Other',
}

/** The section of a row: what its values are on. */
function sectionOf(item: Item): string {
  if (item.group.group === 'typography') return 'typography'
  if (item.group.group === 'modes') return 'modes'
  return item.row.kind ?? 'other'
}

/**
 * Every legacy variable in the scope with what it becomes, laid out like
 * Figma's Check designs (UX review F6 and F7): tabs by kind of value,
 * sections by what the values are on, and one row per legacy variable and
 * target, with the number of layers, the legacy variable, and the target
 * with its colour or value. A click on a row selects its layers; the target
 * opens the picker; the chevron lists the layers, each with its own Change.
 */
export function MappingView({
  groups,
  overrides,
  kept = NO_KEPT_MODES,
  entryNames,
  selection,
  showCounts = true,
  inInstances = 0,
  indirect = 0,
  where = 'in the scope',
  onShowInstances,
  tab: tabProp,
  onTab,
  typography,
  onSelectOld,
  onSelectLayer,
  onChangeRow,
  onChangeBinding,
}: MappingViewProps) {
  const properties = PROPERTY_GROUPS.filter((candidate) =>
    groups.some((group) => group.group === candidate),
  )
  const [ownTab, setOwnTab] = useState<ChangesTab>('colour')
  const requestedTab = tabProp ?? ownTab
  const selectTab = onTab ?? setOwnTab
  const available: ChangesTab[] = [
    ...properties,
    ...(typography ? (['typography-component'] as const) : []),
  ]
  // The tab asked for, unless the scan has nothing on it
  const tab: ChangesTab = available.includes(requestedTab)
    ? requestedTab
    : available.includes('colour')
      ? 'colour'
      : (available[0] ?? 'colour')
  const [status, setStatus] = useState<Status>('all')
  // Only the rows whose new colour looks clearly different
  const [onlyChanged, setOnlyChanged] = useState(false)
  const [open, setOpen] = useState<Set<string>>(new Set())
  const [why, setWhy] = useState<Item>()

  // Values instances take from their main component are never listed here,
  // and the designer should not have to guess why the numbers differ from
  // the health bar. Values an instance overrides are listed.
  const instancesNote = (
    <InfoNote
      summary={
        inInstances > 0
          ? `The ${inInstances} legacy value${inInstances === 1 ? '' : 's'} inside instances ${inInstances === 1 ? 'is' : 'are'} on the Instances tab.`
          : 'Values inside instances are not listed here.'
      }
      label="About values inside instances"
    >
      <p>
        {inInstances > 0
          ? `Values that instances take from their main component are not part of Changes. The ${inInstances} legacy value${inInstances === 1 ? '' : 's'} inside instances change${inInstances === 1 ? 's' : ''} with ${inInstances === 1 ? 'its' : 'their'} main component or library; the Instances tab lists them. Values an instance overrides are listed here, marked Overridden in the instance.`
          : 'Values that instances take from their main component are not part of Changes; they change with the main component or its library. Values an instance overrides are listed here, marked Overridden in the instance.'}
        {typography &&
          ' The legacy Typography component is the exception: its instances are on the Typography tab, to be converted to text.'}
      </p>
    </InfoNote>
  )

  if (groups.length === 0 && !typography) {
    return inInstances > 0 || indirect > 0 ? (
      <div className="components-note">
        <span className="muted">
          {nothingLeftText(inInstances, where, indirect)}
        </span>
        {onShowInstances && inInstances > 0 && (
          <Button
            size="small"
            variant="secondary"
            aria-label="Show the Instances tab"
            onClick={onShowInstances}
          >
            Show
          </Button>
        )}
      </div>
    ) : (
      <p className="muted">{nothingLeftText(0, where)}</p>
    )
  }

  const matches = (row: MappingRow, binding: MappingBinding) =>
    status === 'all' ||
    bindingOutcome(row, binding, overrides, kept).category === status
  // Every value Apply can change is listed, Manual fixes included: an
  // accepted fix is Ready and counted in Apply, so it has to show here too.
  const items: Item[] = groups.flatMap((group) =>
    group.rows.map((row) => ({ group, row })),
  )
  const countIn = (
    filter: (item: Item) => boolean,
    test: (row: MappingRow, binding: MappingBinding) => boolean,
  ) =>
    items
      .filter(filter)
      .reduce(
        (sum, { row }) =>
          sum + row.bindings.filter((binding) => test(row, binding)).length,
        0,
      )
  const inTab = (item: Item) => item.group.group === tab
  const onTypography = tab === 'typography-component'
  const changes = (item: Item) => looksDifferent(item.row, overrides)
  const changedInTab = items.filter((item) => inTab(item) && changes(item))
  const shown = items.filter(
    (item) =>
      inTab(item) &&
      (!onlyChanged || changes(item)) &&
      item.row.bindings.some((binding) => matches(item.row, binding)),
  )
  const sections = new Map<string, Item[]>()
  for (const item of shown) {
    const key = sectionOf(item)
    sections.set(key, [...(sections.get(key) ?? []), item])
  }
  // With one frame in the scope, its name would be the same on every row.
  const entries = new Set(
    items.flatMap(({ row }) => row.bindings.map((b) => b.entryId)),
  )
  const bindingPath = (binding: MappingBinding) =>
    entries.size === 1
      ? pathBelow(binding.path, entryNames.get(binding.entryId))
      : binding.path.join(' / ') || entryNames.get(binding.entryId)
  const toggle = (key: string) =>
    setOpen((previous) => {
      const copy = new Set(previous)
      if (copy.has(key)) copy.delete(key)
      else copy.add(key)
      return copy
    })

  return (
    <div className="stack">
      {instancesNote}
      <Tabs
        compact
        label="Kind of value"
        tabs={available.map((candidate) => ({
          id: candidate,
          label: (
            <>
              {candidate === 'typography-component'
                ? 'Typography'
                : TAB_LABELS[candidate]}{' '}
              <span className="tab-count">
                {candidate === 'typography-component'
                  ? (typography?.count ?? 0)
                  : countIn((item) => item.group.group === candidate, matches)}
              </span>
            </>
          ),
        }))}
        selected={tab}
        onSelect={(next) => {
          selectTab(next)
          setOpen(new Set())
        }}
      >
        {onTypography ? (
          typography?.content
        ) : (
          <>
            <div className="filter-row">
              <span className="filter-label" id="mapping-status">
                Status
              </span>
              <div
                className="filters"
                role="group"
                aria-labelledby="mapping-status"
              >
                <Chip
                  selected={status === 'all'}
                  onClick={() => setStatus('all')}
                >
                  All
                </Chip>
                {STATUSES.map((outcome) => {
                  const count = countIn(
                    inTab,
                    (row, binding) =>
                      bindingOutcome(row, binding, overrides, kept).category ===
                      outcome,
                  )
                  return count > 0 ? (
                    <Chip
                      key={outcome}
                      selected={status === outcome}
                      onClick={() => setStatus(outcome)}
                    >
                      {CATEGORY_LABELS[outcome]} {count}
                    </Chip>
                  ) : null
                })}
                {(changedInTab.length > 0 || onlyChanged) && (
                  <Chip
                    selected={onlyChanged}
                    onClick={() => setOnlyChanged((current) => !current)}
                  >
                    Looks different {changedInTab.length}
                  </Chip>
                )}
              </div>
            </div>

            {shown.length === 0 && (
              <p className="muted">Nothing with this status in the tab.</p>
            )}

            {[...sections.entries()].map(([section, sectionItems]) => {
              const layers = [
                ...new Set(
                  sectionItems.flatMap(({ row }) =>
                    row.bindings.map((binding) => binding.nodeId),
                  ),
                ),
              ]
              return (
                <section key={section} className="check-section">
                  <div className="check-section-header">
                    <h3 className="group-title">
                      {SECTION_LABELS[section] ?? section}
                    </h3>
                    <Button
                      size="small"
                      variant="ghost"
                      aria-label={`Go to the ${plural(layers.length, 'layer')} with ${SECTION_LABELS[section] ?? section}`}
                      onClick={() => onSelectLayer(layers)}
                    >
                      Go to all
                    </Button>
                  </div>
                  <ul className="check-rows">
                    {sectionItems.map((item) => {
                      const { group, row } = item
                      const manual = row.outcome === 'byHand'
                      return (
                        <ChangeRow
                          key={row.key}
                          item={item}
                          overrides={overrides}
                          kept={kept}
                          showCounts={showCounts}
                          selection={selection}
                          open={open.has(row.key)}
                          onToggle={() => toggle(row.key)}
                          onSelectOld={() => onSelectOld(group.oldKey)}
                          onChangeRow={() => onChangeRow(group, row)}
                          onWhy={() => setWhy(item)}
                        >
                          {open.has(row.key) && row.indirect && (
                            <IndirectChain indirect={row.indirect} />
                          )}
                          {open.has(row.key) && (
                            <ul className="binding-list nested">
                              {row.bindings
                                .filter((binding) => matches(row, binding))
                                .map((binding) => {
                                  const { outcome, target, note } =
                                    bindingTarget(
                                      row,
                                      binding,
                                      overrides,
                                      'Apply',
                                      kept,
                                    )
                                  // Changes lists a Manual fix only when the
                                  // plugin can make it.
                                  const effects = manual
                                    ? resetEffectsText(
                                        binding.resetEffects,
                                        true,
                                      )
                                    : undefined
                                  // A legacy mode the next Apply keeps says
                                  // what it waits for: as its reason while it
                                  // waits, beside the new mode once it sets
                                  // one.
                                  const keptText =
                                    outcome.kept && keptModeText(outcome.kept)
                                  return (
                                    <BindingRow
                                      key={binding.id}
                                      title={`${binding.nodeName}, ${propertyLabel(binding.property)}`}
                                      subtitle={bindingPath(binding)}
                                      target={target}
                                      note={note}
                                      // A Manual fix says how to make it by
                                      // hand until it is decided, and what
                                      // the reset also removes and sets
                                      // again whatever its status.
                                      {...(manual &&
                                      isUndecided(outcome) &&
                                      binding.reason
                                        ? { reason: binding.reason }
                                        : {})}
                                      {...(keptText && outcome.held
                                        ? { reason: keptText }
                                        : {})}
                                      effects={[
                                        ...(effects ? [effects] : []),
                                        ...(keptText && !outcome.held
                                          ? [keptText]
                                          : []),
                                      ]}
                                      category={outcome.category}
                                      held={outcome.held}
                                      {...(binding.override
                                        ? { origin: 'override' as const }
                                        : {})}
                                      hidden={binding.hidden === true}
                                      changeable
                                      selectable={!manual}
                                      selected={selection.has(binding.id)}
                                      onToggle={(selected) =>
                                        selection.set(
                                          [selectableBinding(item, binding)],
                                          selected,
                                        )
                                      }
                                      onSelectLayer={() =>
                                        onSelectLayer([binding.nodeId])
                                      }
                                      onChange={() =>
                                        onChangeBinding(group, row, binding)
                                      }
                                    />
                                  )
                                })}
                            </ul>
                          )}
                        </ChangeRow>
                      )
                    })}
                  </ul>
                </section>
              )
            })}
          </>
        )}
      </Tabs>
      {!onTypography && (
        <InfoNote
          summary={`${values(
            countIn(
              () => true,
              () => true,
            ),
          )} still to migrate ${where}.`}
          label="How to change values"
        >
          <p>
            A click on a legacy variable selects its layers in Figma. The target
            opens the picker and changes every value in the row. Show the layers
            lists the values one by one, each with its own target. Tick values
            to change several at once in the bar at the bottom of the window.
          </p>
        </InfoNote>
      )}
      <WhyDialog
        item={why}
        overrides={overrides}
        kept={kept}
        onClose={() => setWhy(undefined)}
        onChangeRow={onChangeRow}
      />
    </div>
  )
}
