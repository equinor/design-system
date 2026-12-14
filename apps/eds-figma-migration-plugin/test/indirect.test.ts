/**
 * Indirect values (plan of 2026-11-27): a variable from another library,
 * or a local one, that aliases legacy variables, so the layers bound to it
 * still read the legacy libraries. Modelled on the case in Core Components:
 * `Header Border` in Internal Helper Variables (library Internal Helper
 * Components) on the hidden shadows of `eDS Logo [EDS]` aliases a legacy
 * Semantic variable in each of its modes, which aliases `🌗 Color scheme`.
 * Also the safety net for a layer that reads a legacy collection through
 * something the scan does not follow.
 */
import { describe, expect, it } from 'vitest'
import { getNewVariable, OLD } from '../src/mapping/inventory'
import { resolveVariable } from '../src/mapping/rules'
import { keptModes, planChanges, previewRun } from '../src/scan/apply-plan'
import {
  classifyUnits,
  indirectChainText,
  toOldVariable,
  toRoleContext,
} from '../src/scan/classify'
import { packFixture, unpackFixture } from '../src/scan/fixture'
import {
  buildMappingGroups,
  categoryAfter,
  DECIDE_LATER,
  effectiveCategory,
  FIX_IN_LIBRARY,
  isMappable,
  NO_OVERRIDES,
  REALIAS,
} from '../src/scan/mapping'
import type { Overrides } from '../src/scan/mapping'
import { buildReport } from '../src/scan/report'
import { healthOf, summariseEntries } from '../src/scan/summary'
import type {
  BindingRecord,
  IndirectMode,
  IndirectReach,
  RawUnit,
  RawVariable,
  ScanSummary,
} from '../src/scan/types'
import { unexplainedReads } from '../src/scan/unexplained'
import type { ApplyResult } from '../src/shared/messages'
import { nothingLeftText } from '../src/ui/labels'
import { realiasLines, runSummary } from '../src/ui/preview'
import { ROOT } from './helpers'

/** Internal Helper Variables, in the library Internal Helper Components */
const HELPER = 'e43289832a092b748f7ccf9e75363ed95c85e4b2'
const COLOR_LIGHT = '9de3044565afd7dd623bfcff1eead980bb479c08'

const legacySemantic = (name: string, colour: string): RawVariable => ({
  id: `VariableID:${OLD.staticSemantic}/${name}`,
  key: `key-${name}`,
  name,
  type: 'COLOR',
  collectionKey: OLD.staticSemantic,
  collectionName: 'Semantic',
  colour,
})

/** One mode of Header Border, with its chain down to Color Light. */
const mode = (
  modeId: string,
  modeName: string,
  semantic: string,
  scheme: string,
  colour: string,
): IndirectMode => ({
  modeId,
  modeName,
  steps: [
    {
      id: `VariableID:${OLD.staticSemantic}/${semantic}`,
      collectionKey: OLD.staticSemantic,
      collectionName: 'Semantic',
      name: semantic,
    },
    {
      id: `VariableID:${OLD.colorScheme}/${scheme}`,
      collectionKey: OLD.colorScheme,
      collectionName: '🌗 Color scheme',
      name: scheme,
    },
    {
      id: `VariableID:${COLOR_LIGHT}/Light/${scheme}`,
      collectionKey: COLOR_LIGHT,
      collectionName: 'Color Light',
      name: `Light/Moss Green/6`,
    },
  ],
  legacy: legacySemantic(semantic, colour),
})

const reach = (extra: Partial<IndirectReach> = {}): IndirectReach => ({
  remote: true,
  libraryName: 'Internal Helper Components',
  modeInForce: 'm:completed',
  modes: [
    mode(
      'm:completed',
      'Completed',
      'Border/Accent/Subtle',
      'Accent/6',
      '#73b1b5',
    ),
    mode(
      'm:wip',
      'Work in Progress',
      'Border/Warning/Subtle',
      'Warning/6',
      '#ffc67a',
    ),
  ],
  ...extra,
})

