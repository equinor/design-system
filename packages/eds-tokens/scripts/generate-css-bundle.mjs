/**
 * Bundle the Tokens Studio CSS export into one committed file.
 *
 * Concatenates every generated CSS file under `src/tokens/css/` into
 * `src/tokens/css/variables.css` (ADR-0010) and wraps the result in
 * `@layer eds-tokens` (ADR-0028 point 6, #5423). The wrap is one of the
 * four things the bundle adds, the others being the font fallback, the
 * rem conversion and the colour-scheme rules below: inside the layer the
 * generated files resolve exactly as they do unlayered — every mode file
 * is `:root`- or attribute-scoped, `var()` references are late-bound, and `@layer`
 * changes neither. Files are concatenated in sorted path order to keep
 * the committed artifact deterministic.
 *
 * The layer is what makes a consumer override win without a specificity
 * fight: unlayered author CSS beats any layer, so a product retunes a
 * token with a plain `:root { --eds-*: … }`. The order statement is
 * emitted ahead of the layer block and names every EDS layer, not only
 * this one, because the first order declaration the browser sees fixes
 * the order and repeated ones are harmless — so this bundle and
 * `eds-core-react/src/components/next/index.css` can both open with the
 * same statement and neither has to load first. The two must stay
 * identical: a layer name missing from the winning statement is
 * appended last when it first appears, so dropping `eds-tokens-legacy`
 * here would hand legacy the top layer in any app that loads this
 * bundle first.
 *
 * The same rule cuts the other way against the *legacy* 2.x bundle,
 * which is unlayered and therefore beats this one on every shared
 * `--eds-*` name (the ten in KNOWN_LEGACY_OVERLAP in
 * assert-no-duplicate-names.mjs). An app that loads both bundles and
 * wants the new values has to put the legacy one in a lower layer
 * itself: `@import '@equinor/eds-tokens/css/variables'
 * layer(eds-tokens-legacy)`, with `eds-tokens-legacy` ahead of
 * `eds-tokens` in the order statement. Every stylesheet in this
 * repository that puts legacy on a Tokens Studio page does that, and
 * `src/__tests__/legacy-token-layer.test.ts` fails if one stops.
 * Emitting the published legacy bundle inside a
 * layer was rejected — it would change the cascade under every 2.x
 * consumer mid-major, to fix a problem only mixed apps have.
 *
 * The body is not re-indented inside the layer block. Indenting would
 * rewrite every line on the first run and leave each later release PR
 * diffing against a shifted file, for no effect on the CSS.
 *
 * The second addition: every `--eds-family-*` declaration gets a
 * generic family appended (#5701). The export names a single typeface,
 * `Inter` for UI and `Equinor` for headers, so an app that does not
 * load the font falls back to the browser default, which is a serif in
 * Chrome, Firefox, Safari and Edge. Every label and body style, which
 * is most of an interface, then renders in Times. Design agreed on
 * `sans-serif` for those two; `CommitMono` for mono gets `monospace`, so
 * figures in a numeric column keep lining up (#5800). The generic
 * family is set per name in FONT_FALLBACKS below.
 *
 * It happens here, in memory, and not in the committed export files,
 * because the token value has to stay a single family name: the
 * TypeScript modules carry the same value, and their `fontFamily` feeds
 * React Native, which takes one family name (mobile moves onto that
 * export in #5495).
 * Setting it in the Tokens Studio export configuration fails for the
 * same reason, and the Figma variable behind the token has to stay one
 * font name as well. The cost of keeping it here is that the granular
 * files published under `./next/css/*` keep the bare family; the
 * bundle is the documented entry point (ADR-0010).
 *
 * The third addition: the spacing primitives and the type-scale font
 * sizes are converted from px to rem, with a base of 16px (#5685,
 * ADR-0031). A length in rem grows with the default font size a user
 * sets in the browser, and one in px does not. Line heights and corner
 * radii alias the spacing primitives, so they become rem as well. The
 * shadow lengths and the 9999px pill radius stay px. Which names are
 * converted and which stay px is set in px-to-rem.mjs, and a px value
 * on neither list fails the run, so a token added or renamed in Tokens
 * Studio cannot ship in px unnoticed. A value that would need rounding
 * fails it too.
 *
 * It happens here for the reasons the font fallback does: Tokens Studio,
 * Figma and the DTCG export keep px, so designers keep working in the
 * unit they see, and the TypeScript modules keep the unitless px
 * numbers React Native needs. The granular files under `./next/css/*`
 * keep px, the same gap as for the fallback.
 *
 * The fourth addition is a set of colour-scheme rules after the scheme
 * files. They set the CSS `color-scheme` property on the same selectors as
 * the light and dark values, so scrollbars, native form controls, autofill
 * and the system colours follow the scheme the tokens are in. And they add
 * `data-color-scheme="auto"`, which follows the operating system: a copy of
 * the light declarations on `[data-color-scheme="auto"]`, then a copy of
 * the dark ones on the same selector inside
 * `@media (prefers-color-scheme: dark)`. The light copy has no condition,
 * so an `auto` subtree inside a dark page turns light when the system is
 * light. Every one of these selectors has the specificity of `:root`, so
 * source order decides, and the rules come after `dark.css` for that
 * reason. Nothing follows the system unless the app sets `auto`, so a page
 * with no attribute stays light.
 *
 * They are built here because the export cannot write them: every token
 * becomes a custom property, and the export's `condition` strategy, the
 * one that writes a media query, replaces the attribute selector of a mode
 * instead of adding to it. Like the font fallback, they exist only in the
 * bundle, and the granular files published under `./next/css/*` do not
 * have them.
 *
 * One caveat to "concatenation is conflict-free": the semantic layer is
 * widened to `:root, [data-color-scheme], [data-density]` before
 * bundling (see widen-semantic-scope.mjs, chained in the
 * `generate:css-bundle` script), so on `[data-color-scheme]` elements
 * it overlaps the color-scheme layer at equal specificity — and there,
 * source order is the only cascade lever. The color-scheme files are
 * therefore concatenated last (see the sort below). No name is declared
 * in both layers today and assert-no-duplicate-names.mjs fails the
 * release if one appears (#5407), so the ordering guards a class of bug
 * rather than a list of names.
 *
 * The sort reaches `[data-color-scheme]` elements only, and since
 * #5247 widened the semantic layer to `[data-density]` as well, that is
 * no longer everywhere the two can meet: an element carrying only
 * `data-density` matches the semantic block and not the color-scheme
 * one, so concatenating the scheme files last protects nothing there
 * and the assertion is the sole guard against an overlapping name.
 *
 * The bundle is deliberately NOT minified: the committed file stays a
 * pure function of the source files (no toolchain-version churn in
 * release-PR diffs, no third-party minifier in the pipeline) and diffs
 * stay reviewable line by line. Gzip closes most of the size gap, and
 * consumers that bundle minify with their own tooling anyway.
 *
 * The directory is globbed rather than hard-coded so future changes to
 * the export set are followed automatically; only the output file
 * itself is excluded.
 *
 * On the beta line the committed bundle is importable as
 * `@equinor/eds-tokens/next/css/variables.css` through the
 * `./next/css/*` wildcard that publish_tokens.yaml injects.
 *
 * Usage: node scripts/generate-css-bundle.mjs [--css <dir>] [--out <file>]
 */
