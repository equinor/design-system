/**
 * Turns the raw units of a scan into records: which category each one is in,
 * and for old variables outside instances, what the rules propose.
 */
import { literalText, literalValue } from '../mapping/literal'
import { nearNamesMatch } from '../mapping/role'
import { isResetTarget, resetTarget, resetVariable } from '../mapping/reset'
import { propertyLabel } from './labels'
import { INSTANCE_LOCKED_FIELDS } from './locked-fields'
import { targetDensity } from '../mapping/density'
import { targetScheme } from '../mapping/scheme'
import {
  collectionOrigin,
  getNewTextStyle,
  isNewTextStyleKey,
  libraryCollectionKeys,
  OLD,
  oldCollectionInfo,
} from '../mapping/inventory'
import {
  legacyTypographyText,
  resolveMode,
  resolveTypography,
  resolveVariable,
} from '../mapping/rules'
import type {
  OldVariable,
  RoleContext,
  TypographyField,
} from '../mapping/types'
import type {
  BindingRecord,
  IndirectReach,
  IndirectRecord,
  IndirectRecordMode,
  PropertyGroup,
  PropertyRef,
  RawContext,
  RawUnit,
  RawVariable,
} from './types'

/**
 * The target of a legacy mode that is only cleared, with no new mode set.
 * Apply clears the mode once no value below it reads it; while one does,
 * the run keeps the mode (apply-plan.ts, keptModeChanges). The proposal and
 * a designer's choice of it mean the same.
 */
export const CLEAR_MODE = 'clear'

/**
 * A designer's choice to remove a legacy mode in the next run although
 * values below it read it, so those values change. Never a proposal: the
 * picker offers it only on a legacy mode that waits (Waiting), with a label
 * that says what changes. Apply clears the mode as for CLEAR_MODE, without
 * keeping it, and logs the change as confirmed.
 */
export const REMOVE_ANYWAY = 'remove-anyway'

export function propertyKey(property: PropertyRef): string {
  switch (property.type) {
    case 'paint':
      return `${property.field}[${property.index}]${property.range ? `@${property.range.join('-')}` : ''}`
    case 'effect':
      return `effects[${property.index}].${property.field}`
    case 'field':
      return property.field
    case 'typography':
      return `typography${property.range ? `@${property.range.join('-')}` : ''}`
    case 'mode':
      return `mode:${property.collectionId}`
    case 'unexplained':
      return 'unexplained'
  }
}

export function toOldVariable(variable: RawVariable): OldVariable {
  return {
    collectionKey: variable.collectionKey,
    name: variable.name,
    type: variable.type,
    chain: variable.chain,
    resolvedValue: variable.resolvedValue,
    value: variable.value,
    ...(variable.colour !== undefined ? { colour: variable.colour } : {}),
  }
}

export function toRoleContext(raw: RawContext): RoleContext {
  const { fillUnder, ...rest } = raw
  if (!fillUnder) return rest
  const variable = fillUnder.variable
  const origin = variable ? collectionOrigin(variable.collectionKey) : 'other'
  return {
    ...rest,
    fillUnder: {
      context: fillUnder.context,
      oldVariable:
        variable && origin === 'old' ? toOldVariable(variable) : undefined,
      newVariableName: variable && origin === 'new' ? variable.name : undefined,
    },
  }
}

function describe(variable: RawVariable): string {
  return variable.collectionName
    ? `${variable.name} (${variable.collectionName})`
    : variable.name
}

/**
 * The legacy collections a variable reads. A number variable reads its own
 * collection and the collections its alias chain passes through. The colour
 * chains are not followed, so a colour reads every collection in its library
 * and the shared colour scheme.
 */
export function readsOf(variable: RawVariable): string[] {
  if (variable.type === 'COLOR') {
    const info = oldCollectionInfo(variable.collectionKey)
    if (!info) return [variable.collectionKey]
    return [
      ...new Set([
        ...libraryCollectionKeys(info.libraryId),
        OLD.colorScheme,
        variable.collectionKey,
      ]),
    ]
  }
  return [
    ...new Set([
      variable.collectionKey,
      ...(variable.chain ?? []).map((step) => step.collectionKey),
    ]),
  ]
}

/**
 * The legacy collections an Indirect value reads: every legacy collection
 * in its chains, in every mode that reaches one, and what the first legacy
 * variable of each chain reads as a bound legacy variable does (readsOf). A
 * legacy mode above the value stays while the value does: clearing a legacy
 * `🌗 Color scheme` mode above `Header Border` would change what it
 * resolves to.
 */
export function indirectReads(reach: IndirectReach): string[] {
  const keys = new Set<string>()
  for (const mode of reach.modes) {
    for (const step of mode.steps) {
      if (collectionOrigin(step.collectionKey) === 'old') {
        keys.add(step.collectionKey)
      }
    }
    for (const key of readsOf(mode.legacy)) keys.add(key)
  }
  return [...keys]
}