const headerBorder = (extra: Partial<IndirectReach> = {}): RawVariable => ({
  id: `VariableID:${HELPER}/1:2`,
  key: 'header-border-key',
  name: 'Header Border',
  type: 'COLOR',
  collectionKey: HELPER,
  collectionName: 'Internal Helper Variables',
  indirect: reach(extra),
})

const context = (names: string[]) => ({
  nodeType: 'INSTANCE',
  names: [...names, ROOT],
  modes: {},
})

/** The colour of a drop shadow on a logo, bound to Header Border. */
const shadow = (
  nodeId: string,
  variable: RawVariable,
  extra: Partial<RawUnit> = {},
): RawUnit =>
  ({
    nodeId,
    nodeName: 'eDS Logo [EDS]',
    nodeType: 'INSTANCE',
    entryId: 'card',
    path: ['.Component Card [EDS]', 'Header Container'],
    unit: 'variable',
    kind: 'effect',
    property: { type: 'effect', index: 0, field: 'color' },
    variable,
    context: context(['eDS Logo [EDS]', 'Header Container']),
    ...extra,
  }) as RawUnit

const records = (units: RawUnit[]) => classifyUnits(units)

describe('Indirect values: classification', () => {
  const [record] = records([shadow('11256:8', headerBorder())])

  it('puts a variable from another library that aliases legacy variables in Indirect', () => {
    expect(record.category).toBe('indirect')
    expect(record.rule).toBe('indirect/alias')
    expect(record.old).toBe('Header Border')
    expect(record.oldCollection).toBe('Internal Helper Variables')
    expect(isMappable(record)).toBe(true)
  })

  it('proposes for the layer what the rules propose for the first legacy variable under the mode in force', () => {
    const unit = shadow('11256:8', headerBorder())
    const expected = resolveVariable({
      kind: 'effect',
      variable: toOldVariable(
        legacySemantic('Border/Accent/Subtle', '#73b1b5'),
      ),
      context: toRoleContext(unit.context),
    })
    expect(record.candidates).toEqual(expected.candidates)
    expect(record.candidates?.[0]).toBeDefined()
    expect(getNewVariable(record.candidates?.[0] ?? '')).toBeDefined()
    // The layer shows the colour of the legacy variable in force.
    expect(record.oldColour).toBe('#73b1b5')
  })

  it('records the chain of every mode that reaches a legacy variable, with the legacy steps marked and a target for a re-alias', () => {
    const indirect = record.indirect
    expect(indirect?.variable.name).toBe('Header Border')
    expect(indirect?.libraryName).toBe('Internal Helper Components')
    expect(indirect?.modes.map((each) => each.modeName)).toEqual([
      'Completed',
      'Work in Progress',
    ])
    expect(indirect?.modes[0].inForce).toBe(true)
    expect(indirect?.modes[1].inForce).toBeUndefined()
    expect(indirect?.modes[0].steps.every((step) => step.legacy)).toBe(true)
    for (const each of indirect?.modes ?? []) {
      expect(getNewVariable(each.target ?? '')).toBeDefined()
    }
  })

  it('writes the chain the way the plan names it', () => {
    const indirect = record.indirect
    if (!indirect) throw new Error('no indirect record')
    expect(indirectChainText(indirect, indirect.modes[0])).toBe(
      'Header Border (Internal Helper Components, mode Completed) → Border/Accent/Subtle (Semantic, legacy) → Accent/6 (🌗 Color scheme, legacy) → Light/Moss Green/6 (Color Light, legacy)',
    )
    expect(record.reason).toContain(
      'Header Border is a variable from Internal Helper Components that aliases legacy variables, so this layer still reads a legacy library.',
    )
    expect(record.reason).not.toContain('not an EDS')
    expect(record.reason).toContain('The 2 modes that reach one')
  })

  it('reads every legacy collection in its chains, so a legacy mode above it stays', () => {
    expect(record.reads).toEqual(
      expect.arrayContaining([
        OLD.staticSemantic,
        OLD.colorScheme,
        COLOR_LIGHT,
      ]),
    )
  })

  it('names a local variable as in this file, and keeps its id for Revert', () => {
    const [local] = records([
      shadow('1:3', headerBorder({ remote: false, libraryName: undefined })),
    ])
    expect(local.oldVariable).toMatchObject({
      id: `VariableID:${HELPER}/1:2`,
      local: true,
    })
    expect(local.indirect?.remote).toBe(false)
    expect(local.reason).toContain('re-alias Header Border to EDS Beta')
  })

  it('proposes nothing for the layer when the mode in force reaches no legacy variable', () => {
    const [record] = records([
      shadow('1:4', headerBorder({ modeInForce: 'm:deprecated' })),
    ])
    expect(record.category).toBe('indirect')
    expect(record.candidates).toEqual([])
    expect(record.reason).toContain('Under the mode in force')
  })

  it('leaves a variable from another library that aliases no legacy variable in Other libraries', () => {
    const { indirect, ...plain } = headerBorder()
    void indirect
    const [record] = records([shadow('1:5', plain)])
    expect(record.category).toBe('other')
  })

  it('puts a value an instance takes from its main component in Inside instances, with the chain in its reason', () => {
    const [record] = records([
      shadow('I1:6;3:143', headerBorder(), { instanceId: '1:6' }),
    ])
    expect(record.category).toBe('inInstance')
    expect(record.reason).toContain('from its main component')
    expect(record.reason).toContain('Border/Accent/Subtle (Semantic, legacy)')
  })

  it('keeps an override of the instance in Indirect', () => {
    const [record] = records([
      shadow('I1:6;3:143', headerBorder(), {
        instanceId: '1:6',
        override: true,
      }),
    ])
    expect(record.category).toBe('indirect')
  })
})

