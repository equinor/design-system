/**
 * Looks up the TypeScript path of an EDS token from a Figma variable.
 *
 * Each semantic token in Tokens Studio carries its TypeScript path in the
 * iOS code syntax (`theme.spacing.twoXs`), which Figma has no React Native
 * slot for, so that value is used first. It comes from the tokens
 * themselves, so a token added after the plugin was built still gets its
 * path.
 *
 * The fallback is a table built from the published TypeScript tokens when
 * the plugin is built. They are one object per colour scheme and density
 * (`@equinor/eds-tokens/next/ts/light-comfortable` and five more), and all
 * six have the same keys. A key is the token's path with kebab case turned
 * into camelCase and a digit-leading tier spelled out, so `spacing/2xs` is
 * `theme.spacing.twoXs` (`build-ts-modules.mjs` in eds-tokens). The table
 * records each leaf under its CSS custom property name, `spacing-2xs`,
 * because that name is what a Figma variable carries in its WEB code
 * syntax. A variable found in neither place is not part of the published
 * tokens, for example a variable from a legacy library, and the caller
 * writes its value instead.
 */

const DIGIT_WORDS = [
  'zero',
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
]

const SPELLED_DIGIT = new RegExp(`^(${DIGIT_WORDS.join('|')})([A-Z].*)$`)
const IDENTIFIER = /^[A-Za-z_$][\w$]*$/

/** The CSS spelling of a TypeScript key: `twoXs` is `2xs`, `onEmphasis` is `on-emphasis`. */
export function cssSegment(key: string): string {
  const spelled = SPELLED_DIGIT.exec(key)
  const normal = spelled
    ? `${DIGIT_WORDS.indexOf(spelled[1])}${spelled[2][0].toLowerCase()}${spelled[2].slice(1)}`
    : key
  return normal.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)
}

/** `theme.spacing.xs`, or `theme.dataVisualization.cat[1][3]` for numeric keys. */
function accessor(root: string, keys: string[]): string {
  return keys.reduce(
    (path, key) =>
      IDENTIFIER.test(key)
        ? `${path}.${key}`
        : /^\d+$/.test(key)
          ? `${path}[${key}]`
          : `${path}['${key}']`,
    root,
  )
}

function isBranch(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/**
 * Every leaf of a token tree, keyed by its CSS name without the `--eds-`
 * prefix: `spacing-2xs` → `theme.spacing.twoXs`. Throws when two leaves
 * would share a CSS name, because the lookup would then be ambiguous.
 */
export function buildTokenPaths(
  tree: Record<string, unknown>,
  root = 'theme',
): Map<string, string> {
  const paths = new Map<string, string>()
  const walk = (node: Record<string, unknown>, keys: string[]) => {
    for (const [key, value] of Object.entries(node)) {
      const path = [...keys, key]
      if (isBranch(value)) {
        walk(value, path)
        continue
      }
      const name = path.map(cssSegment).join('-')
      const existing = paths.get(name)
      if (existing)
        throw new Error(
          `${existing} and ${accessor(root, path)} both have the CSS name --eds-${name}`,
        )
      paths.set(name, accessor(root, path))
    }
  }
  walk(tree, [])
  return paths
}

/** What the plugin knows about a variable bound to a layer. */
export type VariableRef = {
  /** The Figma variable name, for example `spacing/xs`. */
  name: string
  /** The WEB code syntax, for example `var(--eds-spacing-xs)`, if set. */
  web?: string
  /** The iOS code syntax, which holds the TypeScript path, e.g. `theme.spacing.xs`. */
  ios?: string
}

const CSS_VAR = /^var\(\s*--eds-([a-z0-9-]+)\s*\)$|^--eds-([a-z0-9-]+)$/
const THEME_PATH = /^theme(?:\.[A-Za-z_$][\w$]*|\[\d+\])+$/

/**
 * The TypeScript path for a variable, or `undefined` when it is not one of
 * the published tokens. The iOS code syntax is used when it holds a `theme`
 * path. Otherwise the table is looked up by the WEB code syntax, the name
 * web code uses, and then by the variable name with its slashes turned into
 * dashes, for a variable without code syntax.
 */
export function tokenPath(
  paths: Map<string, string>,
  variable: VariableRef,
): string | undefined {
  const ios = variable.ios?.trim()
  if (ios && THEME_PATH.test(ios)) return ios
  const fromWeb = variable.web ? CSS_VAR.exec(variable.web.trim()) : null
  const webName = fromWeb ? (fromWeb[1] ?? fromWeb[2]) : undefined
  if (webName && paths.has(webName)) return paths.get(webName)
  return paths.get(variable.name.toLowerCase().split('/').join('-'))
}