/** Where an Indirect value's variable is: its library, or this file. */
export function indirectSource(indirect: IndirectRecord): string {
  return indirect.remote
    ? (indirect.libraryName ?? indirect.variable.collectionName)
    : `${indirect.variable.collectionName} in this file`
}

/**
 * One mode's chain in words: “Header Border (Internal Helper Components,
 * mode Completed) → Border/Accent/Subtle (Semantic, legacy) → Accent/6
 * (🌗 Color scheme, legacy)”.
 */
export function indirectChainText(
  indirect: IndirectRecord,
  mode: IndirectRecordMode,
): string {
  const head = `${indirect.variable.name} (${indirectSource(indirect)}, mode ${mode.modeName})`
  const steps = mode.steps.map(
    (step) =>
      `${step.name} (${step.collectionName || 'a collection the plugin cannot read'}${step.legacy ? ', legacy' : ''})`,
  )
  return [head, ...steps].join(' → ')
}

/**
 * The ways to fix an Indirect value, for its reason, as the picker offers
 * them: EDS Beta on the layer always; for a library variable, leaving it to
 * the library; for a variable in this file, a re-alias when every mode that
 * reaches a legacy variable has an EDS Beta proposal.
 */
function indirectChoices(indirect: IndirectRecord): string {
  const { name, collectionName } = indirect.variable
  const layer = `bind the layer to EDS Beta, which drops ${name} and the modes of ${collectionName} from the layer`
  if (indirect.remote) {
    return `Choose how to fix it: ${layer}, or leave it to ${indirect.libraryName ? `the library ${indirect.libraryName}` : 'its library'}, where the owner changes what each mode aliases.`
  }
  return indirect.modes.every((mode) => mode.target !== undefined)
    ? `Choose how to fix it: ${layer}, or re-alias ${name} to EDS Beta in this file, which changes every layer that uses it.`
    : `To fix it, ${layer}. The plugin has no EDS Beta proposal for every mode of ${name}, so it cannot re-alias it; change what ${name} aliases in Figma's variables to fix every layer at once.`
}

/**
 * What an Indirect value's variable is and how it reaches the legacy
 * libraries: the variable, where it is, and each mode's chain.
 */
export function indirectLead(indirect: IndirectRecord): string {
  const { name } = indirect.variable
  const where = indirect.remote
    ? `a variable from ${indirect.libraryName ?? `the collection ${indirect.variable.collectionName}`}`
    : 'a variable in this file'
  const chains = indirect.modes
    .map((mode) => indirectChainText(indirect, mode))
    .join('; ')
  return `${name} is ${where} that aliases legacy variables, so this layer still reads a legacy library. ${indirect.modes.length === 1 ? 'The mode that reaches one' : `The ${indirect.modes.length} modes that reach one`}: ${chains}.`
}

/**
 * Why a value is Indirect, for the report and the window: how it reaches
 * the legacy libraries (indirectLead), the ways to fix it, and the
 * proposal for the layer with the rule's reason. Without a proposal, the
 * mode in force reaches no legacy variable.
 */
export function indirectReason(
  indirect: IndirectRecord,
  proposal?: { target?: string; legacy: string; reason: string },
): string {
  const { name } = indirect.variable
  const why =
    proposal && `${proposal.reason}${/[.!?]$/.test(proposal.reason) ? '' : '.'}`
  const layer = !proposal
    ? `Under the mode in force, ${name} reads no legacy variable, so the plugin proposes no EDS Beta variable for the layer.`
    : proposal.target
      ? `For the layer, the plugin proposes ${literalText(proposal.target) ?? proposal.target} in place of ${proposal.legacy}: ${why}`
      : `The EDS Beta has nothing to propose for the layer in place of ${proposal.legacy}: ${why}`
  return `${indirectLead(indirect)} ${indirectChoices(indirect)} ${layer}`
}

/**
 * What the owner of the library has to change, once a designer leaves an
 * Indirect value to the library (FIX_IN_LIBRARY): the variable, and for each
 * mode the legacy variable it aliases, with the plugin's proposal for it.
 */
export function libraryAdvice(indirect: IndirectRecord): string {
  const { name } = indirect.variable
  const modes = indirect.modes.map((mode) => {
    const legacy = mode.steps.find((step) => step.legacy)
    const aliased = legacy
      ? `the legacy ${legacy.name} (${legacy.collectionName})`
      : 'a legacy variable'
    return `in ${mode.modeName} it aliases ${aliased}${mode.target ? `, for which the plugin proposes ${mode.target}` : ''}`
  })
  const who = indirect.libraryName
    ? `the owner of the library ${indirect.libraryName}`
    : `the owner of the library with ${indirect.variable.collectionName}`
  return `Left to the library: ask ${who} to change ${name}. ${modes.join('; ').replace(/^./, (first) => first.toUpperCase())}. The value counts as Indirect until the library is changed and the file accepts the update.`
}

