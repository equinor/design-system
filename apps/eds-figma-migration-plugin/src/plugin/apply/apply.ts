/**
 * Applies the Ready changes in a scan: binds the new variables, applies the
 * text styles and sets the new modes, re-aliases the variables in this file
 * a designer chose to re-alias, logs every change on its layer, and clears a
 * legacy mode once nothing below it uses a legacy variable. One run is one
 * step in Figma's undo history.
 */
import { NEW } from '../../mapping/inventory'
import { literalValue } from '../../mapping/literal'
import { isResetTarget, resetVariable } from '../../mapping/reset'
import { MAPPING_VERSION } from '../../mapping/version'
import {
  isModeChange,
  keptModeChanges,
  parseModeTarget,
  planChanges,
} from '../../scan/apply-plan'
import type { PlannedChange } from '../../scan/apply-plan'
import { propertyLabel } from '../../scan/labels'
import { REALIAS } from '../../scan/mapping'
import type { Overrides } from '../../scan/mapping'
import type { BindingRecord } from '../../scan/types'
import type {
  LogEntry,
  LoggedAliases,
  LoggedTypographyValues,
} from '../../shared/changelog'
import { withEffectNumber } from '../../shared/effect-numbers'
import type { ChangeFailure, ApplyResult } from '../../shared/messages'
import { appendLog, logIsInherited } from './log'
import { resetLayer } from './reset'
import { LIBRARY_MISSING, Targets } from './targets'

export class LayerChanged extends Error {
  constructor() {
    super('The layer has changed since the scan. Scan again.')
  }
}

/**
 * Figma ignores a plugin that binds a variable to the width or height of a
 * layer inside an instance, without an error, so every bound field is read
 * back after it is set.
 */
export class NotBound extends Error {
  constructor() {
    super(
      'Figma does not let a plugin bind a variable here, such as the width or height of a layer inside an instance. Change it in Figma.',
    )
  }
}

/** Throws NotBound unless the field is now bound to the variable. */
export function expectBound(
  node: SceneNode,
  field: string,
  variable: Variable,
): void {
  const bound = (node.boundVariables ?? {}) as Record<string, unknown>
  if (aliasId(bound[field]) !== variable.id) throw new NotBound()
}

/** Loads fonts once per run; text cannot change without its fonts. */
export class Fonts {
  private readonly loaded = new Map<string, Promise<void>>()

  load(font: FontName): Promise<void> {
    const key = `${font.family}|${font.style}`
    let found = this.loaded.get(key)
    if (!found) {
      found = figma.loadFontAsync(font).catch(() => {
        throw new Error(
          `The font ${font.family} ${font.style} is not available, so the text cannot change.`,
        )
      })
      this.loaded.set(key, found)
    }
    return found
  }

  async loadText(node: TextNode, range?: [number, number]): Promise<void> {
    const length = node.characters.length
    const fonts =
      length === 0
        ? node.fontName === figma.mixed
          ? []
          : [node.fontName]
        : node.getRangeAllFontNames(range?.[0] ?? 0, range?.[1] ?? length)
    for (const font of fonts) await this.load(font)
  }
}

/**
 * The values a text style sets, as the text or range has them before the
 * style is applied, for the change log: Revert frame puts them back where no
 * legacy variable was bound. A value that differs within the range is left
 * out. An empty text has no range, so its values are read from the layer.
 */
export function readTypographyValues(
  node: TextNode,
  range?: [number, number],
): LoggedTypographyValues {
  const [start, end] = range ?? [0, node.characters.length]
  const whole = end <= start
  const one = <T>(value: T | PluginAPI['mixed']): T | undefined =>
    value === figma.mixed ? undefined : (value as T)
  const read: Record<keyof LoggedTypographyValues, unknown> = {
    fontSize: whole ? node.fontSize : node.getRangeFontSize(start, end),
    lineHeight: whole ? node.lineHeight : node.getRangeLineHeight(start, end),
    letterSpacing: whole
      ? node.letterSpacing
      : node.getRangeLetterSpacing(start, end),
    paragraphSpacing: whole
      ? node.paragraphSpacing
      : node.getRangeParagraphSpacing(start, end),
    paragraphIndent: whole
      ? node.paragraphIndent
      : node.getRangeParagraphIndent(start, end),
    textCase: whole ? node.textCase : node.getRangeTextCase(start, end),
    textDecoration: whole
      ? node.textDecoration
      : node.getRangeTextDecoration(start, end),
  }
  const values: Record<string, unknown> = {}
  for (const [field, value] of Object.entries(read)) {
    const found = one(value)
    // Copied, since Figma's objects are read-only
    if (found !== undefined) {
      values[field] = JSON.parse(JSON.stringify(found)) as unknown
    }
  }
  return values as LoggedTypographyValues
}