import { execFileSync } from 'node:child_process'
import { readFile, readdir, writeFile } from 'node:fs/promises'
import { join, relative, resolve, sep } from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'
import { convertPxToRem } from './px-to-rem.mjs'
import {
  DENSITY_BASE_WIDE_RE,
  ELEVATION_WIDE_RE,
  LIGHT_SCHEME_WIDE_RE,
  WIDE_RE,
} from './semantic-scope.mjs'

const args = parseArgs(process.argv.slice(2))
const CSS_DIR = args.css ?? 'src/tokens/css'
const OUT_FILE = args.out ?? join(CSS_DIR, 'variables.css')

// Path-independent on purpose: the committed bytes must be a pure
// function of the source file contents, never of how the script was
// invoked
const HEADER =
  '/* Do not edit directly — generated by scripts/generate-css-bundle.mjs (concatenation of the Tokens Studio CSS export, wrapped in @layer eds-tokens) */\n'

// ADR-0028 point 6. The order statement names every EDS layer, not just this
// one, so that either bundle can establish the order; the layer block
// then holds the whole concatenation. `eds-tokens-legacy` has to be in
// the list even though this bundle never emits into it: layer order is
// fixed by first declaration, and a name missing from it is appended
// *last* when it first appears, which would put the legacy bundle on
// top of everything instead of underneath.
const LAYER_ORDER =
  '@layer eds-tokens-legacy, eds-tokens, eds-elements, eds-components;\n'
