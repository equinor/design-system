/**
 * Indirect values on the main thread, against a stand-in for `figma` with
 * only the calls the scanner, Apply and Revert frame make (plan of
 * 2026-11-27): the scanner follows a variable from another library or a
 * local one into the legacy libraries in every mode of its collection, the
 * safety net finds the layer that reads a legacy collection through
 * something the scan does not follow, and a re-alias of a local variable is
 * applied, read back, logged and reverted.
 *
 * The layers and variables are plain objects with the fields the code
 * reads. These files are typed with the Figma typings (tsconfig.plugin.json).
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NEW, NEW_VARIABLES, OLD } from '../../src/mapping/inventory'
import {
  OLD_COLLECTION_KEYS,
  OLD_DENSITY_KEY,
} from '../../src/mapping/old-keys'
import { applyChanges } from '../../src/plugin/apply/apply'
import { revertRoots } from '../../src/plugin/apply/revert'
import { Collector } from '../../src/plugin/scan/collect'
import { classifyUnits } from '../../src/scan/classify'
import { buildMappingGroups, REALIAS } from '../../src/scan/mapping'
import type { Overrides } from '../../src/scan/mapping'
import { summariseEntries } from '../../src/scan/summary'
import type { RawUnit } from '../../src/scan/types'
import { LOG_KEY, NAMESPACE } from '../../src/shared/changelog'
import type { LogEntry } from '../../src/shared/changelog'

const HELPER = 'e43289832a092b748f7ccf9e75363ed95c85e4b2'
const COLOR_LIGHT = '9de3044565afd7dd623bfcff1eead980bb479c08'
const COLOR_DARK = 'd2fe6c2b7d952c2cd73029c375a713b2a1225635'

const id = (key: string) => `VariableCollectionId:${key}/1:1`
const PAGE = { type: 'PAGE', id: '0:1', parent: null }

type Value = VariableValue
type FakeVariable = {
  id: string
  key: string
  name: string
  remote: boolean
  resolvedType: VariableResolvedDataType
  variableCollectionId: string
  valuesByMode: Record<string, Value>
  setValueForMode: (modeId: string, value: Value) => void
  resolveForConsumer: () => { value: Value }
}

const RGB = { r: 0.45, g: 0.69, b: 0.71, a: 1 }

let variables: Map<string, FakeVariable>
let collections: Map<string, unknown>
let nodes: Map<string, Record<string, unknown>>
let failSetValue: boolean

function variable(
  variableId: string,
  name: string,
  collectionKey: string,
  values: Record<string, Value>,
  extra: Partial<FakeVariable> = {},
): FakeVariable {
  const found: FakeVariable = {
    id: variableId,
    key: `key-${name}`,
    name,
    remote: true,
    resolvedType: 'COLOR',
    variableCollectionId: id(collectionKey),
    valuesByMode: values,
    setValueForMode: (modeId, value) => {
      if (failSetValue) return
      found.valuesByMode = { ...found.valuesByMode, [modeId]: value }
    },
    resolveForConsumer: () => ({ value: RGB }),
    ...extra,
  }
  variables.set(variableId, found)
  return found
}

const alias = (to: string): VariableAlias => ({
  type: 'VARIABLE_ALIAS',
  id: to,
})

function collection(
  key: string,
  name: string,
  modes: [string, string][],
  remote = true,
) {
  collections.set(id(key), {
    id: id(key),
    key,
    name,
    remote,
    defaultModeId: modes[0][0],
    modes: modes.map(([modeId, modeName]) => ({ modeId, name: modeName })),
  })
}

/** Shared plugin data, as a layer keeps it. */
function pluginData() {
  const data = new Map<string, string>()
  return {
    getSharedPluginData: (namespace: string, key: string) =>
      data.get(`${namespace}/${key}`) ?? '',
    setSharedPluginData: (namespace: string, key: string, value: string) => {
      data.set(`${namespace}/${key}`, value)
    },
  }
}

