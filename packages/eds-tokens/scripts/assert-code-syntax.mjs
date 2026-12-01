/**
 * Check the Figma code syntax of every token the CSS export ships (#5326).
 *
 * A token carries its Figma code syntax in
 * `$extensions["com.figma"].codeSyntax.WEB`. Tokens Studio writes it onto
 * the Figma variable, and Dev Mode then shows the custom property
 * (`var(--eds-background-canvas)`) instead of the variable name
 * (`background/canvas`), so a developer can copy it. The values were added
 * to every token in one pass, and nothing kept them current after that: a
 * token added later ships with an empty field, and a change to the naming
 * in the EDS-CSS export leaves every value pointing at a custom property
 * that no longer exists. A missing value makes a developer look the name
 * up. A wrong one gives them a value that does nothing, with no warning.
 *
 * The expected value is derived from the token path, the way the EDS-CSS
 * export names a token: `var(--eds-<path joined with "-", lowercased>)`,
 * so `background.canvas` gives `var(--eds-background-canvas)`. The rules,
 * over the raw token sets and the CSS export:
 *
 * 1. Every custom property the CSS export declares has an owning token by
 *    that derivation. An orphan means the export naming has changed and the
 *    derived values cannot be trusted, so the check reports the orphans and
 *    stops there, because every other rule would report noise.
 * 2. Every token that owns a declared property carries a `WEB` value,
 *    unless it is in EXEMPT below.
 * 3. A `WEB` value that differs from the derived one is its own category.
 *    Someone wrote it by hand, possibly on purpose, so it needs a decision
 *    from a person rather than a rewrite. It still fails the run.
 * 4. The key is uppercase `WEB`. A `Web` or `web` key fails: Tokens Studio
 *    accepts it through the API and returns it intact, but the UI files it
 *    under "Preserved from import" and nothing reaches Figma (#5326, second
 *    comment).
 * 5. Tokens with the same name in several sets, such as `scheme/light` and
 *    `scheme/dark` or the three `density/*` sets, own the same custom
 *    property and are one Figma variable with a mode per set. A variable has
 *    one code syntax, so their `WEB` values must agree.
 * 6. A token the CSS export does not ship carries no `WEB` value, since
 *    there is no custom property for it to name. Today these are the
 *    `foundation` and `input` sets, which strip-internal-token-sets.mjs
 *    removes from the export.
 *
 * Exempt tokens may carry a `WEB` value, and a value they carry is checked
 * by rules 3 to 5 like any other.
 *
 * Every rule collects all its findings before the run fails, as in
 * assert-no-duplicate-names.mjs: the release PR gets no CI, so the Actions
 * log is the only place to read them, and stopping at the first one would
 * cost a release per token.
 *
 * Usage: node scripts/assert-code-syntax.mjs [--raw <dir>] [--css <dir>]
 */
import { readFile, readdir } from 'node:fs/promises'
import { basename, join, relative, resolve, sep } from 'node:path'
import process from 'node:process'

const args = parseArgs(process.argv.slice(2))
const RAW_DIR = args.raw ?? 'src/tokens/raw'
const CSS_DIR = args.css ?? 'src/tokens/css'
// The bundle is a concatenation of the other files (ADR-0010)
const BUNDLE_FILE = join(CSS_DIR, 'variables.css')
// Tokens Studio's project files, not token sets
const NOT_TOKEN_SETS = new Set(['$metadata.json', '$themes.json'])

/**
 * Elevation tokens without code syntax, exempt by token path.
 *
 * Code consumes elevation as the two composites `--eds-elevation-low` and
 * `--eds-elevation-high`. The shadow parts and the two colours exist to
 * build them, and in Figma `elevation/low` and `elevation/high` are effect
 * styles, which cannot carry code syntax. The description of each effect
 * style can name the CSS composite instead.
 *
 * The patterns are anchored and list every part, so a new token outside
 * them, such as a third shadow level, is checked like any other.
 */
