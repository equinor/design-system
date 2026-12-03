/**
 * Turns what the plugin read from a Figma layer into the code shown in Dev
 * Mode: one React Native style object, with the TypeScript path of the EDS
 * token wherever the layer uses one. This module knows nothing about Figma,
 * so the tests can run it on plain objects.
 */
import { tokenPath, type VariableRef } from './token-paths'

/** One React Native style property read from the layer. */
export type StyleEntry = {
  /** The React Native style property, for example `backgroundColor`. */
  property: string
  /** The value the layer has in Figma. Written when no token applies. */
  value: number | string
  /** The variable bound to the value in Figma, if any. */
  variable?: VariableRef
  /**
   * A design value that should come from a token, such as a colour, a
   * spacing or a font size. Without a variable it gets a `no variable`
   * comment, so a value missing its token is visible in Dev Mode. Layout
   * keywords such as `flexDirection` are not token values.
   */
  tokenValue?: boolean
  /** A comment written after the value. */
  note?: string
}

/** Everything the plugin read from one layer. */
export type LayerStyle = {
  /** The layer or component name, used for the style key. */
  name: string
  entries: StyleEntry[]
  /** Comments written inside the object, for parts that are not converted. */
  notes: string[]
  /** The name of the text style on a text layer, if one is applied. */
  textStyle?: string
}

export type FormatOptions = {
  /** Token paths by CSS name, from `buildTokenPaths`. */
  paths: Map<string, string>
  /** The scheme and density file the import line names, e.g. `light-comfortable`. */
  themeFile: string
}

const INDENT = '    '

/**
 * A style key from a layer name: `Button [EDS Beta]` is `button`,
 * `↳ Leading Icon Item` is `leadingIconItem`.
 */
export function styleKey(name: string): string {
  const words = name
    .replace(/\[[^\]]*\]|\([^)]*\)/g, ' ')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
  if (words.length === 0) return 'layer'
  const key = words
    .map((word, index) =>
      index === 0
        ? word[0].toLowerCase() + word.slice(1)
        : word[0].toUpperCase() + word.slice(1),
    )
    .join('')
  return /^\d/.test(key) ? `layer${key}` : key
}

/** Figma gives sizes as floats such as 13.800000190734863. */
function literal(value: number | string): string {
  if (typeof value === 'number') return String(Number(value.toFixed(2)))
  return `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`
}

function line(entry: StyleEntry, paths: Map<string, string>): string {
  const notes: string[] = []
  let code: string
  if (entry.variable) {
    const path = tokenPath(paths, entry.variable)
    if (path) code = path
    else {
      code = literal(entry.value)
      notes.push(`${entry.variable.name} is not in the EDS tokens`)
    }
  } else {
    code = literal(entry.value)
    if (entry.tokenValue) notes.push('no variable')
  }
  if (entry.note) notes.push(entry.note)
  const comment = notes.length > 0 ? ` // ${notes.join(', ')}` : ''
  return `${INDENT}${entry.property}: ${code},${comment}`
}

/** The code for one layer, as shown in the Dev Mode panel. */
export function formatStyle(layer: LayerStyle, options: FormatOptions): string {
  const body = [
    ...(layer.textStyle ? [`${INDENT}// Text style: ${layer.textStyle}`] : []),
    ...layer.entries.map((entry) => line(entry, options.paths)),
    ...layer.notes.map((note) => `${INDENT}// ${note}`),
  ]
  if (body.length === 0) body.push(`${INDENT}// No style properties to convert`)
  return [
    `import { theme } from '@equinor/eds-tokens/next/ts/${options.themeFile}'`,
    '',
    'const styles = StyleSheet.create({',
    `  ${styleKey(layer.name)}: {`,
    ...body,
    '  },',
    '})',
    '',
  ].join('\n')
}

/** One side of a box: the value and the variable bound to it. */
export type Side = { value: number; variable?: VariableRef }

function sameSide(a: Side, b: Side): boolean {
  return a.value === b.value && a.variable?.name === b.variable?.name
}

type Sides = { top: Side; right: Side; bottom: Side; left: Side }

/** A side of 0 without a variable is left out, as it is React Native's default. */
function sideEntry(property: string, side: Side): StyleEntry[] {
  return side.value === 0 && !side.variable
    ? []
    : [
        {
          property,
          value: side.value,
          variable: side.variable,
          tokenValue: true,
        },
      ]
}

function allSame({ top, right, bottom, left }: Sides): boolean {
  return sameSide(top, right) && sameSide(top, bottom) && sameSide(top, left)
}

/**
 * Padding the way React Native spells it: one `padding` when all four sides
 * match, `paddingHorizontal` or `paddingVertical` for a matching pair, and
 * single sides otherwise.
 */
export function paddingEntries(sides: Sides): StyleEntry[] {
  const { top, right, bottom, left } = sides
  if (allSame(sides)) return sideEntry('padding', top)
  return [
    ...(sameSide(left, right)
      ? sideEntry('paddingHorizontal', left)
      : [
          ...sideEntry('paddingLeft', left),
          ...sideEntry('paddingRight', right),
        ]),
    ...(sameSide(top, bottom)
      ? sideEntry('paddingVertical', top)
      : [
          ...sideEntry('paddingTop', top),
          ...sideEntry('paddingBottom', bottom),
        ]),
  ]
}

/**
 * Border widths: one `borderWidth` when all four sides match, otherwise one
 * property per side, since React Native has no horizontal or vertical form.
 */
export function borderWidthEntries(sides: Sides): StyleEntry[] {
  const { top, right, bottom, left } = sides
  if (allSame(sides)) return sideEntry('borderWidth', top)
  return [
    ...sideEntry('borderTopWidth', top),
    ...sideEntry('borderRightWidth', right),
    ...sideEntry('borderBottomWidth', bottom),
    ...sideEntry('borderLeftWidth', left),
  ]
}

type Corners = {
  topLeft: Side
  topRight: Side
  bottomRight: Side
  bottomLeft: Side
}

/** Corner radius: one `borderRadius` when all four corners match, otherwise one per corner. */
export function radiusEntries(corners: Corners): StyleEntry[] {
  const { topLeft, topRight, bottomRight, bottomLeft } = corners
  if (
    sameSide(topLeft, topRight) &&
    sameSide(topLeft, bottomRight) &&
    sameSide(topLeft, bottomLeft)
  )
    return sideEntry('borderRadius', topLeft)
  return [
    ...sideEntry('borderTopLeftRadius', topLeft),
    ...sideEntry('borderTopRightRadius', topRight),
    ...sideEntry('borderBottomRightRadius', bottomRight),
    ...sideEntry('borderBottomLeftRadius', bottomLeft),
  ]
}

/** A Figma colour (channels from 0 to 1) as `#rrggbb`, or `#rrggbbaa` when not opaque. */
export function hexColour(
  rgb: { r: number; g: number; b: number },
  opacity = 1,
): string {
  const channel = (value: number) =>
    Math.round(Math.min(1, Math.max(0, value)) * 255)
      .toString(16)
      .padStart(2, '0')
  const alpha = opacity < 1 ? channel(opacity) : ''
  return `#${channel(rgb.r)}${channel(rgb.g)}${channel(rgb.b)}${alpha}`
}