function layer(
  nodeId: string,
  name: string,
  type: string,
  extra: Record<string, unknown> = {},
): Record<string, unknown> {
  const node: Record<string, unknown> = {
    id: nodeId,
    name,
    type,
    visible: true,
    removed: false,
    parent: PAGE,
    boundVariables: {},
    fills: [],
    strokes: [],
    effects: [],
    reactions: [],
    explicitVariableModes: {},
    resolvedVariableModes: {},
    width: 100,
    height: 20,
    ...pluginData(),
    ...extra,
  }
  for (const child of (node.children as Record<string, unknown>[]) ?? []) {
    child.parent = node
  }
  nodes.set(nodeId, node)
  return node
}

/** The collection key in a collection id of the stand-in. */
const keyOf = (collectionId: string) =>
  collectionId.slice('VariableCollectionId:'.length).split('/')[0]

/**
 * The collections a variable reaches through its aliases in any mode, its
 * own included: what Figma lists for a layer that reads it.
 */
function reached(variableId: string): string[] {
  const keys = new Set<string>()
  const queue = [variableId]
  const seen = new Set(queue)
  while (queue.length > 0) {
    const found = variables.get(queue.shift() ?? '')
    if (!found) continue
    keys.add(keyOf(found.variableCollectionId))
    for (const value of Object.values(found.valuesByMode)) {
      const to = (value as Partial<VariableAlias>).id
      if (to && !seen.has(to)) {
        seen.add(to)
        queue.push(to)
      }
    }
  }
  return [...keys]
}

/**
 * Sets `resolvedVariableModes` on a layer and the layers below it the way
 * Figma does (Core Components, 2026-11-27): the collections the layer and
 * the layers below it read, from each layer's `reads`, and never the
 * collection of an explicit mode, which no layer lists for the mode alone.
 */
function settle(node: Record<string, unknown>): Set<string> {
  const keys = new Set((node.reads as string[] | undefined) ?? [])
  for (const child of (node.children as Record<string, unknown>[]) ?? []) {
    for (const key of settle(child)) keys.add(key)
  }
  node.resolvedVariableModes = Object.fromEntries(
    [...keys].map((key) => [id(key), 'mode']),
  )
  return keys
}

/** The legacy colour scheme and the two collections under it, which every legacy colour reaches. */
function colourScheme() {
  collection(OLD.staticSemantic, 'Semantic', [['s', 'Mode 1']])
  collection(OLD.colorScheme, '🌗 Color scheme', [
    ['light', 'Light'],
    ['dark', 'Dark'],
  ])
  collection(COLOR_LIGHT, 'Color Light', [['l', 'Value']])
  collection(COLOR_DARK, 'Color Dark', [['d', 'Value']])
  variable('light/moss', 'Light/Moss Green/6', COLOR_LIGHT, { l: RGB })
  variable('dark/moss', 'Dark/Moss Green/6', COLOR_DARK, { d: RGB })
  variable('scheme/accent', 'Accent/6', OLD.colorScheme, {
    light: alias('light/moss'),
    dark: alias('dark/moss'),
  })
  variable('semantic/accent', 'Border/Accent/Subtle', OLD.staticSemantic, {
    s: alias('scheme/accent'),
  })
}

/**
 * The card of Core Components, made small: a logo whose hidden shadow is
 * bound to Header Border, a sibling without values, and a badge that reads
 * `🌗 Color scheme` through something the scan does not follow.
 */