describe('Indirect values: counts and health', () => {
  const recs = records([
    shadow('11256:8', headerBorder()),
    {
      ...shadow('11256:9', headerBorder()),
      variable: {
        id: 'VariableID:beta',
        key: 'beta',
        name: 'border/accent/muted',
        type: 'COLOR',
        collectionKey: '4d6ff509ffd397f98191dfee9da2b3cc783908c8',
        collectionName: 'semantic',
      },
    } as RawUnit,
  ])

  it('counts Indirect as scored, so health leaves it as not migrated', () => {
    const [entry] = summariseEntries(
      [
        {
          id: 'card',
          kind: 'component',
          name: 'Card',
          pageId: 'p',
          pageName: 'Helper Components',
          sections: [],
          nodeIds: ['card'],
        },
      ],
      recs,
      [],
    )
    expect(entry.counts.indirect).toBe(1)
    expect(entry.counts.migrated).toBe(1)
    expect(healthOf(entry.counts)).toBe(0.5)
  })
})

describe('Indirect values: the Mapping tab and the choices', () => {
  const recs = records([
    shadow('11256:8', headerBorder()),
    {
      ...shadow('11256:20', headerBorder()),
      nodeName: 'Header',
      kind: 'stroke',
      property: { type: 'paint', field: 'strokes', index: 0 },
    } as RawUnit,
  ])

  it('groups every use of the variable as one item', () => {
    const groups = buildMappingGroups(recs)
    expect(groups).toHaveLength(1)
    expect(groups[0].oldKey).toBe('indirect:header-border-key')
    expect(groups[0].count).toBe(2)
    expect(groups[0].rows.every((row) => row.outcome === 'indirect')).toBe(true)
    expect(groups[0].rows[0].indirect?.variable.name).toBe('Header Border')
  })

  it('applies nothing until a designer chooses, and stays Indirect when left to the library or decided later', () => {
    const proposal = { target: 'x', source: 'proposal' as const }
    expect(categoryAfter('indirect', proposal)).toBe('indirect')
    expect(
      categoryAfter('indirect', { target: FIX_IN_LIBRARY, source: 'row' }),
    ).toBe('indirect')
    expect(
      categoryAfter('indirect', { target: DECIDE_LATER, source: 'record' }),
    ).toBe('indirect')
    expect(categoryAfter('indirect', { target: REALIAS, source: 'row' })).toBe(
      'sure',
    )
    expect(planChanges(recs, NO_OVERRIDES, new Set(['card']))).toHaveLength(0)
  })

  it('plans an EDS Beta variable on the layer once a designer chooses it', () => {
    const [first] = recs
    const target = first.candidates?.[0] ?? ''
    const overrides: Overrides = { records: { [first.id]: target }, rows: {} }
    expect(effectiveCategory(first, overrides)).toBe('sure')
    const plan = planChanges(recs, overrides, new Set(['card']))
    expect(plan.map((change) => change.target)).toEqual([target])
  })

  it('counts a re-alias once per value in the run, and names the variable with the layers in the scan that use it', () => {
    const local = records([
      shadow('1:8', headerBorder({ remote: false, libraryName: undefined })),
      shadow('1:9', headerBorder({ remote: false, libraryName: undefined })),
    ])
    const rows = Object.fromEntries(
      buildMappingGroups(local)[0].rows.map((row) => [row.key, REALIAS]),
    )
    const overrides: Overrides = { records: {}, rows }
    const plan = planChanges(local, overrides, new Set(['card']))
    expect(plan.map((change) => change.target)).toEqual([REALIAS, REALIAS])
    const preview = previewRun(local, overrides, new Set(['card']))
    expect(preview.changes).toBe(2)
    expect(preview.variables).toBe(0)
    expect(preview.realiased).toEqual([{ name: 'Header Border', layers: 2 }])
  })

  it('names the one place whose Revert puts a re-alias back, in the confirmation and after the run', () => {
    const local = records([
      shadow('1:8', headerBorder({ remote: false, libraryName: undefined })),
    ])
    const rows = Object.fromEntries(
      buildMappingGroups(local)[0].rows.map((row) => [row.key, REALIAS]),
    )
    const overrides: Overrides = { records: {}, rows }
    const entries = summariseEntries(
      [
        {
          id: 'card',
          kind: 'component',
          name: 'Card',
          pageId: 'p',
          pageName: 'Helper Components',
          sections: [],
          nodeIds: ['card'],
        },
      ],
      local,
      [],
    )
    const place = { kind: 'component' as const, name: 'Card' }
    const preview = previewRun(
      local,
      overrides,
      new Set(['card']),
      undefined,
      [],
      entries,
    )
    expect(preview.realiased).toEqual([
      { name: 'Header Border', layers: 1, place },
    ])
    expect(realiasLines(preview)).toEqual([
      'Re-aliasing Header Border changes the variable in this file: the 1 layer in the scan that uses it changes, and so does every layer outside the scan that uses it. The plugin notes this change only in the main component Card: Revert main component there puts the variable back for every layer that uses it, and a Revert anywhere else leaves it as it is.',
    ])
    const result: ApplyResult = {
      planned: 1,
      applied: 1,
      values: 0,
      numbers: 0,
      modes: 0,
      layers: 1,
      modesKept: 0,
      resets: 0,
      failedFixes: [],
      realiased: [{ name: 'Header Border', place }],
      failed: [],
    }
    expect(runSummary({ kind: 'apply', result })).toBe(
      'Re-aliased Header Border to EDS Beta in this file, so every layer that uses it changes. Its change is noted in the main component Card, so Revert main component there puts it back.',
    )
    expect(
      runSummary({
        kind: 'apply',
        result: {
          ...result,
          realiased: [
            { name: 'Header Border', place },
            {
              name: 'Footer Border',
              place: { kind: 'frame', name: 'Footer' },
            },
          ],
        },
      }),
    ).toBe(
      'Re-aliased 2 variables to EDS Beta in this file, so every layer that uses them changes. Revert puts each back where its change is noted: Header Border in the main component Card, Footer Border in the frame Footer.',
    )
  })

  it('keeps a legacy 🌗 Color scheme mode above an Indirect value that stays', () => {
    const unit = shadow('11256:8', headerBorder(), { modeHolders: ['card'] })
    const modeUnit = {
      nodeId: 'card',
      nodeName: '.Component Card [EDS]',
      nodeType: 'COMPONENT_SET',
      entryId: 'card',
      path: [],
      unit: 'mode',
      property: { type: 'mode', collectionId: 'VariableCollectionId:scheme' },
      collectionId: 'VariableCollectionId:scheme',
      collectionKey: OLD.colorScheme,
      collectionName: '🌗 Color scheme',
      modeId: 'light',
      modeName: 'Light',
      modeHolders: ['card'],
      context: { nodeType: 'COMPONENT_SET', names: ['Card', ROOT], modes: {} },
    } as RawUnit
    const recs = records([unit, modeUnit])
    const kept = keptModes(recs, NO_OVERRIDES, new Set(['card']))
    expect(kept.map((item) => item.record.nodeId)).toEqual(['card'])
    expect(kept[0].holders.map((holder) => holder.category)).toEqual([
      'indirect',
    ])
  })
})