const LAYER_OPEN = '@layer eds-tokens {\n'
const LAYER_CLOSE = '}\n'

// The generic family appended to each font-family token (#5701), chosen
// per family: a monospace face must fall back to monospace, or figures
// in a numeric column stop lining up whenever the font does not load
// (#5800). Every name here must be declared, so a rename or a move
// fails the run rather than shipping without a fallback; a family that
// is declared but not listed fails it too, so the next one added
// upstream cannot silently get the wrong generic family.
const FONT_FALLBACKS = {
  '--eds-family-header': 'sans-serif',
  '--eds-family-ui': 'sans-serif',
  '--eds-family-mono': 'monospace',
}
const REQUIRED_FAMILY_NAMES = Object.keys(FONT_FALLBACKS)
const FAMILY_DECLARATION = /(--eds-family-[\w-]+):\s*([^;]+);/g

// The CSS generic families, so a stack that already ends in one, should
// the export ever ship its own fallback, is left alone instead of
// doubled
const GENERIC_FAMILIES = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'system-ui',
  'ui-serif',
  'ui-sans-serif',
  'ui-monospace',
  'ui-rounded',
  'math',
  'fangsong',
  'emoji',
])

// Colour-scheme scope rules are concatenated after everything else:
// should a name ever be declared in both layers, the scheme value must
// win on a [data-color-scheme] element (equal specificity, so source
// order is the only cascade lever), preserving the resolved values from
// before the widening. This is a standing invariant of ADR-0028, not a
// workaround for specific names: none overlap today, and
// assert-no-duplicate-names.mjs fails the release if one appears
// (#5407). The bug it guards against is concrete — the last overlap
// was --eds-border-focus, where the semantic copy was a self-reference,
// so letting the semantic block win dropped focus outlines inside
// scoped subtrees (cleared by #5280).
//
// Within the color-scheme files, light comes first on purpose and not by
// the alphabet. Light is also declared at `:root` (#5795), which has the
// same specificity as `[data-color-scheme="dark"]`, so on
// `<html data-color-scheme="dark">` the later block wins. Sorted by
// name, dark.css would come first and the root would turn light.
const LIGHT_SCHEME_FILE = join('color-scheme', 'light.css')
const DARK_SCHEME_FILE = join('color-scheme', 'dark.css')
const COLOUR_SCHEME_NOTE =
  '/* Added by scripts/generate-css-bundle.mjs, not by the export: the color-scheme property per scheme, and data-color-scheme="auto", which follows the operating system */'
const layerRank = (file) => {
  const path = relative(CSS_DIR, file)
  if (path.split(sep)[0] !== 'color-scheme') return 0
  return path === LIGHT_SCHEME_FILE ? 1 : 2
}
const files = (await readdir(CSS_DIR, { recursive: true }))
  .filter((file) => file.endsWith('.css'))
  .map((file) => join(CSS_DIR, file))
  .filter((file) => resolve(file) !== resolve(OUT_FILE))
  .sort((a, b) => layerRank(a) - layerRank(b) || a.localeCompare(b))

if (files.length === 0) fail(`no CSS files found under ${CSS_DIR}`)

const contents = await Promise.all(
  files.map(async (file) => [file, await readFile(file, 'utf8')]),
)

// The widen-semantic-scope.mjs step must have run first (it is chained
// before this script in the `generate:css-bundle` package script) —
// bundling an unwidened semantic layer would silently regress subtree
// colour-scheme switching (#5226) and density switching (#5247).
// Checked for every semantic/*.css file, mirroring the widen script's
// own glob.
for (const [file, css] of contents) {
  if (relative(CSS_DIR, file).split(sep)[0] !== 'semantic') continue
  if (!WIDE_RE.test(css))
    fail(
      `${file} is not widened to ":root, [data-color-scheme], [data-density]" — run scripts/widen-semantic-scope.mjs before bundling (or use the generate:css-bundle package script, which chains it)`,
    )
}