type Bindable = SceneNode & {
  boundVariables?: SceneNodeMixin['boundVariables']
  setBoundVariable: (
    field: VariableBindableNodeField,
    variable: Variable | null,
  ) => void
}

function aliasId(value: unknown): string | undefined {
  return typeof value === 'object' &&
    value !== null &&
    (value as { type?: unknown }).type === 'VARIABLE_ALIAS'
    ? (value as VariableAlias).id
    : undefined
}

/** The variable on the field a record is about, before any change. */
function fieldAlias(node: BaseNode, record: BindingRecord): string | undefined {
  if (record.property.type !== 'field') return undefined
  const bound = ((node as Bindable).boundVariables ?? {}) as Record<
    string,
    unknown
  >
  return aliasId(bound[record.property.field])
}

function expectOld(record: BindingRecord, currentId: string | undefined) {
  if (!record.oldVariable || currentId !== record.oldVariable.id) {
    throw new LayerChanged()
  }
}

function oldVariableLog(record: BindingRecord): LogEntry['old'] {
  if (!record.oldVariable) throw new LayerChanged()
  return {
    type: 'variable',
    key: record.oldVariable.key,
    name: record.oldVariable.name,
    // A variable in this file, which Revert finds by id
    ...(record.oldVariable.local ? { id: record.oldVariable.id } : {}),
  }
}

/**
 * Re-aliases a variable in this file (REALIAS): each mode whose chain
 * reaches a legacy variable aliases the EDS Beta proposal for that legacy
 * variable instead (IndirectRecordMode.target). Every mode is checked before
 * anything is written: it still aliases the variable the scan read first,
 * and the EDS Beta variable has the variable's type, which setValueForMode
 * needs. Each mode is read back after it is written; when Figma did not
 * keep one, the modes written so far are put back, so the variable is never
 * left re-aliased in some modes only. Returns what each mode aliased before
 * and after, for the change log.
 */
export async function realiasVariable(
  record: BindingRecord,
  targets: Targets,
): Promise<{ old: LoggedAliases; new: LoggedAliases }> {
  const indirect = record.indirect
  if (!indirect || indirect.remote) {
    throw new Error('Only a variable in this file can be re-aliased.')
  }
  const { name } = indirect.variable
  const variable = await figma.variables
    .getVariableByIdAsync(indirect.variable.id)
    .catch(() => null)
  if (!variable || variable.remote) {
    throw new Error(`${name} is no longer a variable in this file. Scan again.`)
  }
  if (
    indirect.modes.length === 0 ||
    indirect.modes.some((mode) => mode.target === undefined)
  ) {
    throw new Error(
      `The plugin has no EDS Beta variable for every mode of ${name} that aliases a legacy variable, so it cannot re-alias it. Bind the layers to EDS Beta instead.`,
    )
  }
  const planned: {
    modeId: string
    modeName: string
    before: { id: string; key: string; name: string }
    beta: Variable
  }[] = []
  for (const mode of indirect.modes) {
    const first = mode.steps[0]
    const now = aliasId(variable.valuesByMode[mode.modeId])
    if (!first || now !== first.id) {
      throw new Error(
        `${name} has changed in ${mode.modeName} since the scan. Scan again.`,
      )
    }
    const target = mode.target as string
    const beta = await targets.variable(target)
    if (beta.resolvedType !== variable.resolvedType) {
      throw new Error(
        `${target} is not the same type of variable as ${name}, so ${name} cannot alias it. Bind the layers to EDS Beta instead.`,
      )
    }
    const legacy = await figma.variables
      .getVariableByIdAsync(first.id)
      .catch(() => null)
    planned.push({
      modeId: mode.modeId,
      modeName: mode.modeName,
      before: { id: first.id, key: legacy?.key ?? '', name: first.name },
      beta,
    })
  }
  const written: (typeof planned)[number][] = []
  try {
    for (const step of planned) {
      variable.setValueForMode(
        step.modeId,
        figma.variables.createVariableAlias(step.beta),
      )
      written.push(step)
      if (aliasId(variable.valuesByMode[step.modeId]) !== step.beta.id) {
        throw new Error(
          `Figma did not keep ${step.beta.name} in ${step.modeName} of ${name}, so the plugin put back what the variable aliased.`,
        )
      }
    }
  } catch (error) {
    for (const step of written) {
      try {
        variable.setValueForMode(step.modeId, {
          type: 'VARIABLE_ALIAS',
          id: step.before.id,
        })
      } catch {
        // Undo with Ctrl or Cmd+Z puts back the rest.
      }
    }
    throw error
  }
  const logged = { id: variable.id, key: variable.key, name: variable.name }
  return {
    old: {
      type: 'aliases',
      variable: logged,
      modes: planned.map((step) => ({
        modeId: step.modeId,
        modeName: step.modeName,
        alias: step.before,
      })),
    },
    new: {
      type: 'aliases',
      variable: logged,
      modes: planned.map((step) => ({
        modeId: step.modeId,
        modeName: step.modeName,
        alias: { id: step.beta.id, key: step.beta.key, name: step.beta.name },
      })),
    },
  }
}