describe('Indirect values: a read the scan does not follow', () => {
  const unit = {
    nodeId: '2:1',
    nodeName: 'Title',
    nodeType: 'TEXT',
    entryId: 'card',
    path: ['Card'],
    unit: 'unexplained',
    property: { type: 'unexplained' },
    collections: [
      { key: OLD.colorScheme, name: '🌗 Color scheme' },
      { key: OLD.staticSemantic, name: 'Semantic' },
    ],
    context: { nodeType: 'TEXT', names: ['Title', ROOT], modes: {} },
  } as RawUnit
  const [record] = records([unit])

  it('is Indirect, with only Go to', () => {
    expect(record.category).toBe('indirect')
    expect(record.rule).toBe('indirect/unexplained')
    expect(isMappable(record)).toBe(false)
    expect(buildMappingGroups([record])).toHaveLength(0)
    expect(record.reads).toEqual([OLD.colorScheme, OLD.staticSemantic])
    expect(record.reason).toContain(
      'the legacy collections 🌗 Color scheme and Semantic',
    )
    expect(record.reason).toContain('does not follow yet')
  })

  it('keeps Changes from saying nothing is left while such a layer is', () => {
    expect(nothingLeftText(0, 'in the scope', 2)).toBe(
      'Nothing left to change in the scope. 2 layers read a legacy library through something the plugin does not follow, such as a style; the frame lists them under Indirect, with Go to.',
    )
    expect(nothingLeftText(0, 'in the scope')).toBe(
      'Nothing left to migrate in the scope.',
    )
  })

  it('keeps a legacy mode on the same layer while the read stays', () => {
    const style = { ...unit, modeHolders: ['2:1'] } as RawUnit
    const mode = {
      ...unit,
      unit: 'mode',
      property: { type: 'mode', collectionId: 'VariableCollectionId:scheme' },
      collectionId: 'VariableCollectionId:scheme',
      collectionKey: OLD.colorScheme,
      collectionName: '🌗 Color scheme',
      modeId: 'dark',
      modeName: 'Dark',
      modeHolders: ['2:1'],
    } as RawUnit
    const kept = keptModes(
      records([mode, style]),
      NO_OVERRIDES,
      new Set(['card']),
    )
    expect(kept.map((item) => item.holders[0].rule)).toEqual([
      'indirect/unexplained',
    ])
  })

  it('goes to Inside instances inside an instance', () => {
    const [inside] = records([
      { ...unit, nodeId: 'I3:1;2:1', instanceId: '3:1' } as RawUnit,
    ])
    expect(inside.category).toBe('inInstance')
  })
})

