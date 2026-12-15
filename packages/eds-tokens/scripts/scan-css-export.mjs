/**
 * The scanner that reads the `--eds-*` declarations out of the Tokens
 * Studio CSS export under `src/tokens/css/`, shared by
 * assert-no-duplicate-names.mjs (the collision check, #5407) and
 * summarise-token-changes.mjs (the name summary in the release PR body,
 * #5656). Both scripts have to agree on which files belong to the
 * export, which layer directory a declaration is in and what counts as
 * a declaration, so they read the export through this one module
 * instead of a parser each.
 */
import { readFile, readdir } from 'node:fs/promises'
import { join, relative, resolve, sep } from 'node:path'

/**
 * The generated CSS files under `cssDir`, in sorted path order, without
 * the bundle. The bundle is a concatenation of the other files
 * (ADR-0010), so scanning it too would report every name twice.
 * Rejects when `cssDir` cannot be read, so the caller can fail with its
 * own message.
 */
export async function listExportFiles(cssDir) {
  const bundle = resolve(join(cssDir, 'variables.css'))
  return (await readdir(cssDir, { recursive: true }))
    .filter((file) => file.endsWith('.css'))
    .map((file) => join(cssDir, file))
    .filter((file) => resolve(file) !== bundle)
    .sort()
}

/**
 * The layer directory a file sits in: the first path segment under
 * `cssDir`, such as `semantic` or `color-scheme`.
 */
export function layerOf(cssDir, file) {
  return relative(cssDir, file).split(sep)[0]
}

/**
 * Every `--eds-*` declaration in the export under `cssDir`, each with
 * the file and the layer directory it is in, as well as the files that
 * were read.
 */
export async function scanExport(cssDir) {
  const files = await listExportFiles(cssDir)
  const declarations = []
  for (const file of files) {
    const layer = layerOf(cssDir, file)
    for (const declaration of parseDeclarations(await readFile(file, 'utf8')))
      declarations.push({ ...declaration, file, layer })
  }
  return { files, declarations }
}

/**
 * Lightweight declaration scanner. Tracks the selector stack so nesting
 * (`@layer eds-tokens { :root { … } }`) keeps declarations attributed to
 * the block they are in, and
 * flushes on `}` as well as `;` so the last declaration of a minified
 * block is not dropped — the legacy bundle is minified.
 *
 * Nothing it reads today is layered: the bundle that ships inside
 * `@layer eds-tokens` (#5423) is left out by listExportFiles, and the
 * legacy file is unlayered. The nesting support is there for the day
 * the export itself emits a layer, so a wrapped file does not silently
 * parse as one block whose selector is `@layer eds-tokens`.
 *
 * Tuned to the generated export: no strings containing braces or
 * semicolons, which a full CSS parser would be needed for.
 */
export function parseDeclarations(css) {
  const source = stripComments(css)
  const declarations = []
  const stack = []
  let buffer = ''
  let line = 1

  const flush = () => {
    const text = buffer.trim()
    buffer = ''
    const colon = text.indexOf(':')
    if (colon < 1) return
    const name = text.slice(0, colon).trim()
    if (!name.startsWith('--eds-')) return
    declarations.push({
      name,
      value: text.slice(colon + 1).trim(),
      block: stack.join(' > '),
      line,
    })
  }

  for (const character of source) {
    if (character === '\n') line += 1
    if (character === '{') {
      stack.push(buffer.trim().replace(/\s+/g, ' '))
      buffer = ''
    } else if (character === '}') {
      flush()
      stack.pop()
    } else if (character === ';') {
      flush()
    } else {
      buffer += character
    }
  }

  return declarations
}

/** Blank out comments while keeping newlines, so line numbers stay right. */
function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (comment) =>
    comment.replace(/[^\n]/g, ''),
  )
}