function card(remote: boolean) {
  collection(
    HELPER,
    'Internal Helper Variables',
    [
      ['m:completed', 'Completed'],
      ['m:wip', 'Work in Progress'],
      ['m:deprecated', 'Deprecated'],
    ],
    remote,
  )
  colourScheme()
  collection(NEW.semantic, 'semantic', [['b', 'Mode 1']])
  variable('light/amber', 'Light/Amber/6', COLOR_LIGHT, { l: RGB })
  variable('dark/amber', 'Dark/Amber/6', COLOR_DARK, { d: RGB })
  variable('scheme/warning', 'Warning/6', OLD.colorScheme, {
    light: alias('light/amber'),
    dark: alias('dark/amber'),
  })
  variable('semantic/warning', 'Border/Warning/Subtle', OLD.staticSemantic, {
    s: alias('scheme/warning'),
  })
  const helper = variable(
    'helper/header-border',
    'Header Border',
    HELPER,
    {
      'm:completed': alias('semantic/accent'),
      'm:wip': alias('semantic/warning'),
      'm:deprecated': { r: 1, g: 0, b: 0, a: 1 },
    },
    { remote, key: 'header-border-key' },
  )
  const logo = layer('11256:8', 'eDS Logo [EDS]', 'FRAME', {
    children: [],
    effects: [
      {
        type: 'DROP_SHADOW',
        visible: false,
        boundVariables: { color: alias(helper.id) },
      },
    ],
    reads: reached(helper.id),
  })
  const sibling = layer('11256:9', 'Frame 8', 'FRAME', { children: [] })
  // A style on the badge reads the legacy colour scheme.
  const badge = layer('11256:10', 'Badge', 'RECTANGLE', {
    reads: [OLD.colorScheme],
  })
  const root = layer('11256:12335', '.Component Card [EDS]', 'FRAME', {
    children: [logo, sibling, badge],
  })
  settle(root)
  return { root, logo, sibling, badge, helper }
}

async function collect(root: Record<string, unknown>): Promise<RawUnit[]> {
  const collector = new Collector({
    densityKey: OLD_DENSITY_KEY,
    oldKeys: OLD_COLLECTION_KEYS,
  })
  await collector.collectEntry(
    [root as unknown as SceneNode],
    root.id as string,
    {},
  )
  return collector.units
}

beforeEach(() => {
  variables = new Map()
  collections = new Map()
  nodes = new Map()
  failSetValue = false
  vi.unstubAllGlobals()
  vi.stubGlobal('figma', {
    mixed: Symbol('mixed'),
    skipInvisibleInstanceChildren: false,
    commitUndo: () => undefined,
    getNodeByIdAsync: (nodeId: string) =>
      Promise.resolve(nodes.get(nodeId) ?? null),
    teamLibrary: {
      getAvailableLibraryVariableCollectionsAsync: () =>
        Promise.resolve([
          {
            key: HELPER,
            name: 'Internal Helper Variables',
            libraryName: 'Internal Helper Components',
          },
        ]),
    },
    variables: {
      getVariableByIdAsync: (variableId: string) =>
        Promise.resolve(variables.get(variableId) ?? null),
      getVariableCollectionByIdAsync: (collectionId: string) =>
        Promise.resolve(collections.get(collectionId) ?? null),
      createVariableAlias: (to: { id: string }) => alias(to.id),
      setBoundVariableForEffect: (
        effect: { boundVariables?: Record<string, unknown> },
        field: string,
        to: { id: string } | null,
      ) => ({
        ...effect,
        boundVariables: {
          ...effect.boundVariables,
          [field]: to ? alias(to.id) : undefined,
        },
      }),
      // An EDS Beta variable, imported by its key from the inventory
      importVariableByKeyAsync: (key: string) => {
        const beta = NEW_VARIABLES.find((candidate) => candidate.key === key)
        if (!beta) return Promise.reject(new Error('404'))
        const found =
          variables.get(`beta/${key}`) ??
          variable(`beta/${key}`, beta.name, NEW.semantic, { b: RGB })
        found.key = key
        found.resolvedType = beta.type as VariableResolvedDataType
        return Promise.resolve(found)
      },
    },
  })
})