describe('The safety net: which layer reads a legacy collection', () => {
  it('finds a read that neither the units nor the children explain', () => {
    expect(
      unexplainedReads({
        listed: [OLD.colorScheme, OLD.staticSemantic],
        read: [],
        children: [],
      }),
    ).toEqual([OLD.colorScheme, OLD.staticSemantic])
  })

  it('explains a read through a unit on the layer, alias chains included', () => {
    expect(
      unexplainedReads({
        listed: [OLD.colorScheme, OLD.staticSemantic, COLOR_LIGHT],
        read: [HELPER, OLD.staticSemantic, OLD.colorScheme, COLOR_LIGHT],
        children: [],
      }),
    ).toEqual([])
  })

  it('leaves a read a child lists to the child', () => {
    // The card lists what the logo reads; the logo is where it happens.
    expect(
      unexplainedReads({
        listed: [OLD.colorScheme, HELPER],
        read: [],
        children: [OLD.colorScheme, HELPER],
      }),
    ).toEqual([])
    expect(
      unexplainedReads({
        listed: [OLD.colorScheme, OLD.staticSemantic],
        read: [],
        children: [OLD.colorScheme],
      }),
    ).toEqual([OLD.staticSemantic])
  })
})

describe('Indirect values: report and fixture', () => {
  const units = [
    shadow('11256:8', headerBorder()),
    {
      nodeId: '2:1',
      nodeName: 'Title',
      nodeType: 'TEXT',
      entryId: 'card',
      path: ['Card'],
      unit: 'unexplained',
      property: { type: 'unexplained' },
      collections: [{ key: OLD.colorScheme, name: '🌗 Color scheme' }],
      context: { nodeType: 'TEXT', names: ['Title', ROOT], modes: {} },
    } as RawUnit,
  ]
  const recs: BindingRecord[] = records(units)

  it('lists Indirect values with the variable, its library and the chains', () => {
    const entries = summariseEntries(
      [
        {
          id: 'card',
          kind: 'frame',
          name: 'Card',
          pageId: 'p',
          pageName: 'Helper Components',
          sections: [],
          nodeIds: ['card'],
        },
      ],
      recs,
      [],
    )
    const summary: ScanSummary = {
      scope: 'selection',
      scannedAt: '2026-11-27T10:00:00.000Z',
      mappingVersion: 'test',
      pages: [{ id: 'p', name: 'Helper Components' }],
      nodesScanned: 3,
      totals: entries[0].counts,
      health: entries[0].health,
      entries,
    }
    const report = buildReport({
      fileName: 'Core Components',
      summary,
      records: recs,
      oldInstances: [],
      overrides: { records: { [recs[0].id]: FIX_IN_LIBRARY }, rows: {} },
    })
    expect(report.markdown).toContain('## Indirect (2)')
    expect(report.markdown).toContain('| Indirect |')
    expect(report.markdown).toContain(
      'Header Border (Internal Helper Components, mode Completed) → Border/Accent/Subtle (Semantic, legacy)',
    )
    expect(report.markdown).toContain('Fix it in the library')
    expect(report.markdown).toContain('Find it in Figma')
    expect(report.csv).toContain('Indirect')
  })

  it('keeps the modes of an Indirect value and a read the scan does not follow through the fixture format', () => {
    const packed = packFixture(
      {
        generatedAt: '2026-11-27',
        fileName: 'Core Components',
        frame: { id: 'card', name: 'Card' },
      },
      units,
    )
    const unpacked = unpackFixture(packed)
    expect(unpacked).toEqual(units.map((unit) => ({ ...unit })))
    expect(classifyUnits(unpacked)).toEqual(recs)
  })
})