// The same step widens the density base. Without it,
// data-density="comfortable" inside a Compact or Relaxed subtree keeps
// the ancestor's values (#5247).
const densityBase = contents.find(
  ([file]) => relative(CSS_DIR, file) === join('density', 'comfortable.css'),
)
if (!densityBase)
  fail(
    `no density/comfortable.css under ${CSS_DIR}, so the export layout changed. Review #5247 before proceeding`,
  )
if (!DENSITY_BASE_WIDE_RE.test(densityBase[1]))
  fail(
    `${densityBase[0]} is not widened to ':root, [data-density="comfortable"]'. Run scripts/widen-semantic-scope.mjs before bundling (or use the generate:css-bundle package script, which chains it)`,
  )

// And the elevation layer, so the shadow colour parts resolve again on
// every element with data-color-scheme and a subtree with another
// scheme gets that scheme's shadow colours.
const ELEVATION_FILE = join('elevation', 'default.css')
const elevation = contents.find(
  ([file]) => relative(CSS_DIR, file) === ELEVATION_FILE,
)
if (!elevation)
  fail(
    `no ${ELEVATION_FILE} under ${CSS_DIR}, so the export layout changed. Review the elevation widening in widen-semantic-scope.mjs before proceeding`,
  )
if (!ELEVATION_WIDE_RE.test(elevation[1]))
  fail(
    `${elevation[0]} is not widened to ':root, [data-color-scheme]'. Run scripts/widen-semantic-scope.mjs before bundling (or use the generate:css-bundle package script, which chains it)`,
  )

// And the light colour scheme, so a page with no data-color-scheme
// renders light rather than unresolved colour tokens (#5795).
const lightScheme = contents.find(
  ([file]) => relative(CSS_DIR, file) === LIGHT_SCHEME_FILE,
)
if (!lightScheme)
  fail(
    `no ${LIGHT_SCHEME_FILE} under ${CSS_DIR}, so the export layout changed. Review #5795 before proceeding`,
  )
if (!LIGHT_SCHEME_WIDE_RE.test(lightScheme[1]))
  fail(
    `${lightScheme[0]} is not widened to ':root, [data-color-scheme="light"]'. Run scripts/widen-semantic-scope.mjs before bundling (or use the generate:css-bundle package script, which chains it)`,
  )

// The colour-scheme rules copy the light and dark declarations for
// `data-color-scheme="auto"`, so both files have to be the single rule
// block the export writes today, with the same names, or `auto` would
// keep values from the page around it
const darkScheme = contents.find(
  ([file]) => relative(CSS_DIR, file) === DARK_SCHEME_FILE,
)
if (!darkScheme)
  fail(
    `no ${DARK_SCHEME_FILE} under ${CSS_DIR}, so the export layout changed. The auto colour scheme copies its declarations`,
  )
const lightDeclarations = schemeDeclarations(lightScheme)
const darkDeclarations = schemeDeclarations(darkScheme)
const lightNames = lightDeclarations.map(nameOf).sort().join()
const darkNames = darkDeclarations.map(nameOf).sort().join()
if (lightNames !== darkNames)
  fail(
    `${lightScheme[0]} and ${darkScheme[0]} declare different names, so data-color-scheme="auto" would keep values from the page around it. Check the colour-scheme modes in Tokens Studio`,
  )

const indent = (lines, depth) =>
  lines.map((line) => `${' '.repeat(depth)}${line}\n`).join('')

// Light before dark, both after the scheme files: `:root` and every
// attribute selector here have the same specificity
const colourSchemeRules = `
${COLOUR_SCHEME_NOTE}
:root,
[data-color-scheme="light"] {
  color-scheme: light;
}

[data-color-scheme="dark"] {
  color-scheme: dark;
}

[data-color-scheme="auto"] {
  color-scheme: light;
${indent(lightDeclarations, 2)}}

@media (prefers-color-scheme: dark) {
  [data-color-scheme="auto"] {
    color-scheme: dark;
${indent(darkDeclarations, 4)}  }
}
`

