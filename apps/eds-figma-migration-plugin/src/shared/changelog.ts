/**
 * The change log the plugin keeps on every layer it changes, in the layer's
 * shared plugin data. Revert frame reads it to put the legacy bindings back.
 *
 * Shared plugin data, under a namespace, works for a published plugin and
 * for a development copy alike; private plugin data needs the plugin's
 * published id. Other plugins can read it, which also lets a team audit a
 * migration with its own tools.
 */
import type { TextCase, TypographyField } from '../mapping/types'
import type { ChangeOutcome } from '../scan/apply-plan'
import type { PropertyRef } from '../scan/types'

/** The shared plugin data namespace for everything the plugin stores. */
export const NAMESPACE = 'eds_migration'

/** The key of the change log on each changed layer. */
export const LOG_KEY = 'log'

export type LoggedVariable = {
  type: 'variable'
  key: string
  name: string
  /**
   * For a variable in this file, which an Indirect value was bound to: its
   * id, since a local variable that is not published cannot be imported by
   * its key. Missing for a library variable.
   */
  id?: string
}

/**
 * What each mode of a variable in this file aliased, before (`old`) or after
 * (`new`) a re-alias (REALIAS): the plugin changed the variable, not the
 * layer, and logs it once, on one layer that uses it, which Revert frame
 * reads. Each alias has the variable's id and key: the legacy variable it
 * aliased may be gone from the file once nothing aliases it, and is then
 * imported again by its key.
 */
export type LoggedAliases = {
  type: 'aliases'
  variable: { id: string; key: string; name: string }
  modes: {
    modeId: string
    modeName: string
    alias: { id: string; key: string; name: string }
  }[]
}

export type LoggedTypography = {
  type: 'typography'
  fields: Partial<Record<TypographyField, { key: string; name: string }>>
  /** The font before the change, which Revert frame sets again before it binds the legacy variables */
  font?: { family: string; style: string }
  /**
   * What the text had for the properties a text style sets, read before the
   * style was applied, so Revert frame puts back the values that had no
   * legacy variable too. A property whose value differed within the range is
   * left out. Missing in entries written before 2026-11-25, whose revert
   * leaves the style's values on those properties.
   */
  values?: LoggedTypographyValues
}

/** A text's own typography values, in Figma's units. */
export type LoggedTypographyValues = {
  fontSize?: number
  lineHeight?: { unit: 'AUTO' } | { unit: 'PIXELS' | 'PERCENT'; value: number }
  letterSpacing?: { unit: 'PIXELS' | 'PERCENT'; value: number }
  paragraphSpacing?: number
  paragraphIndent?: number
  textCase?: TextCase
  textDecoration?: 'NONE' | 'UNDERLINE' | 'STRIKETHROUGH'
}

export type LoggedTextStyle = { type: 'textStyle'; key: string; name: string }

/** A legacy component instance that was replaced, such as Typography */
export type LoggedComponent = {
  type: 'component'
  /** The key of the variant the instance used, to import it again */
  key: string
  name: string
  properties: Record<string, string | boolean>
  /** Explicit modes on the instance, by collection id, which size its text */
  modes?: Record<string, string>
  /** How the instance was sized */
  sizing?: {
    horizontal: 'FIXED' | 'HUG' | 'FILL'
    vertical: 'FIXED' | 'HUG' | 'FILL'
    width: number
    height: number
  }
  /** The fills of the text in the instance, with their variable bindings, as Figma paints */
  textFills?: unknown[]
  /** The instance sat in a main component and was exposed to its instances */
  exposed?: boolean
  /**
   * For an instance in a main component: what each instance of that main
   * component showed in it, kept on the new text layer and put back by
   * Revert frame. Instance ids, the outermost instance first.
   */
  instances?: InstanceText[]
}

/** The text one instance of a main component showed in a converted layer. */
export type InstanceText = {
  id: string
  characters: string
  /** Only when the instance hid or showed the layer differently from the main component */
  visible?: boolean
  /** Only when the instance had its own text colour, as Figma paints */
  fills?: unknown[]
}

export type LoggedOldMode = {
  type: 'mode'
  collectionId: string
  collectionKey: string
  modeId: string
  modeName: string
  /** False when the legacy mode had to stay */
  cleared: boolean
}

export type LoggedNewMode = {
  type: 'newMode'
  collectionKey: string
  modeName: string
  /** The mode of the new collection before the run, to restore on revert */
  previousModeId: string | null
}

/**
 * A value set without a variable, such as a border width on a layer or the
 * blur of a shadow on an effect; null when the property was cleared
 */
export type LoggedValue = { type: 'value'; value: number | null }

export type LogEntry = {
  /** The property on the layer; for a re-alias, the binding of the layer to the variable */
  property: PropertyRef
  old:
    | LoggedVariable
    | LoggedTypography
    | LoggedOldMode
    | LoggedComponent
    | LoggedAliases
  /** What was bound or set instead; none when a legacy mode was only cleared */
  new:
    | LoggedVariable
    | LoggedTextStyle
    | LoggedNewMode
    | LoggedValue
    | LoggedAliases
    | { type: 'none' }
  outcome: ChangeOutcome
  /**
   * The rule that proposed the target, such as number/same-px for a stand-in
   * where the EDS Beta has no token. Missing in entries written before
   * 2026-11-16.
   */
  rule?: string
  mappingVersion: string
  /** ISO time */
  at: string
}