/** Binds one variable or applies one text style, and returns the log entry. */
async function applyBinding(
  change: PlannedChange,
  node: SceneNode,
  targets: Targets,
  fonts: Fonts,
  at: string,
): Promise<LogEntry> {
  const { record, target, outcome } = change
  const { property } = record
  const entry = {
    property,
    outcome,
    ...(record.rule ? { rule: record.rule } : {}),
    mappingVersion: MAPPING_VERSION,
    at,
  }

  // A Manual fix a designer accepted: the layer has been reset already
  // (resetLayer, once per layer), so this checks the size it now has.
  if (isResetTarget(target)) {
    if (property.type !== 'field') throw new LayerChanged()
    const now = fieldAlias(node, record)
    const name = resetVariable(target)
    if (name) {
      const variable = await targets.variable(name)
      if (now !== variable.id) {
        const size = (node as unknown as Record<string, unknown>)[
          property.field
        ]
        throw new Error(
          `The plugin reset the layer and swapped it back, but Figma did not keep ${name} on it: the size is ${String(size)}px ${now ? 'with another variable' : 'without a variable'}. Undo the run with Ctrl or Cmd+Z, or keep it; the value is a Manual fix again.`,
        )
      }
      return {
        ...entry,
        old: oldVariableLog(record),
        new: { type: 'variable', key: variable.key, name: variable.name },
      }
    }
    if (now !== undefined) {
      throw new Error(
        'The reset did not remove the legacy variable here. Scan again.',
      )
    }
    const value = (node as unknown as Record<string, unknown>)[property.field]
    return {
      ...entry,
      old: oldVariableLog(record),
      new: { type: 'value', value: typeof value === 'number' ? value : null },
    }
  }

  if (property.type === 'typography') {
    if (node.type !== 'TEXT') throw new LayerChanged()
    if (property.range && property.range[1] > node.characters.length) {
      throw new LayerChanged()
    }
    const style = await targets.textStyle(target)
    await fonts.loadText(node, property.range)
    await fonts.load(style.fontName)
    // Read before the style replaces them, for Revert frame.
    const values = readTypographyValues(node, property.range)
    if (property.range) {
      const [start, end] = property.range
      await node.setRangeTextStyleIdAsync(start, end, style.id)
    } else {
      await node.setTextStyleIdAsync(style.id)
    }
    return {
      ...entry,
      old: {
        type: 'typography',
        fields: record.oldFields ?? {},
        font: record.oldFont,
        values,
      },
      new: { type: 'textStyle', key: style.key, name: style.name },
    }
  }

  // A number without a variable, such as a border width: unbind the legacy
  // variable and set the number it resolved to.
  const literal = literalValue(target)
  if (literal !== undefined && property.type === 'effect') {
    // On an effect, such as the blur of a shadow: the variable is removed
    // from the effect's field, and the number set there.
    if (!('effects' in node)) throw new LayerChanged()
    const effects = [...node.effects]
    const effect = effects[property.index]
    if (!effect) throw new LayerChanged()
    const bound = ('boundVariables' in effect ? effect.boundVariables : {}) as
      Record<string, VariableAlias | undefined> | undefined
    expectOld(record, bound?.[property.field]?.id)
    if (literal === null) {
      throw new Error(
        'An effect needs a number here, so the plugin cannot remove it. Choose a number or a variable.',
      )
    }
    const unbound = figma.variables.setBoundVariableForEffect(
      effect,
      property.field as VariableBindableEffectField,
      null,
    )
    effects[property.index] = withEffectNumber(unbound, property.field, literal)
    node.effects = effects
    return {
      ...entry,
      old: oldVariableLog(record),
      new: { type: 'value', value: literal },
    }
  }
  if (literal !== undefined) {
    if (property.type !== 'field') throw new LayerChanged()
    const bindable = node as Bindable & Record<string, unknown>
    const bound = (bindable.boundVariables ?? {}) as Record<string, unknown>
    expectOld(record, aliasId(bound[property.field]))
    // Width and height have no setter. The layer keeps its size when the
    // variable is removed, which is how a size inside an instance changes.
    const keepsSize = property.field === 'width' || property.field === 'height'
    if (
      keepsSize &&
      (literal === null ||
        Math.abs(Number(bindable[property.field]) - literal) > 0.01)
    ) {
      throw new LayerChanged()
    }
    bindable.setBoundVariable(property.field as VariableBindableNodeField, null)
    if (!keepsSize) bindable[property.field] = literal
    return {
      ...entry,
      old: oldVariableLog(record),
      new: { type: 'value', value: literal },
    }
  }

  const variable = await targets.variable(target)
  const newLog = {
    type: 'variable' as const,
    key: variable.key,
    name: variable.name,
  }

  if (property.type === 'field') {
    const bindable = node as Bindable
    const bound = (bindable.boundVariables ?? {}) as Record<string, unknown>
    expectOld(record, aliasId(bound[property.field]))
    bindable.setBoundVariable(
      property.field as VariableBindableNodeField,
      variable,
    )
    expectBound(bindable, property.field, variable)
    return { ...entry, old: oldVariableLog(record), new: newLog }
  }

  if (property.type === 'paint') {
    if (node.type === 'TEXT') await fonts.loadText(node, property.range)
    const rebind = (paints: readonly Paint[]): Paint[] => {
      const paint = paints[property.index]
      if (paint?.type !== 'SOLID') throw new LayerChanged()
      expectOld(record, paint.boundVariables?.color?.id)
      const copy = [...paints]
      copy[property.index] = figma.variables.setBoundVariableForPaint(
        paint,
        'color',
        variable,
      )
      return copy
    }
    if (property.range) {
      if (node.type !== 'TEXT') throw new LayerChanged()
      const [start, end] = property.range
      if (end > node.characters.length) throw new LayerChanged()
      const paints = node.getRangeFills(start, end)
      if (paints === figma.mixed) throw new LayerChanged()
      node.setRangeFills(start, end, rebind(paints))
    } else {
      const holder = node as SceneNode & Record<'fills' | 'strokes', unknown>
      const paints = holder[property.field]
      if (!Array.isArray(paints)) throw new LayerChanged()
      holder[property.field] = rebind(paints as Paint[])
    }
    return { ...entry, old: oldVariableLog(record), new: newLog }
  }

  if (property.type === 'effect') {
    if (!('effects' in node)) throw new LayerChanged()
    const effects = [...node.effects]
    const effect = effects[property.index]
    if (!effect) throw new LayerChanged()
    const bound = ('boundVariables' in effect ? effect.boundVariables : {}) as
      Record<string, VariableAlias | undefined> | undefined
    expectOld(record, bound?.[property.field]?.id)
    effects[property.index] = figma.variables.setBoundVariableForEffect(
      effect,
      property.field as VariableBindableEffectField,
      variable,
    )
    node.effects = effects
    return { ...entry, old: oldVariableLog(record), new: newLog }
  }

  throw new Error('Modes are applied after the bindings')
}

