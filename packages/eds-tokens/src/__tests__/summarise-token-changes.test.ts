import { spawnSync } from 'node:child_process'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterAll } from 'vitest'

/**
 * Covers `scripts/summarise-token-changes.mjs`, which writes the list of
 * added and removed `--eds-*` names, and the number of names with a new
 * value, into the body of the Tokens Studio release PR.
 *
 * The release PR gets no CI runs, so the summary is what a reviewer has
 * to go on: a removed name breaks every consumer that reads it, as the
 * `typography.ui.*` renames in an earlier release did on the docs site. These cases pin
 * the three parts of the summary, and the one-line body for a release
 * that changes no name.
 */

const packageRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
)
const scriptPath = path.join(packageRoot, 'scripts/summarise-token-changes.mjs')

type Css = Record<string, string>
type RunResult = { status: number; stdout: string; stderr: string }

/** Every fixture tree created by the cases, removed in afterAll. */
const tempRoots: string[] = []

const tempRoot = () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'eds-token-summary-'))
  tempRoots.push(root)
  return root
}

const writeTree = (dir: string, css: Css) => {
  for (const [file, contents] of Object.entries(css)) {
    const target = path.join(dir, file)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, contents)
  }
}

const spawn = (args: string[]): RunResult => {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [scriptPath, ...args],
    { cwd: packageRoot, encoding: 'utf-8' },
  )
  return { status: status ?? 1, stdout, stderr }
}

/** Runs the script on a base and a head fixture tree. */
const run = (base: Css, head: Css, extraArgs: string[] = []): RunResult => {
  const root = tempRoot()
  writeTree(path.join(root, 'base'), base)
  writeTree(path.join(root, 'head'), head)
  return spawn([
    '--base',
    path.join(root, 'base'),
    '--head',
    path.join(root, 'head'),
    ...extraArgs,
  ])
}

/** Two layer directories and two colour schemes, as the export has. */
const baseFixture = (): Css => ({
  'font/default.css': `:root {
  --eds-weight-normal: 400;
  --eds-weight-lighter: 300;
}`,
  'semantic/default.css': `:root,
[data-color-scheme],
[data-density] {
  --eds-typography-ui-md-font-size: var(--eds-density-typography-ui-md-font-size);
  --eds-text-primary: var(--eds-color-neutral-12);
}`,
  'color-scheme/light.css': `:root,
[data-color-scheme="light"] {
  --eds-color-neutral-12: #243746;
}`,
  'color-scheme/dark.css': `[data-color-scheme="dark"] {
  --eds-color-neutral-12: #eaeaea;
}`,
})

