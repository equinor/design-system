import { spawnSync } from 'node:child_process'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import {
  CONVERT_TO_REM,
  KEEP_PX,
  REM_BASE_PX,
  convertPxToRem,
  lengthInPx,
  pxDeclarations,
  pxToRem,
} from '../../scripts/px-to-rem.mjs'

/**
 * Covers the px-to-rem step of generate-css-bundle.mjs (#5685, ADR-0031).
 *
 * The Tokens Studio export gives spacing and font sizes in px, and the bundle
 * gives the spacing primitives and the type-scale font sizes in rem, with a
 * base of 16px. Line heights and corner radii alias the spacing primitives, so
 * they come out in rem without a rule of their own, which is checked here on
 * the resolved values. The shadow lengths and the pill radius stay px.
 *
 * The step converts in memory, like the font fallback (#5701), so the export
 * files and the TypeScript modules keep px. That split is asserted from both
 * ends, as in font-fallback.test.ts.
 *
 * The names are read from the bundle rather than listed, so a token added
 * upstream is covered without touching this file. A few conversions are
 * listed as well, so a broken rule cannot pass by matching nothing.
 */

const dir = path.dirname(fileURLToPath(import.meta.url))
const packageRoot = path.resolve(dir, '../..')
const cssDir = path.join(packageRoot, 'src/tokens/css')
const bundlePath = path.join(cssDir, 'variables.css')
const read = (file: string) =>
  fs
    .readFileSync(path.resolve(dir, file), 'utf-8')
    .replace(/\/\*[\s\S]*?\*\//g, '')

const bundle = read('../tokens/css/variables.css')
const exportedPrimitives = read('../tokens/css/primitives/default.css')
const exportedTs = read('../tokens/ts/light-comfortable.ts')

/** Every `--name: value;` declaration in a stylesheet, last one winning. */
function declarations(css: string) {
  return new Map(
    [...css.matchAll(/(--[\w-]+)\s*:\s*([^;{}]*);/g)].map((match) => [
      match[1],
      match[2].trim(),
    ]),
  )
}

/** Every block whose selector list names `selector`, merged in source order. */
function declarationsOf(selector: string) {
  const merged = new Map<string, string>()
  for (const [, selectors, body] of bundle.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    if (!selectors.split(',').some((part) => part.trim() === selector)) continue
    for (const [name, value] of declarations(body)) merged.set(name, value)
  }
  return merged
}

/** Substitute `var()` references until the value is literal. */
function resolve(
  name: string,
  declared: Map<string, string>,
  seen = new Set<string>(),
): string {
  const value = declared.get(name)
  expect(value, `${name} is not declared in the bundle`).toBeDefined()
  expect(seen.has(name), `circular var() chain at ${name}`).toBe(false)
  return (value as string).replace(
    /var\(\s*(--[\w-]+)\s*\)/g,
    (_, reference: string) =>
      resolve(reference, declared, new Set([...seen, name])),
  )
}

const matchesAny = (patterns: RegExp[], name: string) =>
  patterns.some((pattern) => pattern.test(name))

const bundled = declarations(bundle)
const converted = [...bundled.keys()].filter((name) =>
  matchesAny(CONVERT_TO_REM, name),
)

// What an element sees at each density: everything declared at `:root`, with
// the density block on top. Comfortable is the density at `:root`.
const root = declarationsOf(':root')
const scopes = Object.fromEntries(
  (['compact', 'comfortable', 'relaxed'] as const).map((density) => [
    density,
    density === 'comfortable'
      ? root
      : new Map([...root, ...declarationsOf(`[data-density="${density}"]`)]),
  ]),
)

// The semantic lengths components use: spacing, the corner radii, and the
// font size and line height of every typography role
const semanticLengths = [...declarationsOf('[data-density]').keys()].filter(
  (name) =>
    /^--eds-(spacing|corner-radius)-/.test(name) ||
    /^--eds-typography-.+-(font-size|line-height)$/.test(name),
)

describe('rem in the committed bundle', () => {
  it('keeps px only where KEEP_PX lists the name', () => {
    const names = pxDeclarations(bundle).map((declaration) =>
      declaration.slice(0, declaration.indexOf(':')),
    )
    expect(names.length).toBeGreaterThan(0)
    expect(names.filter((name) => !matchesAny(KEEP_PX, name))).toEqual([])
  })

  it('keeps the shadow lengths and the pill radius in px', () => {
    expect(bundled.get('--eds-density-corner-radius-pill')).toBe('9999px')
    expect(bundled.get('--eds-shadow-high-ambient-y')).toBe('12px')
    expect(bundled.get('--eds-shadow-low-key-x')).toBe('0px')
  })

  it.each([
    ['--eds-primitives-spacing-0', '0rem'],
    ['--eds-primitives-spacing-6', '0.0625rem'],
    ['--eds-primitives-spacing-19', '0.1875rem'],
    ['--eds-primitives-spacing-125', '1.25rem'],
    ['--eds-primitives-spacing-2200', '22rem'],
    ['--eds-primitives-type-scale-inter-400-font-size', '0.875rem'],
    ['--eds-primitives-type-scale-inter-1100-font-size', '2.3125rem'],
    ['--eds-primitives-type-scale-equinor-600-font-size', '1.3125rem'],
  ])('writes %s as %s', (name, rem) => {
    expect(bundled.get(name)).toBe(rem)
  })

  it('converts every spacing primitive and type-scale font size in the export', () => {
    const exported = [...declarations(exportedPrimitives)].filter(([name]) =>
      matchesAny(CONVERT_TO_REM, name),
    )
    // 43 spacing primitives and 22 font sizes when #5685 was decided
    expect(exported.length).toBeGreaterThanOrEqual(65)
    expect(converted).toHaveLength(exported.length)
    for (const [name, value] of exported) {
      const px = Number(value.replace(/px$/, ''))
      expect(bundled.get(name), name).toBe(`${px / REM_BASE_PX}rem`)
    }
  })

  it.each(Object.entries(scopes))(
    'resolves every spacing, corner radius, font size and line height to rem at %s, apart from the pill radius',
    (_, scope) => {
      expect(semanticLengths.length).toBeGreaterThan(0)
      for (const name of semanticLengths) {
        const value = resolve(name, scope)
        if (name === '--eds-corner-radius-pill') {
          expect(value).toBe('9999px')
          continue
        }
        expect(value, name).not.toMatch(/\dpx\b/)
        expect(value, name).toMatch(/\drem\b/)
      }
    },
  )
})

describe('the exports the conversion must stay out of', () => {
  it('leaves the CSS export file in px', () => {
    const exported = declarations(exportedPrimitives)
    expect(exported.get('--eds-primitives-spacing-125')).toBe('20px')
    expect(
      exported.get('--eds-primitives-type-scale-inter-400-font-size'),
    ).toBe('14px')
  })

  it('leaves the TypeScript export as unitless px numbers, for React Native', () => {
    expect(exportedTs).toMatch(/\n {4}md: 16,/)
    expect(exportedTs).not.toMatch(/\drem\b/)
  })
})

describe('convertPxToRem', () => {
  it('converts the spacing primitives and the type-scale font sizes', () => {
    const { css, converted: count } = convertPxToRem(
      ':root {\n  --eds-primitives-spacing-125: 20px;\n  --eds-primitives-type-scale-inter-400-font-size: 14px;\n}',
    )
    expect(css).toBe(
      ':root {\n  --eds-primitives-spacing-125: 1.25rem;\n  --eds-primitives-type-scale-inter-400-font-size: 0.875rem;\n}',
    )
    expect(count).toBe(2)
  })

  it('writes 0px as 0rem, so calc() can still add it to a length', () => {
    expect(
      convertPxToRem(':root { --eds-primitives-spacing-0: 0px; }').css,
    ).toBe(':root { --eds-primitives-spacing-0: 0rem; }')
  })

  it('leaves the shadow lengths and the pill radius in px', () => {
    const css =
      ':root {\n  --eds-shadow-high-key-blur: 12px;\n  --eds-shadow-low-ambient-x: 0px;\n  --eds-density-corner-radius-pill: 9999px;\n}'
    expect(convertPxToRem(css)).toEqual({ css, converted: 0 })
  })

  it('leaves aliases and values already in rem alone', () => {
    const css =
      ':root {\n  --eds-density-spacing-md: var(--eds-primitives-spacing-100);\n  --eds-primitives-spacing-100: 1rem;\n}'
    expect(convertPxToRem(css)).toEqual({ css, converted: 0 })
  })

  it('ignores px in a comment', () => {
    const css = '/* 16px base */\n:root { --eds-x: 1rem; }'
    expect(convertPxToRem(css).css).toBe(css)
  })

  it('fails on a px value on neither list, and names the declaration', () => {
    expect(() =>
      convertPxToRem(
        ':root {\n  --eds-primitives-spacing-100: 16px;\n  --eds-primitives-size-100: 16px;\n}',
      ),
    ).toThrow(
      /neither converted to rem nor kept in px: --eds-primitives-size-100: 16px\./,
    )
  })

  it('fails on a px value in a property that is not a custom property', () => {
    expect(() => convertPxToRem(':root { border-width: 1px; }')).toThrow(
      /border-width: 1px/,
    )
  })

  it('fails rather than round a value that needs more than four decimals', () => {
    expect(() =>
      convertPxToRem(':root { --eds-primitives-spacing-3: 0.5px; }'),
    ).toThrow(/--eds-primitives-spacing-3: 0\.5px needs more than 4 decimals/)
  })

  it('fails on a value it cannot convert as a single length', () => {
    expect(() =>
      convertPxToRem(':root { --eds-primitives-spacing-9: calc(1px + 1px); }'),
    ).toThrow(/is not a single px length/)
  })

  it('lists every problem in one error', () => {
    expect(() =>
      convertPxToRem(
        ':root {\n  --eds-primitives-spacing-3: 0.5px;\n  --eds-new-a: 1px;\n  --eds-new-b: 2px;\n}',
      ),
    ).toThrow(/0\.5px needs[\s\S]*--eds-new-a: 1px; --eds-new-b: 2px/)
  })
})

describe('pxToRem and lengthInPx', () => {
  it.each([
    [0, '0'],
    [1, '0.0625'],
    [3, '0.1875'],
    [37, '2.3125'],
    [352, '22'],
    [-4, '-0.25'],
  ])('writes %spx as %srem', (px, rem) => {
    expect(pxToRem(px)).toBe(rem)
  })

  it('returns null for a value that would need rounding', () => {
    expect(pxToRem(0.5)).toBeNull()
    expect(pxToRem(0.1)).toBeNull()
  })

  it.each([
    ['1.25rem', 20],
    ['0.0625rem', 1],
    ['20px', 20],
    ['0rem', 0],
    ['0', 0],
    [' 0 ', 0],
    ['0.0', 0],
  ])('reads %s as %spx', (value, px) => {
    expect(lengthInPx(value)).toBe(px)
  })

  it('returns null for anything but a single length', () => {
    expect(lengthInPx('var(--eds-primitives-spacing-6)')).toBeNull()
    expect(lengthInPx('calc(1rem + 1px)')).toBeNull()
    expect(lengthInPx('16')).toBeNull()
    expect(lengthInPx('')).toBeNull()
    expect(lengthInPx(undefined)).toBeNull()
  })
})

describe('generate-css-bundle.mjs', () => {
  const script = path.join(packageRoot, 'scripts/generate-css-bundle.mjs')

  /** A copy of the committed export, without the bundle, plus `extra` files */
  function exportCopy(extra: Record<string, string> = {}) {
    const copy = fs.mkdtempSync(path.join(os.tmpdir(), 'eds-rem-'))
    fs.cpSync(cssDir, copy, {
      recursive: true,
      filter: (source) => path.resolve(source) !== path.resolve(bundlePath),
    })
    for (const [file, css] of Object.entries(extra)) {
      fs.mkdirSync(path.dirname(path.join(copy, file)), { recursive: true })
      fs.writeFileSync(path.join(copy, file), css)
    }
    return copy
  }

  const bundleFrom = (copy: string) =>
    spawnSync(
      process.execPath,
      [script, '--css', copy, '--out', path.join(copy, 'variables.css')],
      { encoding: 'utf-8' },
    )

  it('writes the committed bundle from the committed export', () => {
    const copy = exportCopy()
    const result = bundleFrom(copy)
    expect(result.status, result.stderr).toBe(0)
    expect(result.stdout).toMatch(/\d+ px values converted to rem/)
    expect(fs.readFileSync(path.join(copy, 'variables.css'), 'utf-8')).toBe(
      fs.readFileSync(bundlePath, 'utf-8'),
    )
  })

  it('fails the run and names a px value on neither list', () => {
    const copy = exportCopy({
      'added/default.css': ':root {\n  --eds-primitives-size-100: 16px;\n}\n',
    })
    const result = bundleFrom(copy)
    expect(result.status).not.toBe(0)
    expect(result.stderr).toContain('--eds-primitives-size-100: 16px')
    expect(fs.existsSync(path.join(copy, 'variables.css'))).toBe(false)
  })
})