describe('The scan of an Indirect value', () => {
  it('follows the variable into the legacy libraries in every mode of its collection', async () => {
    const { root } = card(true)
    const units = await collect(root)
    const shadow = units.find(
      (unit) => unit.unit === 'variable' && unit.nodeId === '11256:8',
    )
    if (shadow?.unit !== 'variable') throw new Error('no shadow unit')
    const reach = shadow.variable.indirect
    expect(reach).toMatchObject({
      remote: true,
      libraryName: 'Internal Helper Components',
      modeInForce: 'm:completed',
    })
    // Deprecated is a colour of its own, so it reaches no legacy variable.
    expect(reach?.modes.map((mode) => mode.modeName)).toEqual([
      'Completed',
      'Work in Progress',
    ])
    expect(reach?.modes[0].steps.map((step) => step.name)).toEqual([
      'Border/Accent/Subtle',
      'Accent/6',
      'Light/Moss Green/6',
    ])
    expect(reach?.modes[0].steps[1].collectionName).toBe('🌗 Color scheme')
    expect(reach?.modes[0].legacy).toMatchObject({
      name: 'Border/Accent/Subtle',
      collectionKey: OLD.staticSemantic,
      colour: '#73b0b5',
    })
    const [record] = classifyUnits([shadow])
    expect(record.category).toBe('indirect')
  })

  it('finds the layer that reads a legacy collection through something the scan does not follow, and only that one', async () => {
    const { root } = card(true)
    const units = await collect(root)
    const unexplained = units.filter((unit) => unit.unit === 'unexplained')
    expect(unexplained.map((unit) => unit.nodeName)).toEqual(['Badge'])
    expect(unexplained[0]).toMatchObject({
      collections: [{ key: OLD.colorScheme, name: '🌗 Color scheme' }],
    })
  })

  it('leaves the parent of a layer with a legacy mode to that layer, which lists what is read below the mode', async () => {
    colourScheme()
    // A bar bound to a legacy colour, in a header that sets the legacy
    // colour scheme Dark, in a frame that sets nothing
    const bar = layer('3:3', 'Bar', 'RECTANGLE', {
      fills: [
        {
          type: 'SOLID',
          visible: true,
          opacity: 1,
          boundVariables: { color: alias('semantic/accent') },
        },
      ],
      reads: reached('semantic/accent'),
    })
    const header = layer('3:2', 'Header', 'FRAME', {
      children: [bar],
      explicitVariableModes: { [id(OLD.colorScheme)]: 'dark' },
    })
    const root = layer('3:1', 'Frame', 'FRAME', { children: [header] })
    settle(root)
    expect(Object.keys(header.resolvedVariableModes as object)).toContain(
      id(OLD.colorScheme),
    )
    const units = await collect(root)
    expect(units.map((unit) => unit.unit)).toEqual(['mode', 'variable'])
  })

  it('finds nothing for a legacy mode that nothing below reads, since no layer lists it', async () => {
    colourScheme()
    const bar = layer('3:3', 'Bar', 'RECTANGLE')
    const header = layer('3:2', 'Header', 'FRAME', {
      children: [bar],
      explicitVariableModes: { [id(OLD.colorScheme)]: 'dark' },
    })
    const root = layer('3:1', 'Frame', 'FRAME', { children: [header] })
    settle(root)
    expect(header.resolvedVariableModes).toEqual({})
    const units = await collect(root)
    expect(units.map((unit) => unit.unit)).toEqual(['mode'])
  })

  it('does not let a legacy mode explain a read on the same layer, such as a style beside it', async () => {
    colourScheme()
    const bar = layer('3:3', 'Bar', 'RECTANGLE')
    // The header sets the legacy colour scheme and has a style that reads it.
    const header = layer('3:2', 'Header', 'FRAME', {
      children: [bar],
      explicitVariableModes: { [id(OLD.colorScheme)]: 'dark' },
      reads: [OLD.colorScheme],
    })
    const root = layer('3:1', 'Frame', 'FRAME', { children: [header] })
    settle(root)
    const units = await collect(root)
    const unexplained = units.filter((unit) => unit.unit === 'unexplained')
    expect(unexplained.map((unit) => unit.nodeName)).toEqual(['Header'])
    expect(unexplained[0]).toMatchObject({
      collections: [{ key: OLD.colorScheme, name: '🌗 Color scheme' }],
    })
  })

  it('flags a text whose typography variable from another library aliases a legacy one', async () => {
    collection(HELPER, 'Internal Helper Variables', [['m:1', 'Completed']])
    collection(OLD.fontSize, '🅰️ Font and icon size', [['f', 'Value']])
    variable(
      'legacy/size',
      'Font size/lg',
      OLD.fontSize,
      { f: 18 },
      { resolvedType: 'FLOAT' },
    )
    variable(
      'helper/title-size',
      'Title size',
      HELPER,
      { 'm:1': alias('legacy/size') },
      { resolvedType: 'FLOAT' },
    )
    const title = layer('5:2', 'Title', 'TEXT', {
      characters: 'Hello',
      textAutoResize: 'WIDTH_AND_HEIGHT',
      fontSize: 18,
      getStyledTextSegments: () => [
        {
          start: 0,
          end: 5,
          fontName: { family: 'Inter', style: 'Regular' },
          fontSize: 18,
          textStyleId: '',
          boundVariables: { fontSize: alias('helper/title-size') },
        },
      ],
      getRangeTextCase: () => 'ORIGINAL',
      reads: reached('helper/title-size'),
    })
    const root = layer('5:1', 'Frame', 'FRAME', { children: [title] })
    settle(root)
    const units = await collect(root)
    const unexplained = units.filter((unit) => unit.unit === 'unexplained')
    // The typography itself is from another library, so Other libraries,
    // and the read of the legacy collection is flagged on the text.
    expect(unexplained.map((unit) => unit.nodeName)).toEqual(['Title'])
    expect(unexplained[0]).toMatchObject({
      collections: [{ key: OLD.fontSize, name: '🅰️ Font and icon size' }],
    })
    expect(classifyUnits(units).map((record) => record.category)).toEqual([
      'other',
      'indirect',
    ])
  })

  it('looks no further down than a layer that lists no legacy collection', async () => {
    const leaf = layer('4:2', 'Leaf', 'RECTANGLE')
    const root = layer('4:1', 'Frame', 'FRAME', { children: [leaf] })
    settle(root)
    let reads = 0
    Object.defineProperty(leaf, 'resolvedVariableModes', {
      get: () => {
        reads += 1
        return {}
      },
    })
    await collect(root)
    expect(reads).toBe(0)
  })
})