/** Why a layer is Indirect when the scan does not follow how it reads the legacy collections. */
function unexplainedReason(names: string[]): string {
  const list =
    names.length === 1
      ? `the legacy collection ${names[0]}`
      : `the legacy collections ${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
  return `The layer reads ${list} through something the plugin does not follow yet, such as a style, a gradient, a variable on a component property, or a typography variable from another library that aliases a legacy one. Figma lists ${names.length === 1 ? 'it' : 'them'} on this layer and on none of the layers in it, so the read is on this layer. The plugin cannot change it: go to the layer and find it in Figma.`
}

type VariableUnitOf = Extract<RawUnit, { unit: 'variable' }>

/**
 * The record of a variable from another library or a local one that
 * aliases legacy variables. The proposal for the layer follows the first
 * legacy variable under the mode in force, through the same rules as a
 * bound legacy variable, with the layer's role, kind and context. Each mode
 * that reaches a legacy variable gets its own proposal, which a re-alias
 * puts in place of that legacy variable. Nothing is applied until a
 * designer chooses (categoryAfter). Inside an instance, a value the
 * instance takes from its main component goes to Inside instances, as a
 * legacy variable there does.
 */
function indirectRecord(
  unit: VariableUnitOf,
  reach: IndirectReach,
  base: Omit<BindingRecord, 'category'>,
): BindingRecord {
  const { variable } = unit
  const context = toRoleContext(unit.context)
  const resolved = reach.modes.map((mode) => ({
    mode,
    resolution: resolveVariable({
      kind: unit.kind,
      variable: toOldVariable(mode.legacy),
      context,
    }),
  }))
  const indirect: IndirectRecord = {
    variable: {
      id: variable.id,
      key: variable.key,
      name: variable.name,
      collectionName: variable.collectionName,
    },
    remote: reach.remote,
    ...(reach.libraryName ? { libraryName: reach.libraryName } : {}),
    modes: resolved.map(({ mode, resolution }) => {
      const target = resolution.candidates[0]
      return {
        modeId: mode.modeId,
        modeName: mode.modeName,
        ...(mode.modeId === reach.modeInForce
          ? { inForce: true as const }
          : {}),
        steps: mode.steps.map((step) =>
          collectionOrigin(step.collectionKey) === 'old'
            ? { ...step, legacy: true as const }
            : step,
        ),
        // A variable can only alias another variable, not a number.
        ...(target && literalValue(target) === undefined ? { target } : {}),
      }
    }),
  }
  const inForce = resolved.find(({ mode }) => mode.modeId === reach.modeInForce)
  const legacy = inForce?.mode.legacy
  const old = {
    kind: unit.kind,
    oldKey: `indirect:${variable.key || variable.id}`,
    old: variable.name,
    oldCollection: variable.collectionName,
    oldVariable: {
      id: variable.id,
      key: variable.key,
      name: variable.name,
      ...(reach.remote ? {} : { local: true as const }),
    },
    reads: indirectReads(reach),
    // What the layer shows now, from the legacy variable in force
    ...(legacy?.value !== undefined ? { oldValue: legacy.value } : {}),
    ...(legacy?.colour !== undefined ? { oldColour: legacy.colour } : {}),
    indirect,
  }
  if (unit.instanceId && !unit.override) {
    return {
      ...base,
      ...old,
      category: 'inInstance',
      reason: `The instance takes ${variable.name} from its main component, so it changes there. ${indirectLead(indirect)}`,
    }
  }
  return {
    ...base,
    ...old,
    category: 'indirect',
    candidates: inForce?.resolution.candidates ?? [],
    reason: indirectReason(
      indirect,
      inForce && {
        target: inForce.resolution.candidates[0],
        legacy: inForce.mode.legacy.name,
        reason: inForce.resolution.reason,
      },
    ),
    rule: 'indirect/alias',
  }
}

const LOCKED_FIELD_NAMES: Record<string, string> = {
  width: 'width',
  height: 'height',
  minWidth: 'minimum width',
  maxWidth: 'maximum width',
  minHeight: 'minimum height',
  maxHeight: 'maximum height',
}

type VariableUnit = Extract<RawUnit, { unit: 'variable' }>

/**
 * Figma lets nobody change the size of a layer inside an instance: a plugin
 * that binds a variable to it or calls resize() is ignored without an error
 * (tested 2026-11-13), and the editor does not offer it either. A legacy
 * size the instance overrides there is a Manual fix: the plugin flags it and
 * says how to fix it in Figma, which is to reset the layer so it takes the
 * size from its main component again. A swapped icon goes back to the
 * component the main component has there, so it is swapped again after the
 * reset, and a swap keeps the size (tested in Figma, 2026-11-13). The target
 * is the EDS Beta variable the main component uses there, or else the rules'
 * proposal. Null for a layer outside these rules, such as the instance
 * itself, which a plugin can bind.
 *
 * The reason gives the steps to make the fix by hand. The effects say what
 * the reset does to the swap: the swap back and again, or the instance-swap
 * property set to its default and back. `classifyUnits` adds the changes on
 * the layer and the layers below it (`withResetEffects`).
 */
export function manualFix(
  unit: VariableUnit,
): { target?: string; reason: string; effects: string[] } | null {
  if (
    !unit.override ||
    unit.property.type !== 'field' ||
    !INSTANCE_LOCKED_FIELDS.has(unit.property.field) ||
    unit.nodeId === unit.instanceId
  ) {
    return null
  }
  const field = LOCKED_FIELD_NAMES[unit.property.field]
  const main = unit.mainVariable
  const mainIsBeta =
    main !== undefined && collectionOrigin(main.collectionKey) === 'new'
  // A reset gives the main component's value; with a legacy variable there
  // the main component has to be migrated first, so the plugin offers no fix.
  // Only an instance can be reset on its own by a plugin.
  const target =
    (main && !mainIsBeta) || unit.nodeType !== 'INSTANCE'
      ? undefined
      : resetTarget(mainIsBeta ? main.name : undefined)
  const swap = unit.swap
  const why = `The instance overrides the ${field} of this layer with the legacy ${unit.variable.name}. Figma lets nobody change the size of a layer inside an instance, in the editor or from a plugin, so the fix is to reset the layer in Figma.`
  const reset =
    'click the row to select the layer, then right-click it in Figma and choose Reset all changes'
  let steps: string
  if (main && !mainIsBeta) {
    // A swap made through a property stays after the reset, so the
    // property is set to its default and back instead of a swap.
    const again = swap?.property
      ? `, and set the ${swap.property.name} property of ${swap.property.on} to ${swap.from} and back to ${swap.to}`
      : swap
        ? `, and swap it to ${swap.to} again`
        : ''
    steps = `The main component uses the legacy ${main.name} here too, so migrate the main component first. Then ${reset}${again}.`
  } else if (swap?.property) {
    steps = `To fix it, ${reset}: it stays ${swap.to}, but without a size variable. Then select ${swap.property.on}, set its ${swap.property.name} property to ${swap.from} and back to ${swap.to}, which brings ${mainIsBeta ? main.name : 'the size'} from the main component.`
  } else if (swap) {
    steps = `To fix it, ${reset}. It turns back into ${swap.from}${mainIsBeta ? ` and takes ${main.name} from the main component` : ''}. Then swap it to ${swap.to} again, which keeps that size.`
  } else {
    steps = `To fix it, ${reset}. It takes ${mainIsBeta ? main.name : 'its size'} from the main component again.`
  }
  const others =
    ' The reset also removes the other changes on the layer and the layers below it, so set them again afterwards, with their EDS Beta values.'
  const offer = target
    ? ' The plugin can make this fix for you once you accept it in Review.'
    : ''
  const size = mainIsBeta ? main.name : 'the size'
  const effects = swap?.property
    ? [
        `the ${swap.property.name} property of ${swap.property.on}, set to ${swap.from} and back to ${swap.to}, which brings ${size} from the main component`,
      ]
    : swap
      ? [
          `the swap to ${swap.to} (the layer turns back into ${swap.from}, as in the main component, and is swapped to ${swap.to} again, which keeps ${size})`,
        ]
      : []
  return {
    ...(target ? { target } : {}),
    reason: `${why} ${steps}${others}${offer}`,
    effects,
  }
}

/** What a Manual fix row shows as its target: the variable the reset gives, or the main component's size. */
export function manualFixTarget(record: BindingRecord): string {
  const target = record.candidates?.[0]
  return target && isResetTarget(target)
    ? (resetVariable(target) ?? "The main component's size")
    : "The main component's size, once it is migrated"
}

/** What to set again after a reset, for a value the reset removes: its EDS Beta value. */
function valueAfterReset(record: BindingRecord): string {
  switch (record.category) {
    case 'migrated':
    case 'other':
      return record.current ?? ''
    case 'sure':
    case 'check':
    case 'indirect': {
      const target = record.candidates?.[0]
      if (!target) return record.old ?? ''
      return literalText(target) ?? target
    }
    default: {
      const standIn =
        record.category === 'none' ? record.candidates?.[0] : undefined
      return standIn
        ? `${record.old ?? ''}, which has no EDS Beta equivalent; its stand-in is ${literalText(standIn) ?? standIn}`
        : `${record.old ?? ''}, which has no EDS Beta equivalent yet`
    }
  }
}

/**
 * The last of a Manual fix's reset effects: the scan only reads variables,
 * so the changes without one are named by kind.
 */
export const CHANGES_WITHOUT_A_VARIABLE =
  'changes without a variable, such as a hidden layer or a colour style'

/**
 * A reset removes every change on the layer and the layers below it, so a
 * Manual fix lists the variables the instance sets there among its reset
 * effects, each with the EDS Beta value to set again after the reset, after
 * the swap and before the changes without a variable. Layers below an
 * instance layer have ids that start with its id and a semicolon.
 */
function withResetEffects(records: BindingRecord[]): BindingRecord[] {
  return records.map((record) => {
    if (record.category !== 'byHand') return record
    const lost = records.filter(
      (other) =>
        other.override &&
        other.category !== 'byHand' &&
        (other.nodeId === record.nodeId ||
          other.nodeId.startsWith(`${record.nodeId};`)),
    )
    const items = lost.map(
      (other) =>
        `${other.nodeName}, ${propertyLabel(other.property).toLowerCase()}: ${valueAfterReset(other)}${other.old ? ` (now ${other.old})` : ''}`,
    )
    const swap = (record.resetEffects ?? []).filter(
      (effect) => effect !== CHANGES_WITHOUT_A_VARIABLE,
    )
    return {
      ...record,
      resetEffects: [
        ...new Set([...swap, ...items, CHANGES_WITHOUT_A_VARIABLE]),
      ],
    }
  })
}

/**
 * What the window and the report say before a Manual fix's reset effects:
 * when the plugin makes the fix, it puts each change back as it is and the
 * same Apply migrates the Ready ones; when it cannot, a designer sets them
 * again after a reset in Figma.
 */
export function resetEffectsLead(byPlugin: boolean): string {
  return byPlugin
    ? 'Resetting the layer also removes these. The plugin puts each one back as it is now, and the same Apply changes the Ready ones to the EDS Beta value shown:'
    : 'Resetting the layer also removes these, so set them again afterwards:'
}

/**
 * What a reset by the plugin can remove and not put back, said after the
 * reset effects before a designer accepts the fix: Figma does not let one
 * plugin read another plugin's data on a layer, or even list the plugins
 * that keep some there (src/plugin/apply/reset.ts).
 */
export const OTHER_PLUGIN_DATA_NOTE =
  "Data that another plugin keeps on these layers can be lost: Figma does not let one plugin read another plugin's data, so this plugin cannot put it back."

/** A Manual fix's reset effects in one sentence, or undefined when it has none. */
export function resetEffectsText(
  effects: string[] | undefined,
  byPlugin: boolean,
): string | undefined {
  if (!effects || effects.length === 0) return undefined
  const text = `${resetEffectsLead(byPlugin)} ${effects.join('; ')}.`
  return byPlugin ? `${text} ${OTHER_PLUGIN_DATA_NOTE}` : text
}

export function groupOf(unit: RawUnit): PropertyGroup {
  if (unit.unit === 'typography') return 'typography'
  if (unit.unit === 'mode') return 'modes'
  if (unit.unit === 'unexplained') return 'other'
  // A number on an effect, such as the blur of a shadow, is grouped with
  // the other effect numbers.
  if (unit.unit === 'value') {
    return unit.property.type === 'effect' ? 'other' : 'size'
  }
  switch (unit.kind) {
    case 'fill':
    case 'stroke':
    case 'effect':
    case 'textFill':
      return 'colour'
    case 'spacing':
      return 'spacing'
    case 'size':
    case 'strokeWeight':
      return 'size'
    case 'radius':
      return 'radius'
    default:
      return 'other'
  }
}

/** Classifies one unit, or returns null when it is not counted (text with no bound typography). */
export function classifyUnit(unit: RawUnit): BindingRecord | null {
  const base = {
    id: `${unit.nodeId}|${propertyKey(unit.property)}`,
    nodeId: unit.nodeId,
    nodeName: unit.nodeName,
    nodeType: unit.nodeType,
    entryId: unit.entryId,
    path: unit.path,
    property: unit.property,
    group: groupOf(unit),
    instanceId: unit.instanceId,
    ...(unit.instances ? { instances: unit.instances } : {}),
    ...(unit.slotName ? { slotName: unit.slotName } : {}),
    density: targetDensity(unit.context.modes),
    scheme: targetScheme(unit.context.modes),
    ...(unit.override ? { override: true as const } : {}),
    ...(unit.modeHolders ? { modeHolders: unit.modeHolders } : {}),
    ...(unit.hidden ? { hidden: true as const } : {}),
  }

  // Test session finding 8: a border width set as a number is migrated.
  if (unit.unit === 'value') {
    return {
      ...base,
      category: 'migrated',
      current:
        unit.value === null
          ? 'No value, removed by the plugin'
          : `${unit.value}, set without a variable by the plugin`,
    }
  }

  if (unit.unit === 'variable') {
    const { variable } = unit
    const origin = collectionOrigin(variable.collectionKey)
    if (origin === 'new') {
      return { ...base, category: 'migrated', current: variable.name }
    }
    if (origin === 'other') {
      return variable.indirect
        ? indirectRecord(unit, variable.indirect, base)
        : { ...base, category: 'other', current: describe(variable) }
    }
    const old = {
      kind: unit.kind,
      oldKey: `${variable.collectionKey}/${variable.name}`,
      old: variable.name,
      oldCollection: variable.collectionName,
      oldVariable: { id: variable.id, key: variable.key, name: variable.name },
      reads: readsOf(variable),
      ...(variable.value !== undefined ? { oldValue: variable.value } : {}),
      ...(variable.colour !== undefined ? { oldColour: variable.colour } : {}),
    }
    // An instance takes the value from its main component, unless it
    // overrides it: then the value is the instance's own and changes here.
    if (unit.instanceId && !unit.override) {
      return { ...base, ...old, category: 'inInstance' }
    }
    const rules = resolveVariable({
      kind: unit.kind,
      variable: {
        ...toOldVariable(variable),
        ...(unit.layerValue !== undefined
          ? { layerValue: unit.layerValue }
          : {}),
      },
      context: toRoleContext(unit.context),
    })
    const fix = manualFix(unit)
    if (fix) {
      return {
        ...base,
        ...old,
        category: 'byHand',
        candidates: fix.target ? [fix.target] : [],
        reason: fix.reason,
        resetEffects: [...fix.effects, CHANGES_WITHOUT_A_VARIABLE],
        rule: 'instance/size-override',
      }
    }
    return {
      ...base,
      ...old,
      category: rules.outcome,
      outcome: rules.outcome,
      candidates: rules.candidates,
      reason: rules.reason,
      rule: rules.rule,
    }
  }

  if (unit.unit === 'typography') {
    const entries = Object.entries(unit.fields) as [
      TypographyField,
      RawVariable,
    ][]
    const oldFields = entries.filter(
      ([, variable]) => collectionOrigin(variable.collectionKey) === 'old',
    )
    if (oldFields.length > 0) {
      const names = oldFields
        .map(([, variable]) => variable.name)
        .sort((a, b) => a.localeCompare(b, 'en'))
      const old = {
        oldKey: `typography:${names.join('|')}`,
        old: names.join(', '),
        oldCollection: [
          ...new Set(oldFields.map(([, variable]) => variable.collectionName)),
        ].join(', '),
        oldFont: unit.font,
        reads: [
          ...new Set(oldFields.flatMap(([, variable]) => readsOf(variable))),
        ],
        oldFields: Object.fromEntries(
          oldFields.map(([field, variable]) => [
            field,
            { key: variable.key, name: variable.name },
          ]),
        ),
      }
      if (unit.instanceId && !unit.override) {
        return { ...base, ...old, category: 'inInstance' }
      }
      const input = {
        fields: Object.fromEntries(
          oldFields.map(([field, variable]) => [
            field,
            toOldVariable(variable),
          ]),
        ),
        font: unit.font,
        fontSize: unit.fontSize,
        context: toRoleContext(unit.context),
      }
      const resolution = resolveTypography(input)
      return {
        ...base,
        ...old,
        oldTypography: legacyTypographyText(input),
        category: resolution.outcome,
        outcome: resolution.outcome,
        candidates: resolution.candidates,
        reason: resolution.reason,
        rule: resolution.rule,
      }
    }
    if (unit.textStyle && isNewTextStyleKey(unit.textStyle.key)) {
      return { ...base, category: 'migrated', current: unit.textStyle.name }
    }
    const newFields = entries.filter(
      ([, variable]) => collectionOrigin(variable.collectionKey) === 'new',
    )
    if (newFields.length > 0) {
      // EDS Beta typography variables without the text style, for example
      // after a style was detached: the matching text style is applied.
      const style = labelInControl(
        styleForVariables(unit.fields),
        toRoleContext(unit.context),
      )
      if (style && (!unit.instanceId || unit.override)) {
        const names = newFields
          .map(([, variable]) => variable.name)
          .sort((a, b) => a.localeCompare(b, 'en'))
        return {
          ...base,
          category: 'sure',
          outcome: 'sure',
          oldKey: `typography:${names.join('|')}`,
          old: names.join(', '),
          oldCollection: 'EDS Beta variables without a text style',
          oldFont: unit.font,
          oldFields: Object.fromEntries(
            newFields.map(([field, variable]) => [
              field,
              { key: variable.key, name: variable.name },
            ]),
          ),
          candidates: [style],
          reason: `Bound to EDS Beta typography variables without a text style; the matching style, ${style}, is applied instead`,
          rule: 'type/variables-to-style',
        }
      }
      return { ...base, category: 'migrated', current: newFields[0][1].name }
    }
    if (entries.length > 0) {
      return {
        ...base,
        category: 'other',
        current: entries.map(([, variable]) => describe(variable)).join(', '),
      }
    }
    return null
  }

  if (unit.unit === 'unexplained') {
    const names = unit.collections.map((collection) => collection.name)
    return {
      ...base,
      // A read inside an instance comes with the main component, as its
      // other values do, unless the instance overrides it, which the scan
      // cannot tell for a read it does not follow.
      category: unit.instanceId ? 'inInstance' : 'indirect',
      old: names.join(', '),
      reads: unit.collections.map((collection) => collection.key),
      unexplained: unit.collections,
      reason: unexplainedReason(names),
      rule: 'indirect/unexplained',
    }
  }

  const origin = collectionOrigin(unit.collectionKey)
  const label = `${unit.collectionName}: ${unit.modeName}`
  if (origin === 'new') return { ...base, category: 'migrated', current: label }
  if (origin === 'other') return { ...base, category: 'other', current: label }
  const old = {
    oldKey: `mode:${unit.collectionKey}:${unit.modeName}`,
    old: unit.modeName,
    oldCollection: unit.collectionName,
    oldMode: {
      collectionId: unit.collectionId,
      collectionKey: unit.collectionKey,
      modeId: unit.modeId,
      modeName: unit.modeName,
    },
  }
  // A mode the instance takes from its main component changes there; a
  // mode the instance sets itself goes through the rules like any override.
  if (unit.instanceId && !unit.override) {
    return { ...base, ...old, category: 'inInstance' }
  }
  const resolution = resolveMode({
    collectionKey: unit.collectionKey,
    modeName: unit.modeName,
  })
  return {
    ...base,
    ...old,
    category: resolution.outcome,
    outcome: resolution.outcome,
    // A mode without a new one to set is cleared; for an unknown legacy
    // mode, which is No equivalent, clearing it is the stand-in.
    candidates: resolution.target
      ? [`${resolution.target.collection}: ${resolution.target.mode}`]
      : [CLEAR_MODE],
    reason: resolution.reason,
    rule: resolution.rule,
  }
}

/**
 * The EDS Beta text style that a set of EDS Beta typography variables
 * describes: `typography/header/xl/font-size` and `font-weight/medium` give
 * `header/xl`, `typography/label/md/font-size` and `font-weight/bold` give
 * `label/md/bold`. Undefined when no style matches.
 */
export function styleForVariables(
  fields: Partial<Record<TypographyField, RawVariable>>,
): string | undefined {
  const size =
    /^typography\/(header|label|body|mono)\/([a-z0-9]+)\/font-size$/.exec(
      fields.fontSize?.name ?? '',
    )
  if (!size) return undefined
  const [, role, step] = size
  const weightName = /^font-weight\/(normal|medium|bold)$/.exec(
    fields.fontWeight?.name ?? '',
  )?.[1]
  const weight = weightName === 'normal' || !weightName ? 'default' : weightName
  const name =
    role === 'header' ? `header/${step}` : `${role}/${step}/${weight}`
  return getNewTextStyle(name) ? name : undefined
}

/**
 * ADR-0027: single-line text inside a control takes label, not body, so a
 * body style found from the variables becomes the label style of the same
 * step there (decided 2026-11-12).
 */
function labelInControl(
  style: string | undefined,
  context: RoleContext,
): string | undefined {
  const body = style && /^body\/([a-z0-9]+)\/(default|bold)$/.exec(style)
  if (!body || !context.singleLine) return style
  if (!nearNamesMatch(context, 'labelControls')) return style
  const label = `label/${body[1]}/${body[2]}`
  return getNewTextStyle(label) ? label : style
}

/** Colour modes only matter to colour variables, and spacing and typography modes to the rest. */
function libraryGroup(collectionKey: string): 'colour' | 'spacing' | undefined {
  const info = oldCollectionInfo(collectionKey)
  if (!info) return undefined
  return info.libraryId.startsWith('colours') ? 'colour' : 'spacing'
}

/** The collection key of a legacy binding, for variables and typography. */
function bindingCollectionKey(record: BindingRecord): string | undefined {
  if (record.property.type === 'typography') return OLD.density
  if (record.oldKey?.startsWith('typography:')) return OLD.density
  if (record.oldKey?.startsWith('mode:')) return undefined
  // An Indirect value says what it reads in `reads`.
  if (record.indirect || record.unexplained) return undefined
  return record.oldKey?.split('/')[0]
}

/**
 * The legacy modes that have to stay, as `nodeId|collectionKey`. A legacy
 * binding that stays resolves through the nearest legacy mode above it of a
 * collection in its own library, so that mode cannot be cleared.
 */
export function blockedModes(
  records: BindingRecord[],
  stays: (record: BindingRecord) => boolean,
): Set<string> {
  return new Set(modeBlockers(records, stays).keys())
}

/**
 * The same as blockedModes, with the bindings that keep each mode: for
 * every `nodeId|collectionKey`, the bindings below it that stay and read
 * it, in the order of the records. What a kept mode waits for is named
 * from them (apply-plan.ts, keptModes).
 */
export function modeBlockers(
  records: BindingRecord[],
  stays: (record: BindingRecord) => boolean,
): Map<string, BindingRecord[]> {
  const held = new Map<string, string[]>()
  for (const record of records) {
    if (record.property.type !== 'mode' || !record.oldMode) continue
    const list = held.get(record.nodeId) ?? []
    list.push(record.oldMode.collectionKey)
    held.set(record.nodeId, list)
  }
  const blocked = new Map<string, BindingRecord[]>()
  for (const record of records) {
    if (record.property.type === 'mode' || !stays(record)) continue
    const key = bindingCollectionKey(record)
    const group = key ? libraryGroup(key) : undefined
    if (!group && !record.reads) continue
    // A binding holds the nearest legacy mode of each collection it reads;
    // without that list, of each collection in its library.
    const reads = record.reads ? new Set(record.reads) : undefined
    const claimed = new Set<string>()
    for (const holder of [...(record.modeHolders ?? [])].reverse()) {
      for (const collection of held.get(holder) ?? []) {
        const relevant = reads
          ? reads.has(collection)
          : libraryGroup(collection) === group
        if (claimed.has(collection) || !relevant) {
          continue
        }
        claimed.add(collection)
        const key = `${holder}|${collection}`
        blocked.set(key, [...(blocked.get(key) ?? []), record])
      }
    }
  }
  return blocked
}

/**
 * Bindings that stay legacy whatever a designer chooses in the window:
 * inside instances, with no equivalent and no stand-in, or to change by
 * hand.
 */
function staysAsItIs(record: BindingRecord): boolean {
  if (record.category === 'none') return (record.candidates?.length ?? 0) === 0
  // A read the scan does not follow: nothing in the window changes it.
  if (record.unexplained) return true
  return ['inInstance', 'byHand'].includes(record.category)
}

/**
 * A legacy mode can only be cleared once nothing below it uses a legacy
 * variable through it, including inside instances: an instance still
 * resolves its legacy variables through the mode. Which values below are
 * changed depends on the designer's choices and on what a run includes, so
 * the rules leave every legacy mode with its own outcome and proposal, and
 * the plugin works out from the choices which modes the next run keeps
 * (apply-plan.ts, keptModes). A mode that is only cleared counts as Ready
 * when every value below that reads it is Ready and changes in the same
 * run, and Apply clears it after those values; otherwise it waits (Waiting)
 * and says what for. A mode that sets a new mode is Ready either way, and
 * keeps the legacy mode beside it while values below read it.
 *
 * Two cases are decided here. A mode whose EDS Beta mode is already set on
 * the layer, as after a run that kept the legacy mode beside it, is only
 * cleared, so a run that keeps it changes nothing and it waits like any
 * mode that is only cleared. A mode an instance sets itself, held only by
 * values the instance takes from its main component, waits for the main
 * component like those values do, so it is counted with them in Inside
 * instances (rule mode/from-main).
 */
export function holdModes(records: BindingRecord[]): BindingRecord[] {
  const forGood = blockedModes(records, staysAsItIs)
  // The values below that stay because the instance has them as its own,
  // not from its main component.
  const ownForGood = blockedModes(
    records,
    (record) => staysAsItIs(record) && record.category !== 'inInstance',
  )
  const newModes = new Set(
    records
      .filter(
        (record) =>
          record.property.type === 'mode' && record.category === 'migrated',
      )
      .map((record) => `${record.nodeId}|${record.current?.split(':')[0]}`),
  )
  return records.map((found) => {
    if (
      found.property.type !== 'mode' ||
      found.category !== 'sure' ||
      !found.oldMode
    ) {
      return found
    }
    const proposal = found.candidates?.[0]
    const collection =
      proposal !== undefined && proposal !== CLEAR_MODE
        ? proposal.split(':')[0]
        : undefined
    const record: BindingRecord =
      collection && newModes.has(`${found.nodeId}|${collection}`)
        ? {
            ...found,
            candidates: [CLEAR_MODE],
            reason: `${found.reason ?? ''}. The layer already has a mode of the EDS Beta ${collection} collection, so only the legacy mode is left to clear`,
          }
        : found
    if (!record.override) return record
    const key = `${record.nodeId}|${record.oldMode?.collectionKey}`
    if (!forGood.has(key) || ownForGood.has(key)) return record
    const target = record.candidates?.[0]
    if (target !== undefined && target !== CLEAR_MODE) return record
    const { outcome, candidates, ...rest } = record
    void outcome
    void candidates
    return {
      ...rest,
      category: 'inInstance',
      reason:
        'The instance sets this legacy mode itself, and layers below it take legacy values from the main component through it. Update the main component first. The plugin clears the mode once nothing below it uses legacy variables.',
      rule: 'mode/from-main',
    }
  })
}

export function classifyUnits(units: RawUnit[]): BindingRecord[] {
  return withResetEffects(
    holdModes(
      units
        .map(classifyUnit)
        .filter((record): record is BindingRecord => record !== null),
    ),
  )
}