const EXEMPT = [
  {
    // elevation/default: x, y, blur, spread and color of each shadow layer
    pattern: /^shadow\.(low|high)\.(key|ambient)\.(x|y|blur|spread|color)$/,
    what: 'the parts of the low and high shadows',
  },
  {
    // scheme/light and scheme/dark
    pattern: /^elevation\.(key|ambient)$/,
    what: 'the two shadow colours',
  },
  {
    // semantic/default, $type shadow
    pattern: /^elevation\.(low|high)$/,
    what: 'the two composite shadows, effect styles in Figma',
  },
]

const declared = await readDeclarations()
const tokens = await readTokens()

/** custom-property name -> tokens whose path derives it */
const owners = new Map()
for (const token of tokens) {
  if (!owners.has(token.cssName)) owners.set(token.cssName, [])
  owners.get(token.cssName).push(token)
}

const orphans = [...declared.keys()].filter((name) => !owners.has(name)).sort()
if (orphans.length > 0)
  fail(
    `${orphans.length} custom propert${orphans.length === 1 ? 'y' : 'ies'} in ${CSS_DIR} ha${orphans.length === 1 ? 's' : 've'} no owning token in ${RAW_DIR}. The expected code syntax is derived from the token path ("--eds-" + the path joined with "-", lowercased), and these names do not follow from any token, so the naming in the CSS export has changed and no derived value can be trusted. Restore the naming in the EDS-CSS export, or update the derivation in this script to match it, before the code syntax can be checked:\n  ${orphans.map((name) => `${name} (declared at ${declared.get(name)})`).join('\n  ')}`,
  )

const missing = []
const differing = []
const strayKeys = []
const disagreeing = []
const unshipped = []
const usedExemptions = new Set()
let exemptWithout = 0

for (const token of tokens) {
  const where = `${token.set}: ${token.dottedPath}`
  const expected = `var(${token.cssName})`

  for (const [key, value] of Object.entries(token.codeSyntax))
    if (key !== 'WEB' && key.toUpperCase() === 'WEB')
      strayKeys.push(
        `${where}: expected the key "WEB", found the key ${JSON.stringify(key)} with ${JSON.stringify(value)}`,
      )

  const value = token.codeSyntax.WEB

  if (!declared.has(token.cssName)) {
    if (carries(value))
      unshipped.push(
        `${where}: expected no code syntax, found ${JSON.stringify(value)}, but the CSS export declares no ${token.cssName}`,
      )
    continue
  }

  if (!carries(value)) {
    const exemption = EXEMPT.find(({ pattern }) =>
      pattern.test(token.dottedPath),
    )
    if (exemption) {
      usedExemptions.add(exemption)
      exemptWithout += 1
    } else
      missing.push(
        `${where}: expected ${JSON.stringify(expected)}, found ${value === undefined ? 'no WEB value' : JSON.stringify(value)}`,
      )
    continue
  }

  if (value !== expected)
    differing.push(
      `${where}: expected ${JSON.stringify(expected)}, found ${JSON.stringify(value)}`,
    )
}

for (const [name, owning] of owners) {
  if (!declared.has(name) || owning.length < 2) continue
  const carrying = owning.filter(({ codeSyntax }) => carries(codeSyntax.WEB))
  const values = carrying.map(({ codeSyntax }) =>
    JSON.stringify(codeSyntax.WEB),
  )
  if (new Set(values).size < 2) continue
  disagreeing.push(
    `${owning[0].dottedPath} (${name}): ${carrying.map(({ set, codeSyntax }) => `${set} has ${JSON.stringify(codeSyntax.WEB)}`).join(', ')}; expected ${JSON.stringify(`var(${name})`)} in every set`,
  )
}

for (const exemption of EXEMPT)
  if (!usedExemptions.has(exemption))
    console.warn(
      `assert-code-syntax: the exemption for ${exemption.what} (${exemption.pattern}) matches no shipped token without code syntax and can be removed from EXEMPT`,
    )

const categories = [
  ['Missing code syntax', missing],
  [
    'Hand-authored value that differs from the CSS name, needs a decision',
    differing,
  ],
  [
    'Stray key in the wrong case, which Tokens Studio ignores without an error',
    strayKeys,
  ],
  ['Same Figma variable, different code syntax in its mode sets', disagreeing],
  ['Code syntax on a token the CSS export does not ship', unshipped],
]
const problems = categories.reduce((sum, [, lines]) => sum + lines.length, 0)