describe('Re-alias of a variable in this file', () => {
  async function scanAndChoose() {
    const scene = card(false)
    // The badge's read is not part of these tests.
    scene.badge.reads = []
    settle(scene.root)
    const records = classifyUnits(await collect(scene.root))
    const groups = buildMappingGroups(records)
    const overrides: Overrides = {
      records: {},
      rows: Object.fromEntries(groups[0].rows.map((row) => [row.key, REALIAS])),
    }
    return { ...scene, records, overrides }
  }

  it('aliases the EDS Beta proposal in each mode that reached a legacy variable, logs the old aliases, and Revert frame puts them back', async () => {
    const { root, logo, helper, records, overrides } = await scanAndChoose()
    const [record] = records
    const targets = record.indirect?.modes.map((mode) => mode.target)
    expect(targets?.every(Boolean)).toBe(true)

    const entries = summariseEntries(
      [
        {
          id: root.id as string,
          kind: 'frame',
          name: root.name as string,
          pageId: 'p',
          pageName: 'Components',
          sections: [],
          nodeIds: [root.id as string],
        },
      ],
      records,
      [],
    )
    const result = await applyChanges(
      records,
      overrides,
      new Set([root.id as string]),
      () => undefined,
      undefined,
      entries,
    )
    expect(result.failed).toEqual([])
    // The window names the frame whose Revert puts the variable back.
    expect(result.realiased).toEqual([
      {
        name: 'Header Border',
        place: { kind: 'frame', name: '.Component Card [EDS]' },
      },
    ])
    expect(result.applied).toBe(1)
    const after = (modeId: string) =>
      variables.get((helper.valuesByMode[modeId] as VariableAlias).id)?.name
    expect(after('m:completed')).toBe(targets?.[0])
    expect(after('m:wip')).toBe(targets?.[1])
    // The mode that reached no legacy variable is left as it was.
    expect(helper.valuesByMode['m:deprecated']).toEqual({
      r: 1,
      g: 0,
      b: 0,
      a: 1,
    })
    const log = JSON.parse(
      (logo.getSharedPluginData as (a: string, b: string) => string)(
        NAMESPACE,
        LOG_KEY,
      ),
    ) as LogEntry[]
    expect(log).toHaveLength(1)
    expect(log[0].old).toMatchObject({
      type: 'aliases',
      variable: { name: 'Header Border' },
      modes: [
        { modeName: 'Completed', alias: { name: 'Border/Accent/Subtle' } },
        {
          modeName: 'Work in Progress',
          alias: { name: 'Border/Warning/Subtle' },
        },
      ],
    })

    // A scan after Apply: the variable reaches no legacy collection any
    // more, so Figma lists none on the layers, and it is Other libraries.
    logo.reads = reached(helper.id)
    settle(root)
    expect(logo.resolvedVariableModes).not.toHaveProperty(id(OLD.colorScheme))
    const rescan = classifyUnits(await collect(root))
    expect(rescan.map((each) => each.category)).toEqual(['other'])

    const reverted = await revertRoots([root as unknown as SceneNode])
    expect(reverted.failed).toEqual([])
    expect(reverted.reverted).toBe(1)
    expect(helper.valuesByMode['m:completed']).toEqual(alias('semantic/accent'))
    expect(helper.valuesByMode['m:wip']).toEqual(alias('semantic/warning'))
  })

  it('binds the layer to EDS Beta instead, and Revert frame binds the variable in this file again, found by its id', async () => {
    const { root, logo, helper, records } = await scanAndChoose()
    const [record] = records
    const target = record.candidates?.[0] ?? ''
    const overrides: Overrides = { records: { [record.id]: target }, rows: {} }
    const result = await applyChanges(
      records,
      overrides,
      new Set([root.id as string]),
      () => undefined,
    )
    expect(result.failed).toEqual([])
    const bound = () =>
      (logo.effects as { boundVariables: { color: VariableAlias } }[])[0]
        .boundVariables.color.id
    expect(variables.get(bound())?.name).toBe(target)
    const [entry] = JSON.parse(
      (logo.getSharedPluginData as (a: string, b: string) => string)(
        NAMESPACE,
        LOG_KEY,
      ),
    ) as LogEntry[]
    expect(entry.old).toMatchObject({
      type: 'variable',
      name: 'Header Border',
      id: helper.id,
    })
    const reverted = await revertRoots([root as unknown as SceneNode])
    expect(reverted.failed).toEqual([])
    expect(bound()).toBe(helper.id)
  })

  it('changes nothing when the variable has changed since the scan', async () => {
    const { root, helper, records, overrides } = await scanAndChoose()
    helper.valuesByMode = {
      ...helper.valuesByMode,
      'm:wip': alias('semantic/accent'),
    }
    const result = await applyChanges(
      records,
      overrides,
      new Set([root.id as string]),
      () => undefined,
    )
    expect(result.applied).toBe(0)
    expect(result.failed[0].message).toContain(
      'Header Border has changed in Work in Progress since the scan',
    )
    expect(helper.valuesByMode['m:completed']).toEqual(alias('semantic/accent'))
  })

  it('puts back what it wrote when Figma does not keep a mode', async () => {
    const { root, helper, records, overrides } = await scanAndChoose()
    failSetValue = true
    const result = await applyChanges(
      records,
      overrides,
      new Set([root.id as string]),
      () => undefined,
    )
    expect(result.applied).toBe(0)
    expect(result.failed[0].message).toContain('Figma did not keep')
    expect(helper.valuesByMode['m:completed']).toEqual(alias('semantic/accent'))
    expect(result.realiased).toBeUndefined()
  })

  it('leaves a variable that someone changed after the re-alias, and says so', async () => {
    const { root, helper, records, overrides } = await scanAndChoose()
    await applyChanges(
      records,
      overrides,
      new Set([root.id as string]),
      () => undefined,
    )
    helper.valuesByMode = {
      ...helper.valuesByMode,
      'm:completed': { r: 0, g: 0, b: 0, a: 1 },
    }
    const reverted = await revertRoots([root as unknown as SceneNode])
    expect(reverted.reverted).toBe(0)
    expect(reverted.failed[0].message).toContain(
      'Header Border has changed in Completed since the plugin re-aliased it',
    )
  })
})
