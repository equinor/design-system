import { spawnSync } from 'node:child_process'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, beforeEach, afterEach } from 'vitest'

/**
 * Guards `scripts/assert-code-syntax.mjs` (#5326). Every token the CSS
 * export ships carries `codeSyntax.WEB` with the custom property the
 * export emits for it, so Figma Dev Mode shows a value a developer can
 * copy. The check only earns its place in the release workflow if it
 * fails on each shape below and lets the committed token sets through.
 */

const packageRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
)
const scriptPath = path.join(packageRoot, 'scripts/assert-code-syntax.mjs')

type Tree = { [key: string]: Tree | Token }
type Token = { $value: unknown; $type: string; $extensions?: unknown }

let dir: string

/** A token with the given code syntax; `undefined` leaves it out. */
const token = (
  codeSyntax?: Record<string, unknown>,
  $type = 'color',
): Token => ({
  $value: '#ffffff',
  $type,
  ...(codeSyntax && { $extensions: { 'com.figma': { codeSyntax } } }),
})

const writeSet = (set: string, tree: Tree) => {
  const file = path.join(dir, 'raw', `${set}.json`)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, JSON.stringify(tree, null, 2))
}

const writeCss = (file: string, names: string[]) => {
  const target = path.join(dir, 'css', file)
  fs.mkdirSync(path.dirname(target), { recursive: true })
  fs.writeFileSync(
    target,
    `:root {\n${names.map((name) => `  ${name}: #ffffff;`).join('\n')}\n}\n`,
  )
}

const run = (raw = path.join(dir, 'raw'), css = path.join(dir, 'css')) =>
  spawnSync(process.execPath, [scriptPath, '--raw', raw, '--css', css], {
    encoding: 'utf8',
  })

/** One shipped token, correct, and the project files Studio writes. */
const cleanFixture = () => {
  writeSet('semantic', {
    background: {
      canvas: token({ WEB: 'var(--eds-background-canvas)' }),
    },
  })
  writeSet('$metadata', { tokenSetOrder: ['semantic'] } as unknown as Tree)
  writeSet('$themes', [] as unknown as Tree)
  writeCss('semantic/default.css', ['--eds-background-canvas'])
}

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'eds-code-syntax-'))
})

afterEach(() => {
  fs.rmSync(dir, { recursive: true, force: true })
})