type ModeHolder = SceneNode & ExplicitVariableModesMixin

/** Sets the new mode, clears the legacy one unless it has to stay, and returns the log entry, or null when nothing changed. */
async function applyMode(
  change: PlannedChange,
  node: ModeHolder,
  targets: Targets,
  keep: boolean,
  at: string,
): Promise<LogEntry | null> {
  const { record, target, outcome } = change
  const old = record.oldMode
  if (!old || node.explicitVariableModes[old.collectionId] !== old.modeId) {
    throw new LayerChanged()
  }
  const parsed = parseModeTarget(target)
  let newLog: LogEntry['new'] = { type: 'none' }
  if (parsed) {
    const key = parsed.collection === 'density' ? NEW.density : NEW.colorScheme
    const collection = await targets.collection(key)
    const modeId = await targets.modeId(key, parsed.mode)
    const previousModeId = node.explicitVariableModes[collection.id] ?? null
    node.setExplicitVariableModeForCollection(collection, modeId)
    newLog = {
      type: 'newMode',
      collectionKey: key,
      modeName: parsed.mode,
      previousModeId,
    }
  }
  if (!keep) {
    const legacy = await targets.collection(old.collectionKey, old.collectionId)
    node.clearExplicitVariableModeForCollection(legacy)
  }
  if (!parsed && keep) return null
  return {
    property: record.property,
    old: { type: 'mode', ...old, cleared: !keep },
    new: newLog,
    outcome,
    ...(record.rule ? { rule: record.rule } : {}),
    mappingVersion: MAPPING_VERSION,
    at,
  }
}

