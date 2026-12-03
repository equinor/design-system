import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { theme as darkCompact } from '@equinor/eds-tokens/next/ts/dark-compact'
import { theme as lightComfortable } from '@equinor/eds-tokens/next/ts/light-comfortable'
import { theme as lightRelaxed } from '@equinor/eds-tokens/next/ts/light-relaxed'
import { buildTokenPaths, cssSegment, tokenPath } from '../src/core/token-paths'

const CSS_EXPORT = fileURLToPath(
  new URL('../../../packages/eds-tokens/src/tokens/css', import.meta.url),
)

function cssFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? cssFiles(join(dir, entry.name))
      : entry.name.endsWith('.css')
        ? [join(dir, entry.name)]
        : [],
  )
}

const paths = buildTokenPaths(lightComfortable)

describe('cssSegment', () => {
  it.each([
    ['xs', 'xs'],
    ['twoXs', '2xs'],
    ['threeXl', '3xl'],
    ['onEmphasis', 'on-emphasis'],
    ['nonInteractive', 'non-interactive'],
    ['roundedOuter', 'rounded-outer'],
    ['fontSize', 'font-size'],
    ['1', '1'],
  ])('spells %s as %s', (key, css) => {
    expect(cssSegment(key)).toBe(css)
  })
})

describe('buildTokenPaths', () => {
  it('gives every token a name of its own', () => {
    // buildTokenPaths throws when two tokens share a CSS name.
    expect(paths.size).toBeGreaterThan(300)
  })

  it('gives the same paths for every scheme and density', () => {
    expect([...buildTokenPaths(darkCompact)]).toEqual([...paths])
    expect([...buildTokenPaths(lightRelaxed)]).toEqual([...paths])
  })

  it('names each token the way the CSS export does', () => {
    const css = new Set(
      cssFiles(CSS_EXPORT).flatMap((file) =>
        [...readFileSync(file, 'utf8').matchAll(/(--eds-[a-z0-9-]+)\s*:/g)].map(
          (match) => match[1],
        ),
      ),
    )
    // A shadow is one value in CSS and a string plus a list of layers in
    // TypeScript. Figma sets shadows with effect styles, not variables.
    const missing = [...paths.keys()]
      .filter((name) => !name.startsWith('elevation-'))
      .filter((name) => !css.has(`--eds-${name}`))
    expect(missing).toEqual([])
  })

  it('writes numeric keys with brackets', () => {
    expect(paths.get('dataviz-cat-1-3')).toBeUndefined()
    expect(paths.get('data-visualization-cat-1-3')).toBe(
      'theme.dataVisualization.cat[1][3]',
    )
  })
})

describe('tokenPath', () => {
  // Bound on the Beta Button and Text Field in Core Components.
  it.each([
    [
      'background/interactive/accent/emphasis/default',
      'theme.background.interactive.accent.emphasis.default',
    ],
    ['text/on-emphasis/accent', 'theme.text.onEmphasis.accent'],
    ['spacing/3xs', 'theme.spacing.threeXs'],
    ['corner-radius/rounded-outer', 'theme.cornerRadius.roundedOuter'],
    ['typography/label/md/font-size', 'theme.typography.label.md.fontSize'],
    ['font-weight/medium', 'theme.fontWeight.medium'],
    ['font-family/ui', 'theme.fontFamily.ui'],
    [
      'background/non-interactive/danger/muted',
      'theme.background.nonInteractive.danger.muted',
    ],
  ])('finds %s by its WEB code syntax', (name, expected) => {
    const web = `var(--eds-${name.split('/').join('-')})`
    expect(tokenPath(paths, { name: 'renamed in Figma', web })).toBe(expected)
  })

  it('uses the iOS code syntax first, also for a token newer than the table', () => {
    expect(
      tokenPath(paths, {
        name: 'spacing/10xl',
        web: 'var(--eds-spacing-10xl)',
        ios: 'theme.spacing.tenXl',
      }),
    ).toBe('theme.spacing.tenXl')
    expect(
      tokenPath(paths, {
        name: 'data-visualization/cat/1/3',
        ios: 'theme.dataVisualization.cat[1][3]',
      }),
    ).toBe('theme.dataVisualization.cat[1][3]')
  })

  it('ignores an iOS value that is not a theme path', () => {
    expect(
      tokenPath(paths, {
        name: 'spacing/xs',
        web: 'var(--eds-spacing-xs)',
        ios: 'Spacing.xs',
      }),
    ).toBe('theme.spacing.xs')
  })

  it('falls back to the variable name when there is no code syntax', () => {
    expect(tokenPath(paths, { name: 'spacing/2xs' })).toBe(
      'theme.spacing.twoXs',
    )
  })

  it('accepts code syntax without var()', () => {
    expect(tokenPath(paths, { name: 'x', web: '--eds-spacing-md' })).toBe(
      'theme.spacing.md',
    )
  })

  it('finds nothing for a variable outside the published tokens', () => {
    expect(tokenPath(paths, { name: 'Selectable/Icon size' })).toBeUndefined()
    expect(
      tokenPath(paths, {
        name: 'Generic/Space',
        web: 'var(--eds-generic-space)',
      }),
    ).toBeUndefined()
  })
})
