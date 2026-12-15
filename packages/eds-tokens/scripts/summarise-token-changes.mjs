/**
 * Summarise which `--eds-*` names a Tokens Studio release adds, removes
 * or gives a new value, for the body of the release PR (#5656).
 *
 * The release PR is about a thousand lines of generated CSS, DTCG and
 * TypeScript, and it gets no CI runs of its own. A reviewer cannot read
 * from that diff which names changed, and a removed name breaks every
 * consumer that reads it: #5555 renamed `typography.ui.*` to
 * `typography.label.*` and removed `font-weight.lighter`, and the docs
 * site was left reading names that no longer resolve (#5633).
 *
 * The script compares two copies of the CSS export: `--base`, the token
 * CSS on main, which the workflow takes from git before the pull
 * overwrites it, and `--head`, the pulled export. Both are read with
 * scan-css-export.mjs, the scanner the collision check uses, so the two
 * scripts agree on which files and names make up the export. The
 * summary has three parts, in this order:
 *
 * 1. Removed names, per layer directory of the base, inside a GitHub
 *    caution alert, so they are the first thing a reviewer sees.
 * 2. The number of names declared on both sides whose value differs in
 *    at least one scope. A scope is a layer directory and a selector,
 *    the same unit the collision check uses for shadowed declarations,
 *    so light and dark, or the three densities, are compared one by
 *    one. A name that moves to another selector or layer directory is
 *    counted too. Runs of whitespace inside a value are collapsed before
 *    comparing, so a formatting change is not counted. A retuned palette
 *    changes several hundred names, so this is a count, and the diff
 *    shows each one.
 * 3. Added names, per layer directory of the head, collapsed in a
 *    `<details>` block. It comes last because it can be the longest
 *    part, and the action that opens the PR cuts the body at 65,536
 *    characters; the full summary is in the Actions log either way.
 *
 * When no name is added or removed, the summary says so in one line
 * instead of printing empty headings. A removal and an addition that
 * resolve to the same value are not paired up as a rename.
 *
 * The summary is printed to stdout, for the Actions log, and appended to
 * the file given with `--append-to`, which the workflow hands to the
 * action as the PR body.
 *
 * Usage: node scripts/summarise-token-changes.mjs --base <dir> [--head <dir>] [--append-to <file>]
 */
import { appendFile, readFile } from 'node:fs/promises'
import process from 'node:process'
import { scanExport } from './scan-css-export.mjs'

const args = parseArgs(process.argv.slice(2))
if (!args.base)
  fail(
    'missing --base <dir>, the token CSS to compare the pulled export against',
  )
const BASE_DIR = args.base
const HEAD_DIR = args.head ?? 'src/tokens/css'

const base = indexByName(await scan(BASE_DIR))
const head = indexByName(await scan(HEAD_DIR))
const summary = render(compare(base, head))

process.stdout.write(summary)

if (args['append-to']) {
  // A blank line between the text already in the file and the summary,
  // so the heading starts a new paragraph in the rendered body
  const existing = await readFile(args['append-to'], 'utf8').catch(() => '')
  const separator =
    existing === '' ? '' : existing.endsWith('\n') ? '\n' : '\n\n'
  await appendFile(args['append-to'], separator + summary)
}

async function scan(cssDir) {
  const { files, declarations } = await scanExport(cssDir).catch(() =>
    fail(`cannot read ${cssDir}`),
  )
  if (files.length === 0) fail(`no CSS files found under ${cssDir}`)
  return declarations
}

/**
 * name -> { layers: Set<layer directory>, values: Map<scope, value> }.
 * A scope is the layer directory and the selector, as in the collision
 * check. That check fails the run on a name declared twice in one scope,
 * so each scope holds one value here.
 */
function indexByName(declarations) {
  const names = new Map()
  for (const { name, value, layer, block } of declarations) {
    if (!names.has(name))
      names.set(name, { layers: new Set(), values: new Map() })
    const entry = names.get(name)
    entry.layers.add(layer)
    // \u0000 cannot occur in a path or a selector, so two different
    // scopes cannot collapse into one key
    entry.values.set(`${layer}\u0000${block}`, value.replace(/\s+/g, ' '))
  }
  return names
}

function compare(base, head) {
  const removed = groupByLayer([...base].filter(([name]) => !head.has(name)))
  const added = groupByLayer([...head].filter(([name]) => !base.has(name)))
  let changed = 0
  for (const [name, { values }] of head) {
    const before = base.get(name)?.values
    if (before !== undefined && !sameValues(before, values)) changed += 1
  }
  return { removed, added, changed }
}

function sameValues(before, after) {
  if (before.size !== after.size) return false
  for (const [scope, value] of after)
    if (before.get(scope) !== value) return false
  return true
}

/** [name, entry][] -> Map<layer directory, sorted names>, layers sorted. */
function groupByLayer(entries) {
  const byLayer = new Map()
  for (const [name, { layers }] of entries)
    for (const layer of layers) {
      if (!byLayer.has(layer)) byLayer.set(layer, [])
      byLayer.get(layer).push(name)
    }
  return new Map(
    [...byLayer]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([layer, names]) => [layer, names.sort()]),
  )
}

function render({ removed, added, changed }) {
  const removedCount = countNames(removed)
  const addedCount = countNames(added)
  const lines = ['### `--eds-*` names compared with `main`', '']

  if (removedCount === 0 && addedCount === 0) {
    lines.push(
      changed === 0
        ? 'No `--eds-*` name was added or removed, and no value changed.'
        : `No \`--eds-*\` name was added or removed. ${changedLine(changed)}`,
    )
    return lines.join('\n') + '\n'
  }

  if (removedCount > 0) {
    lines.push(
      '> [!CAUTION]',
      `> **${names(removedCount)} removed.** Every component, docs page or app that still reads one of them gets no value, and no check in this pipeline looks at the code that reads them. Search the repository for each name before merging.`,
      '>',
    )
    for (const [layer, layerNames] of removed) {
      lines.push(`> - ${layerLabel(layer)}`)
      for (const name of layerNames) lines.push(`>   - \`${name}\``)
    }
  } else {
    lines.push('No `--eds-*` name was removed.')
  }

  lines.push('', changed === 0 ? 'No value changed.' : changedLine(changed), '')

  if (addedCount > 0) {
    const perLayer = [...added]
      .map(([layer, layerNames]) => `${layerPlain(layer)} ${layerNames.length}`)
      .join(', ')
    lines.push(
      '<details>',
      `<summary>${names(addedCount)} added (${perLayer})</summary>`,
      '',
    )
    for (const [layer, layerNames] of added) {
      lines.push(`- ${layerLabel(layer)}`)
      for (const name of layerNames) lines.push(`  - \`${name}\``)
    }
    lines.push('', '</details>')
  } else {
    lines.push('No `--eds-*` name was added.')
  }

  return lines.join('\n') + '\n'
}

function changedLine(changed) {
  return `**${names(changed)} changed value.** The diff of \`src/tokens/css/\` shows each one.`
}

function countNames(byLayer) {
  return new Set([...byLayer.values()].flat()).size
}

function names(count) {
  return count === 1 ? '1 name' : `${count} names`
}

/** A file directly under the CSS folder is its own layer. */
function layerPlain(layer) {
  return layer.endsWith('.css') ? layer : `${layer}/`
}

function layerLabel(layer) {
  return `\`${layerPlain(layer)}\``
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
  console.error(`summarise-token-changes: ${message}`)
  process.exit(1)
}