const seenFamilies = new Set()
const withFallback = contents.map(([, css]) =>
  css.replace(FAMILY_DECLARATION, (declaration, name, value) => {
    seenFamilies.add(name)
    const stack = value.trim()
    return GENERIC_FAMILIES.has(lastFamily(stack))
      ? declaration
      : `${name}: ${stack}, ${FONT_FALLBACKS[name]};`
  }),
)

const unknownFamilies = [...seenFamilies].filter(
  (name) => !Object.hasOwn(FONT_FALLBACKS, name),
)
if (unknownFamilies.length > 0)
  fail(
    `no fallback for ${unknownFamilies.join(', ')}. Add the family to FONT_FALLBACKS in scripts/generate-css-bundle.mjs with the generic family it should fall back to (sans-serif, serif or monospace). See #5800`,
  )

const missingFamilies = REQUIRED_FAMILY_NAMES.filter(
  (name) => !seenFamilies.has(name),
)
if (missingFamilies.length > 0)
  fail(
    `no ${missingFamilies.join(' or ')} declaration under ${CSS_DIR}, so the font tokens were renamed or moved. Review #5701 before proceeding: the bundle would ship a bare typeface name, and text falls back to the browser's serif wherever the font is not loaded`,
  )

// px to rem for spacing and font sizes (#5685, ADR-0031). Run on the
// whole concatenation, so the check for px values on neither list covers
// every file the export has, including one added upstream.
const { css: concatenated, converted: remCount } = toRem(
  withFallback.join('\n'),
)

// The export's last file ends without a trailing newline, so the
// colour-scheme rules after it need one of their own to start on a new line
const body =
  (concatenated.endsWith('\n') ? concatenated : `${concatenated}\n`) +
  colourSchemeRules

await writeFile(
  OUT_FILE,
  HEADER + LAYER_ORDER + LAYER_OPEN + body + LAYER_CLOSE,
)

// Regression guard reused from the 2.x build: the bundle must contain no
// light-dark() literals or lightningcss polyfill markers, and both
// color-scheme scopes must be present (the new export has exactly one
// block per scheme, hence the threshold of 1)
execFileSync(
  process.execPath,
  [
    fileURLToPath(new URL('assert-no-light-dark.mjs', import.meta.url)),
    OUT_FILE,
    '1',
  ],
  { stdio: 'inherit' },
)

console.log(
  `generate-css-bundle: wrote ${OUT_FILE} from ${files.length} files (${files
    .map((file) => relative(CSS_DIR, file))
    .join(', ')}), with ${remCount} px values converted to rem`,
)

/**
 * The last comma-separated part of a value, at nesting depth 0, which
 * is the generic family of a font stack when it has one. Depth matters
 * because a `var()` fallback arm carries commas of its own.
 */
function lastFamily(value) {
  let depth = 0
  let start = 0
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index]
    if (character === '(') depth += 1
    else if (character === ')') depth -= 1
    else if (character === ',' && depth === 0) start = index + 1
  }
  return value
    .slice(start)
    .trim()
    .replace(/^["']|["']$/g, '')
}

/** convertPxToRem, with its problems reported the way every other check here is */
function toRem(css) {
  try {
    return convertPxToRem(css)
  } catch (error) {
    return fail(error.message)
  }
}

/**
 * The declarations of a colour-scheme file, one per entry without
 * indentation. The file has to be one rule block of custom properties, the
 * shape the export writes; anything else fails the run rather than being
 * copied half into `data-color-scheme="auto"`.
 */
function schemeDeclarations([file, css]) {
  const block = css.match(/^[^{}]*\{([^{}]*)\}\s*$/)
  if (!block)
    fail(
      `${file} is not a single rule block, so the export layout changed. The auto colour scheme copies its declarations`,
    )
  const lines = block[1]
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const other = lines.find((line) => !/^--[\w-]+\s*:[^;]*;$/.test(line))
  if (other)
    fail(
      `${file} has a line that is not a custom property declaration, so the export layout changed: ${other}`,
    )
  return lines
}

function nameOf(declaration) {
  return declaration.slice(0, declaration.indexOf(':')).trim()
}

function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i]?.replace(/^--/, '')
    const value = argv[i + 1]
    if (!key || !value) fail(`invalid arguments: ${argv.join(' ')}`)
    out[key] = value
  }
  return out
}

function fail(message) {
  console.error(`generate-css-bundle: ${message}`)
  process.exit(1)
}