if (problems > 0) {
  const report = categories
    .filter(([, lines]) => lines.length > 0)
    .map(
      ([title, lines]) =>
        `${title} (${lines.length}):\n  ${[...lines].sort().join('\n  ')}`,
    )
    .join('\n\n')
  fail(
    `${problems} problem(s) with the Figma code syntax of the tokens in ${RAW_DIR}, checked against the custom properties in ${CSS_DIR}. Fix each one in Tokens Studio, in the token's code syntax field for Web, and release again. A hand-authored value needs a decision first: correct it in Tokens Studio, or, if it is deliberate, change this check (scripts/assert-code-syntax.mjs) to allow it.\n\n${report}`,
  )
}

const shipping = tokens.filter(({ cssName }) => declared.has(cssName)).length
console.log(
  `assert-code-syntax: ${shipping} tokens own the ${declared.size} custom properties in ${CSS_DIR}, and every one carries the matching WEB code syntax, apart from ${exemptWithout} exempt elevation token(s) that carry none`,
)

/** custom-property name -> `file:line` of its first declaration */
async function readDeclarations() {
  const files = (await list(CSS_DIR, '.css')).filter(
    (file) => resolve(file) !== resolve(BUNDLE_FILE),
  )
  if (files.length === 0) fail(`no CSS files found under ${CSS_DIR}`)

  const names = new Map()
  for (const file of files) {
    // Blank out comments but keep their newlines, so line numbers stay right
    const css = (await readFile(file, 'utf8')).replace(
      /\/\*[\s\S]*?\*\//g,
      (comment) => comment.replace(/[^\n]/g, ''),
    )
    for (const match of css.matchAll(/(--[\w-]+)\s*:[^;{}]*;/g)) {
      if (names.has(match[1])) continue
      const line = css.slice(0, match.index).split('\n').length
      names.set(match[1], `${relative(CSS_DIR, file)}:${line}`)
    }
  }
  return names
}

/**
 * Every token in the raw sets. A token is an object with `$value`; its
 * `$value` is not searched further, so the layers of a shadow or the
 * fields of a typography token are not read as tokens of their own.
 */
async function readTokens() {
  const files = (await list(RAW_DIR, '.json')).filter(
    (file) => !NOT_TOKEN_SETS.has(basename(file)),
  )
  if (files.length === 0) fail(`no token sets found under ${RAW_DIR}`)

  const found = []
  for (const file of files) {
    const set = relative(RAW_DIR, file)
      .replace(/\.json$/, '')
      .split(sep)
      .join('/')
    let tree
    try {
      tree = JSON.parse(await readFile(file, 'utf8'))
    } catch (error) {
      fail(`cannot parse ${file}: ${error.message}`)
    }
    const visit = (node, path) => {
      if (node === null || typeof node !== 'object' || Array.isArray(node))
        return
      if (Object.hasOwn(node, '$value')) {
        found.push({
          set,
          dottedPath: path.join('.'),
          cssName: `--eds-${path.join('-').toLowerCase()}`,
          codeSyntax: node.$extensions?.['com.figma']?.codeSyntax ?? {},
        })
        return
      }
      for (const [key, child] of Object.entries(node))
        if (!key.startsWith('$')) visit(child, [...path, key])
    }
    visit(tree, [])
  }
  return found
}

/** An empty or blank `WEB` value is treated as missing. */
function carries(value) {
  if (value === undefined || value === null) return false
  return typeof value !== 'string' || value.trim() !== ''
}

async function list(dir, extension) {
  const entries = await readdir(dir, { recursive: true }).catch(() =>
    fail(`cannot read ${dir}: run the export, or pass a directory, first`),
  )
  return entries
    .filter((file) => file.endsWith(extension))
    .map((file) => join(dir, file))
    .sort()
}

function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i]?.replace(/^--/, '')
    if (!['raw', 'css'].includes(key) || argv[i + 1] === undefined)
      fail(`invalid arguments: ${argv.join(' ')}`)
    out[key] = argv[i + 1]
  }
  return out
}

function fail(message) {
  console.error(`assert-code-syntax: ${message}`)
  process.exit(1)
}