function failure(record: BindingRecord, error: unknown): ChangeFailure {
  return {
    nodeId: record.nodeId,
    nodeName: record.nodeName,
    property: propertyLabel(record.property),
    message: error instanceof Error ? error.message : String(error),
  }
}

export async function applyChanges(
  records: BindingRecord[],
  overrides: Overrides,
  entryIds: Set<string>,
  onProgress: (done: number, total: number) => void,
  recordIds?: Set<string>,
): Promise<ApplyResult> {
  const plan = planChanges(records, overrides, entryIds, recordIds)
  const targets = new Targets()
  const fonts = new Fonts()
  const nodes = new Map<string, Promise<BaseNode | null>>()
  const node = (id: string) => {
    let found = nodes.get(id)
    if (!found) {
      found = figma.getNodeByIdAsync(id)
      nodes.set(id, found)
    }
    return found
  }
  const at = new Date().toISOString()
  const changed = new Set<string>()
  const layers = new Set<string>()
  const failed: ChangeFailure[] = []
  let modesKept = 0
  let resets = 0
  const failedFixes: string[] = []
  let values = 0
  let numbers = 0
  let modeChanges = 0
  let done = 0
  const realiased: string[] = []

  const step = async () => {
    done += 1
    if (done % 20 === 0) {
      onProgress(done, plan.length)
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
  }

  const bindings = plan.filter(
    (change) => !isModeChange(change) && change.target !== REALIAS,
  )
  const modes = plan.filter(isModeChange)

  // Re-aliases first, once per variable for all the values that chose it.
  // The variable changes, not the layers, so the change is logged once, on
  // a layer that uses it, outside an instance where there is one, so the
  // note is not an override. Revert frame on that layer's frame puts the
  // aliases back.
  const realiases = new Map<string, PlannedChange[]>()
  for (const change of plan) {
    if (change.target !== REALIAS) continue
    const id = change.record.indirect?.variable.id ?? change.record.id
    realiases.set(id, [...(realiases.get(id) ?? []), change])
  }
  for (const changes of realiases.values()) {
    const holder =
      changes.find((change) => !change.record.instanceId) ?? changes[0]
    try {
      const found = await node(holder.record.nodeId)
      if (
        !found ||
        found.removed ||
        found.type === 'PAGE' ||
        found.type === 'DOCUMENT'
      ) {
        throw new Error('The layer is no longer in the file. Scan again.')
      }
      const inherited = logIsInherited(found)
      const aliases = await realiasVariable(holder.record, targets)
      appendLog(
        found,
        {
          property: holder.record.property,
          old: aliases.old,
          new: aliases.new,
          outcome: holder.outcome,
          ...(holder.record.rule ? { rule: holder.record.rule } : {}),
          mappingVersion: MAPPING_VERSION,
          at,
        },
        inherited,
      )
      layers.add(found.id)
      realiased.push(aliases.old.variable.name)
      for (const change of changes) changed.add(change.record.id)
    } catch (error) {
      if (error instanceof Error && error.message === LIBRARY_MISSING) {
        figma.commitUndo()
        throw error
      }
      for (const change of changes) failed.push(failure(change.record, error))
    }
    for (let index = 0; index < changes.length; index++) await step()
  }

  // Layers reset in this run, and the ones whose reset failed: a layer is
  // reset once, for its width and height together.
  const reset = new Map<string, Error | null>()
  for (const change of bindings) {
    try {
      const found = await node(change.record.nodeId)
      if (
        !found ||
        found.removed ||
        found.type === 'PAGE' ||
        found.type === 'DOCUMENT'
      ) {
        throw new Error('The layer is no longer in the file. Scan again.')
      }
      if (isResetTarget(change.target)) {
        if (!reset.has(found.id)) {
          try {
            expectOld(change.record, fieldAlias(found, change.record))
            await resetLayer(found as SceneNode)
            reset.set(found.id, null)
            resets += 1
            // The layer has changed, whatever the check below says.
            layers.add(found.id)
          } catch (error) {
            reset.set(
              found.id,
              error instanceof Error ? error : new Error(String(error)),
            )
          }
        }
        const failedReset = reset.get(found.id)
        if (failedReset) throw failedReset
      }
      // Read before the change: the first log entry on a layer inside an
      // instance gives the instance its own plugin data there.
      const inherited = logIsInherited(found)
      const entry = await applyBinding(
        change,
        found as SceneNode,
        targets,
        fonts,
        at,
      )
      appendLog(found, entry, inherited)
      changed.add(change.record.id)
      layers.add(found.id)
      if (entry.new.type === 'value') numbers += 1
      else values += 1
    } catch (error) {
      if (error instanceof Error && error.message === LIBRARY_MISSING) {
        figma.commitUndo()
        throw error
      }
      failed.push(failure(change.record, error))
      if (isResetTarget(change.target)) failedFixes.push(change.record.id)
    }
    await step()
  }

  // A legacy mode stays while values below read it, unless a designer has
  // chosen to remove it anyway (REMOVE_ANYWAY). The window and the preview
  // work the kept modes out the same way (scan/apply-plan.ts, keptModes),
  // from the plan instead of what changed, so they differ only where a
  // binding failed.
  const keep = keptModeChanges(records, modes, changed)
  for (const change of modes) {
    const mustKeep = keep.has(change.record.id)
    try {
      const found = await node(change.record.nodeId)
      if (!found || found.removed || !('explicitVariableModes' in found)) {
        throw new Error('The layer is no longer in the file. Scan again.')
      }
      const entry = await applyMode(
        change,
        found as ModeHolder,
        targets,
        mustKeep,
        at,
      )
      if (entry) {
        appendLog(found, entry, logIsInherited(found))
        changed.add(change.record.id)
        layers.add(found.id)
        modeChanges += 1
      }
      if (mustKeep) modesKept += 1
    } catch (error) {
      if (error instanceof Error && error.message === LIBRARY_MISSING) {
        figma.commitUndo()
        throw error
      }
      failed.push(failure(change.record, error))
    }
    await step()
  }

  onProgress(plan.length, plan.length)
  figma.commitUndo()
  return {
    planned: plan.length,
    applied: changed.size,
    values,
    numbers,
    modes: modeChanges,
    layers: layers.size,
    modesKept,
    resets,
    failedFixes,
    ...(realiased.length > 0 ? { realiased } : {}),
    failed,
  }
}