describe('summarise-token-changes', () => {
  afterAll(() => {
    for (const root of tempRoots)
      fs.rmSync(root, { recursive: true, force: true })
  })

  describe('removed names', () => {
    const head = baseFixture()
    head['font/default.css'] = `:root {
  --eds-weight-normal: 400;
}`
    head['semantic/default.css'] = `:root,
[data-color-scheme],
[data-density] {
  --eds-text-primary: var(--eds-color-neutral-12);
}`
    const result = run(baseFixture(), head)

    it('exits zero', () => {
      expect(result.stderr).toBe('')
      expect(result.status).toBe(0)
    })

    it('puts them in a caution alert with the count', () => {
      expect(result.stdout).toContain('> [!CAUTION]\n> **2 names removed.**')
    })

    it('lists each name under its layer directory, inside the alert', () => {
      expect(result.stdout).toContain(
        '> - `font/`\n>   - `--eds-weight-lighter`\n> - `semantic/`\n>   - `--eds-typography-ui-md-font-size`',
      )
    })

    it('states that nothing was added and no value changed', () => {
      expect(result.stdout).toContain('No `--eds-*` name was added.')
      expect(result.stdout).toContain('No value changed.')
      expect(result.stdout).not.toContain('<details>')
    })
  })

  describe('added names', () => {
    const head = baseFixture()
    head['font/default.css'] = `:root {
  --eds-weight-normal: 400;
  --eds-weight-lighter: 300;
  --eds-weight-medium: 500;
}`
    head['semantic/default.css'] = `:root,
[data-color-scheme],
[data-density] {
  --eds-typography-ui-md-font-size: var(--eds-density-typography-ui-md-font-size);
  --eds-typography-label-md-font-size: var(--eds-density-typography-label-md-font-size);
  --eds-text-primary: var(--eds-color-neutral-12);
  --eds-font-weight-medium: var(--eds-weight-medium);
}`
    const result = run(baseFixture(), head)

    it('collapses them with the count per layer directory', () => {
      expect(result.stdout).toContain(
        '<details>\n<summary>3 names added (font/ 1, semantic/ 2)</summary>',
      )
    })

    it('lists each name under its layer directory, sorted', () => {
      expect(result.stdout).toContain(
        '- `font/`\n  - `--eds-weight-medium`\n- `semantic/`\n  - `--eds-font-weight-medium`\n  - `--eds-typography-label-md-font-size`',
      )
    })

    it('says that no name was removed, without the alert', () => {
      expect(result.stdout).toContain('No `--eds-*` name was removed.')
      expect(result.stdout).not.toContain('[!CAUTION]')
    })
  })

  describe('a rename', () => {
    // The shape of the typography.ui.* renames: rename detection is out of scope, so a rename is
    // one removal and one addition
    const head = baseFixture()
    head['font/default.css'] = `:root {
  --eds-weight-normal: 400;
  --eds-weight-light: 300;
}`
    const result = run(baseFixture(), head)

    it('lists the old name as removed and the new one as added', () => {
      expect(result.stdout).toContain('>   - `--eds-weight-lighter`')
      expect(result.stdout).toContain('  - `--eds-weight-light`')
    })

    it('puts the removals before the count and the additions', () => {
      const removed = result.stdout.indexOf('[!CAUTION]')
      const changed = result.stdout.indexOf('No value changed.')
      const added = result.stdout.indexOf('<details>')
      expect(removed).toBeGreaterThan(-1)
      expect(removed).toBeLessThan(changed)
      expect(changed).toBeLessThan(added)
    })
  })

  describe('changed values', () => {
    it('counts a name once when one of its modes changes', () => {
      const head = baseFixture()
      head['color-scheme/dark.css'] = `[data-color-scheme="dark"] {
  --eds-color-neutral-12: #ffffff;
}`
      const result = run(baseFixture(), head)
      expect(result.stdout).toContain(
        'No `--eds-*` name was added or removed. **1 name changed value.**',
      )
    })

    it('counts every name with a new value, and lists none of them', () => {
      const head = baseFixture()
      head['font/default.css'] = `:root {
  --eds-weight-normal: 450;
  --eds-weight-lighter: 350;
}`
      const result = run(baseFixture(), head)
      expect(result.stdout).toContain('**2 names changed value.**')
      expect(result.stdout).not.toContain('--eds-weight-normal')
    })

    it('does not count a value that is only reformatted', () => {
      // A two-layer shadow wrapped over two lines, as Prettier writes it
      const base = {
        ...baseFixture(),
        'elevation/default.css': `:root {
  --eds-elevation-low: 0 1px 2px #0003, 0 2px 4px #0002;
}`,
      }
      const head = {
        ...baseFixture(),
        'elevation/default.css': `:root {
  --eds-elevation-low:
    0 1px 2px #0003,
    0 2px 4px #0002;
}`,
      }
      const result = run(base, head)
      expect(result.stdout).toContain('and no value changed.')
    })

    it('counts a name declared under a new selector', () => {
      // Light moved off :root: the value is the same, but a page with no
      // data-color-scheme no longer gets it
      const head = baseFixture()
      head['color-scheme/light.css'] = `[data-color-scheme="light"] {
  --eds-color-neutral-12: #243746;
}`
      const result = run(baseFixture(), head)
      expect(result.stdout).toContain('**1 name changed value.**')
    })
  })

  describe('no name changes', () => {
    const result = run(baseFixture(), baseFixture())

    it('says so in one line under the heading', () => {
      expect(result.status).toBe(0)
      expect(result.stdout).toBe(
        '### `--eds-*` names compared with `main`\n\nNo `--eds-*` name was added or removed, and no value changed.\n',
      )
    })
  })

  describe('the bundle', () => {
    it('is left out on both sides, as in the collision check', () => {
      const head = {
        ...baseFixture(),
        'variables.css': `@layer eds-tokens {
  :root {
    --eds-only-in-the-bundle: 1px;
  }
}`,
      }
      const result = run(baseFixture(), head)
      expect(result.stdout).toContain('and no value changed.')
    })
  })

  describe('--append-to', () => {
    const root = tempRoot()
    const body = path.join(root, 'pr-body.md')
    fs.writeFileSync(body, 'Static paragraph.\n')
    const head = baseFixture()
    head['font/default.css'] = `:root {
  --eds-weight-normal: 400;
}`
    const result = run(baseFixture(), head, ['--append-to', body])

    it('appends the summary after a blank line', () => {
      const written = fs.readFileSync(body, 'utf-8')
      expect(written).toBe(`Static paragraph.\n\n${result.stdout}`)
    })

    it('still prints the summary for the Actions log', () => {
      expect(result.stdout).toContain('**1 name removed.**')
    })
  })

  describe('--append-to with more added names than the PR body has room for', () => {
    const root = tempRoot()
    const body = path.join(root, 'pr-body.md')
    fs.writeFileSync(body, 'Static paragraph.\n')
    // About 90,000 characters of list, above the 65,536 the action keeps
    const addedNames = Array.from(
      { length: 3000 },
      (_, i) => `  --eds-added-name-${String(i).padStart(4, '0')}: 1px;`,
    )
    const head = baseFixture()
    head['font/default.css'] = `:root {
  --eds-weight-normal: 400;
  --eds-weight-lighter: 300;
${addedNames.join('\n')}
}`
    const result = run(baseFixture(), head, ['--append-to', body])
    const written = fs.readFileSync(body, 'utf-8')

    it('gives the count per layer directory in the body, without the list', () => {
      expect(written.length).toBeLessThanOrEqual(65_536)
      expect(written).toContain(
        '3000 names added (font/ 3000). The list does not fit in the PR body',
      )
      expect(written).not.toContain('<details>')
      expect(written).not.toContain('--eds-added-name-0000')
    })

    it('keeps the rest of the summary in the body', () => {
      expect(written).toContain('Static paragraph.\n\n### `--eds-*` names')
      expect(written).toContain('No `--eds-*` name was removed.')
    })

    it('still prints the full list for the Actions log', () => {
      expect(result.stdout).toContain('<summary>3000 names added')
      expect(result.stdout).toContain('--eds-added-name-2999')
    })
  })

  describe('missing inputs', () => {
    it('fails without --base', () => {
      const result = spawn([])
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('missing --base')
    })

    it('fails with a readable message on a base it cannot read', () => {
      const result = spawn(['--base', 'src/tokens/does-not-exist'])
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('cannot read src/tokens/does-not-exist')
    })

    it('fails on a base with no CSS files', () => {
      const root = tempRoot()
      fs.mkdirSync(path.join(root, 'empty'))
      const result = spawn(['--base', path.join(root, 'empty')])
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('no CSS files found')
    })
  })

  describe('the committed export', () => {
    it('compared with itself has no changes', () => {
      const result = spawn(['--base', 'src/tokens/css'])
      expect(result.status).toBe(0)
      expect(result.stdout).toContain(
        'No `--eds-*` name was added or removed, and no value changed.',
      )
    })
  })
})