describe('assert-code-syntax', () => {
  describe('passing exports', () => {
    it('passes on the committed raw sets and CSS export', () => {
      const result = run(
        path.join(packageRoot, 'src/tokens/raw'),
        path.join(packageRoot, 'src/tokens/css'),
      )
      expect(result.stderr).toBe('')
      expect(result.status).toBe(0)
      expect(result.stdout).toContain('every one carries the matching WEB')
    })

    it('passes when every shipped token carries its derived value', () => {
      cleanFixture()
      const result = run()
      expect(result.status).toBe(0)
      expect(result.stdout).toContain('1 tokens own the 1 custom properties')
    })

    it('skips the variables.css bundle', () => {
      cleanFixture()
      writeCss('variables.css', ['--eds-background-canvas', '--eds-only-here'])
      expect(run().status).toBe(0)
    })

    it('reads the last declaration in a block without a semicolon', () => {
      cleanFixture()
      fs.writeFileSync(
        path.join(dir, 'css', 'semantic/default.css'),
        ':root {\n  --eds-background-canvas: #ffffff\n}\n',
      )
      expect(run().status).toBe(0)
    })

    it('needs no code syntax on a token the export does not ship', () => {
      cleanFixture()
      // The palette maths that strip-internal-token-sets.mjs removes
      writeSet('input/palette', { input: { hue: token() } })
      expect(run().status).toBe(0)
    })

    it('lowercases the path and joins it with dashes', () => {
      writeSet('semantic/default', {
        Spacing: {
          'Inline-MD': token({ WEB: 'var(--eds-spacing-inline-md)' }),
        },
      })
      writeCss('semantic/default.css', ['--eds-spacing-inline-md'])
      expect(run().status).toBe(0)
    })
  })

  describe('missing code syntax', () => {
    it('fails and names the set, the token and the expected value', () => {
      cleanFixture()
      writeSet('semantic', {
        background: {
          canvas: token({ WEB: 'var(--eds-background-canvas)' }),
          surface: token(),
        },
      })
      writeCss('semantic/default.css', [
        '--eds-background-canvas',
        '--eds-background-surface',
      ])
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('Missing code syntax (1)')
      expect(result.stderr).toContain(
        'semantic: background.surface: expected "var(--eds-background-surface)", found no WEB value',
      )
      expect(result.stderr).not.toContain('Hand-authored')
    })

    it('treats an empty value as missing', () => {
      cleanFixture()
      writeSet('semantic', {
        background: { canvas: token({ WEB: '  ' }) },
      })
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('Missing code syntax (1)')
    })
  })

  describe('a value that differs from the derived name', () => {
    it('is reported in its own category and fails', () => {
      cleanFixture()
      writeSet('semantic', {
        background: { canvas: token({ WEB: 'var(--eds-bg-canvas)' }) },
      })
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(
        'Hand-authored value that differs from the CSS name, needs a decision (1)',
      )
      expect(result.stderr).toContain(
        'semantic: background.canvas: expected "var(--eds-background-canvas)", found "var(--eds-bg-canvas)"',
      )
      expect(result.stderr).not.toContain('Missing code syntax')
    })
  })

  describe('a stray key in the wrong case', () => {
    it.each(['Web', 'web'])(
      'fails on %s, even next to a correct WEB',
      (key) => {
        cleanFixture()
        writeSet('semantic', {
          background: {
            canvas: token({
              WEB: 'var(--eds-background-canvas)',
              [key]: 'var(--eds-background-canvas)',
            }),
          },
        })
        const result = run()
        expect(result.status).toBe(1)
        expect(result.stderr).toContain('Stray key in the wrong case')
        expect(result.stderr).toContain(
          `semantic: background.canvas: expected the key "WEB", found the key "${key}"`,
        )
      },
    )

    it('reports a token whose only key is Web as missing too', () => {
      cleanFixture()
      writeSet('semantic', {
        background: {
          canvas: token({ Web: 'var(--eds-background-canvas)' }),
        },
      })
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(
        'Stray key in the wrong case, which Tokens Studio ignores without an error (1)',
      )
      expect(result.stderr).toContain('Missing code syntax (1)')
    })

    it('ignores the other Figma platforms', () => {
      cleanFixture()
      writeSet('semantic', {
        background: {
          canvas: token({
            WEB: 'var(--eds-background-canvas)',
            ANDROID: 'EdsTheme.background.canvas',
            iOS: 'Eds.background.canvas',
          }),
        },
      })
      expect(run().status).toBe(0)
    })
  })

  describe('an orphan custom property', () => {
    it('fails, names the property and where it is declared, and stops', () => {
      cleanFixture()
      writeSet('semantic', {
        background: { canvas: token(), surface: token() },
      })
      writeCss('semantic/default.css', [
        '--eds-background-canvas',
        '--eds-bg-surface',
      ])
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('1 custom property in')
      expect(result.stderr).toContain(
        '--eds-bg-surface (declared at semantic/default.css:3)',
      )
      expect(result.stderr).toContain(
        'the naming in the CSS export has changed',
      )
      // The derived names cannot be trusted, so nothing else is reported
      expect(result.stderr).not.toContain('Missing code syntax')
    })

    it('fails when the export prefix changes', () => {
      cleanFixture()
      writeCss('semantic/default.css', ['--ds-background-canvas'])
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('--ds-background-canvas')
    })
  })

  describe('tokens with the same name in several mode sets', () => {
    it('pass when they carry the same derived value', () => {
      for (const scheme of ['light', 'dark'])
        writeSet(`scheme/${scheme}`, {
          accent: { fill: token({ WEB: 'var(--eds-accent-fill)' }) },
        })
      writeCss('color-scheme/light.css', ['--eds-accent-fill'])
      writeCss('color-scheme/dark.css', ['--eds-accent-fill'])
      expect(run().status).toBe(0)
    })

    it('fail once, in the set that differs, when their values disagree', () => {
      writeSet('scheme/light', {
        accent: { fill: token({ WEB: 'var(--eds-accent-fill)' }) },
      })
      writeSet('scheme/dark', {
        accent: { fill: token({ WEB: 'var(--eds-accent-fill-dark)' }) },
      })
      writeCss('color-scheme/light.css', ['--eds-accent-fill'])
      writeCss('color-scheme/dark.css', ['--eds-accent-fill'])
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('1 problem(s)')
      expect(result.stderr).toContain(
        'scheme/dark: accent.fill: expected "var(--eds-accent-fill)", found "var(--eds-accent-fill-dark)"',
      )
    })

    it('report a missing value in one mode set as missing', () => {
      writeSet('density/comfortable', {
        density: { gap: token({ WEB: 'var(--eds-density-gap)' }, 'number') },
      })
      writeSet('density/compact', {
        density: { gap: token(undefined, 'number') },
      })
      writeCss('density/comfortable.css', ['--eds-density-gap'])
      writeCss('density/compact.css', ['--eds-density-gap'])
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(
        'density/compact: density.gap: expected "var(--eds-density-gap)"',
      )
    })
  })

  describe('the elevation exemption', () => {
    /** The elevation tokens as the committed sets hold them. */
    const writeElevation = (codeSyntax?: (name: string) => string) => {
      const web = (name: string) =>
        token(codeSyntax && { WEB: codeSyntax(name) })
      const parts = (level: string, layer: string) =>
        Object.fromEntries(
          ['x', 'y', 'blur', 'spread', 'color'].map((part) => [
            part,
            web(`--eds-shadow-${level}-${layer}-${part}`),
          ]),
        )
      writeSet('elevation/default', {
        shadow: Object.fromEntries(
          ['low', 'high'].map((level) => [
            level,
            { key: parts(level, 'key'), ambient: parts(level, 'ambient') },
          ]),
        ),
      })
      for (const scheme of ['light', 'dark'])
        writeSet(`scheme/${scheme}`, {
          elevation: {
            key: web('--eds-elevation-key'),
            ambient: web('--eds-elevation-ambient'),
          },
        })
      writeSet('semantic/default', {
        elevation: {
          low: web('--eds-elevation-low'),
          high: web('--eds-elevation-high'),
        },
      })
      writeCss(
        'elevation/default.css',
        ['low', 'high'].flatMap((level) =>
          ['key', 'ambient'].flatMap((layer) =>
            ['x', 'y', 'blur', 'spread', 'color'].map(
              (part) => `--eds-shadow-${level}-${layer}-${part}`,
            ),
          ),
        ),
      )
      writeCss('color-scheme/light.css', [
        '--eds-elevation-key',
        '--eds-elevation-ambient',
      ])
      writeCss('color-scheme/dark.css', [
        '--eds-elevation-key',
        '--eds-elevation-ambient',
      ])
      writeCss('semantic/default.css', [
        '--eds-elevation-low',
        '--eds-elevation-high',
      ])
    }

    it('passes the 26 elevation tokens without code syntax', () => {
      writeElevation()
      const result = run()
      expect(result.stderr).toBe('')
      expect(result.status).toBe(0)
      expect(result.stdout).toContain('26 exempt elevation token(s)')
    })

    it('passes them with the derived code syntax, and warns that the exemption is unused', () => {
      writeElevation((name) => `var(${name})`)
      const result = run()
      expect(result.status).toBe(0)
      expect(result.stderr).toContain('can be removed from EXEMPT')
    })

    it('still checks a value an exempt token carries', () => {
      writeElevation()
      writeSet('semantic/default', {
        elevation: {
          low: token({ WEB: 'var(--eds-elevation-lo)' }),
          high: token(),
        },
      })
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(
        'semantic/default: elevation.low: expected "var(--eds-elevation-low)", found "var(--eds-elevation-lo)"',
      )
    })

    it.each([
      ['shadow.medium.key.x', '--eds-shadow-medium-key-x'],
      ['elevation.medium', '--eds-elevation-medium'],
      ['elevation.key-strong', '--eds-elevation-key-strong'],
    ])('fails a new token outside it: %s', (dottedPath, cssName) => {
      writeElevation()
      const tree = dottedPath
        .split('.')
        .reduceRight<Tree | Token>(
          (child, segment) => ({ [segment]: child }),
          token(),
        ) as Tree
      writeSet('extra/default', tree)
      writeCss('extra/default.css', [cssName])
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(
        `extra/default: ${dottedPath}: expected "var(${cssName})", found no WEB value`,
      )
    })
  })

  describe('a token the export does not ship', () => {
    it('fails when it carries code syntax for a property nobody declares', () => {
      cleanFixture()
      writeSet('input/palette', {
        input: { hue: token({ WEB: 'var(--eds-input-hue)' }) },
      })
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(
        'Code syntax on a token the CSS export does not ship (1)',
      )
      expect(result.stderr).toContain(
        'input/palette: input.hue: expected no code syntax, found "var(--eds-input-hue)", but the CSS export declares no --eds-input-hue',
      )
    })
  })

  describe('reporting', () => {
    it('collects every problem before failing', () => {
      cleanFixture()
      writeSet('semantic', {
        background: {
          canvas: token(),
          surface: token({ WEB: 'var(--eds-surface)' }),
          dialog: token({
            WEB: 'var(--eds-background-dialog)',
            Web: 'var(--eds-background-dialog)',
          }),
        },
      })
      writeCss('semantic/default.css', [
        '--eds-background-canvas',
        '--eds-background-surface',
        '--eds-background-dialog',
      ])
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('3 problem(s)')
      expect(result.stderr).toContain('Missing code syntax (1)')
      expect(result.stderr).toContain('Hand-authored value')
      expect(result.stderr).toContain(
        'Stray key in the wrong case, which Tokens Studio ignores without an error (1)',
      )
    })

    it('fails when there are no CSS files', () => {
      writeSet('semantic', { background: { canvas: token() } })
      fs.mkdirSync(path.join(dir, 'css'))
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('no CSS files found')
    })

    it('fails when there are no token sets', () => {
      writeCss('semantic/default.css', ['--eds-background-canvas'])
      fs.mkdirSync(path.join(dir, 'raw'))
      const result = run()
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('no token sets found')
    })
  })
})
