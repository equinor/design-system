import * as fs from 'node:fs'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'

/**
 * Regression test for #5226 and #5247.
 *
 * A CSS custom property resolves its var() references on the element that
 * declares it, and descendants inherit the result. A token that refers to
 * something a subtree can change must therefore be declared again on every
 * element that changes it, or the subtree inherits the value resolved at the
 * root. `--eds-spacing-md` stayed 16px inside `data-density="compact"` for
 * exactly this reason. For the committed bundle that means:
 *
 * - a block that refers to a colour-scheme alias must also match
 *   `[data-color-scheme]` (#5226), and that includes the elevation layer,
 *   whose shadow colour parts refer to `--eds-elevation-key` and
 *   `--eds-elevation-ambient`
 * - a block that refers to a density token must also match `[data-density]`,
 *   and the density base must also match `[data-density="comfortable"]`, so
 *   Comfortable can be asked for inside a Compact subtree (#5247)
 * - the density layer itself must not be widened any further, or every element
 *   with a colour scheme resets its subtree to Comfortable (#5239)
 * - light is declared at `:root` as well, and dark comes after it, so a page
 *   with no `data-color-scheme` is light and `<html data-color-scheme="dark">`
 *   still wins over `:root` at equal specificity (#5795)
 * - the `color-scheme` property is set on the same selectors as the light and
 *   dark values, and `data-color-scheme="auto"` gets a copy of the light
 *   values, then a copy of the dark values inside
 *   `@media (prefers-color-scheme: dark)`, both after the scheme files, so the
 *   copies win at equal specificity and the dark one wins when the system is
 *   dark
 *
 * The names are read from the bundle rather than listed here, so a token added
 * upstream is covered without touching this file. These are structural checks
 * on the committed artifact; widen-semantic-scope.mjs and the assertions in
 * generate-css-bundle.mjs guard the generate path.
 */

const bundle = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../tokens/css/variables.css',
)

/**
 * The components CSS entry, read from the neighbouring package so the two
 * order statements are checked against each other rather than each against
 * a literal. Pinning only this side would leave the invariant half guarded:
 * editing `index.css` alone is enough to reintroduce the inversion the
 * statement exists to prevent, and nothing in eds-core-react parses the
 * tokens bundle.
 */
const componentsEntry = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../../../eds-core-react/src/components/next/index.css',
)

type Block = {
  selectors: string[]
  declared: Map<string, string>
  /** Declarations of standard properties, such as `color-scheme` */
  properties: Map<string, string>
  referenced: Set<string>
}

/**
 * The bundle ships wrapped in `@layer eds-tokens`, opened by the layer order
 * statement (ADR-0028 point 6, #5423). Unwrap it before parsing: the block parser
 * below is flat, so the wrap would otherwise swallow the first rule into a
 * block whose selector is `@layer eds-tokens`. The structure is asserted in
 * its own test, so a bundle that lost the wrap fails loudly there instead of
 * silently parsing as something else.
 *
 * The order statement is pinned verbatim, including `eds-tokens-legacy`,
 * which this bundle never emits into. Layer order is fixed by first
 * declaration and an unnamed layer is appended last, so a statement that
 * disagrees with the one in `eds-core-react/src/components/next/index.css`
 * puts the legacy bundle on top in whichever app loads this file first.
 */
const LAYER_ORDER =
  '@layer eds-tokens-legacy, eds-tokens, eds-elements, eds-components;'
const LAYER_WRAP = /^\s*@layer [^;]+;\s*@layer eds-tokens \{([\s\S]*)\}\s*$/

const raw = fs.readFileSync(bundle, 'utf-8').replace(/\/\*[\s\S]*?\*\//g, '')
const layered = raw.match(LAYER_WRAP)?.[1] ?? raw

/**
 * The one at-rule inside the layer: the dark copy for
 * `data-color-scheme="auto"`. It is cut out and parsed on its own, so the
 * flat block parser below sees only plain rules.
 */
const AUTO_DARK_MEDIA =
  /@media\s*\(prefers-color-scheme:\s*dark\)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g
const media = [...layered.matchAll(AUTO_DARK_MEDIA)]
const css = layered.replace(AUTO_DARK_MEDIA, '')

const parseBlocks = (text: string): Block[] =>
  [...text.matchAll(/([^{}]+)\{([^}]*)\}/g)].map(([, selector, body]) => ({
    selectors: selector.split(',').map((part) => part.trim()),
    declared: new Map(
      [...body.matchAll(/(--[\w-]+)\s*:\s*([^;]*);/g)].map((match) => [
        match[1],
        match[2].trim(),
      ]),
    ),
    properties: new Map(
      body
        .split(';')
        .map((declaration) => declaration.trim())
        .filter((declaration) => /^[a-z][\w-]*\s*:/.test(declaration))
        .map((declaration) => {
          const colon = declaration.indexOf(':')
          return [
            declaration.slice(0, colon).trim(),
            declaration.slice(colon + 1).trim(),
          ]
        }),
    ),
    referenced: new Set(
      [...body.matchAll(/var\(\s*(--[\w-]+)/g)].map((match) => match[1]),
    ),
  }))

const blocks = parseBlocks(css)
const mediaBlocks = media.flatMap((match) => parseBlocks(match[1]))

// Blocks that declare scheme values. The rules that only set the
// `color-scheme` property use the same selectors and are left out.
const isSchemeBlock = (block: Block) =>
  block.declared.size > 0 &&
  block.selectors.some((selector) =>
    /^\[data-color-scheme="(light|dark)"\]$/.test(selector),
  )
const isAutoBlock = (block: Block) =>
  block.selectors.includes('[data-color-scheme="auto"]')
const isDensityBlock = (block: Block) =>
  [...block.declared.keys()].some((name) => name.startsWith('--eds-density-'))

const schemeBlocks = blocks.filter(isSchemeBlock)
const densityBlocks = blocks.filter(isDensityBlock)
const namesIn = (group: Block[]) =>
  new Set(group.flatMap((block) => [...block.declared.keys()]))
const schemeNames = namesIn(schemeBlocks)
const densityNames = namesIn(densityBlocks)

const referencesTo = (block: Block, names: Set<string>) =>
  [...block.referenced].filter((name) => names.has(name))
const refersTo = (block: Block, names: Set<string>) =>
  referencesTo(block, names).length > 0

describe('subtree scoping in the Tokens Studio CSS bundle', () => {
  it('opens with the layer order statement and wraps the rest in @layer eds-tokens', () => {
    expect(raw.trimStart().startsWith(LAYER_ORDER)).toBe(true)
    expect(raw).toMatch(LAYER_WRAP)
  })

  it('declares the same layer order as the components CSS entry', () => {
    const components = fs
      .readFileSync(componentsEntry, 'utf-8')
      .replace(/\/\*[\s\S]*?\*\//g, '')

    expect(components.match(/@layer [^{;]+;/)?.[0]).toBe(LAYER_ORDER)
  })

  it('has only flat rules inside the layer, apart from the dark copy for auto', () => {
    expect(media).toHaveLength(1)
    expect(css).not.toMatch(/@[\w-]+/)
  })

  it('has one block per colour scheme and one per density', () => {
    expect(schemeBlocks).toHaveLength(2)
    expect(densityBlocks.map((block) => block.selectors)).toEqual([
      [':root', '[data-density="comfortable"]'],
      ['[data-density="compact"]'],
      ['[data-density="relaxed"]'],
    ])
  })

  describe('colour scheme (#5226)', () => {
    const dependents = blocks.filter(
      (block) =>
        !isSchemeBlock(block) &&
        !isAutoBlock(block) &&
        refersTo(block, schemeNames),
    )

    it('has blocks that refer to the colour-scheme aliases', () => {
      expect(dependents.length).toBeGreaterThan(0)
    })

    it('declares every such block on [data-color-scheme] too', () => {
      for (const block of dependents) {
        expect(block.selectors).toContain('[data-color-scheme]')
      }
    })

    it('declares light at :root too, so a page with no attribute is light (#5795)', () => {
      expect(schemeBlocks.map((block) => block.selectors)).toEqual([
        [':root', '[data-color-scheme="light"]'],
        ['[data-color-scheme="dark"]'],
      ])
    })

    it('declares every light name for dark too, so dark replaces all of :root', () => {
      const [light, dark] = schemeBlocks
      expect([...dark.declared.keys()].sort()).toEqual(
        [...light.declared.keys()].sort(),
      )
    })
  })

  describe('the color-scheme property and the auto colour scheme', () => {
    const [light, dark] = schemeBlocks
    const propertyBlocks = blocks.filter((block) =>
      block.properties.has('color-scheme'),
    )
    const autoLight = blocks.find(isAutoBlock)
    const autoDark = mediaBlocks.find(isAutoBlock)

    it('sets color-scheme on the selectors of each scheme, light before dark', () => {
      expect(
        propertyBlocks.map((block) => [
          block.selectors,
          block.properties.get('color-scheme'),
        ]),
      ).toEqual([
        [[':root', '[data-color-scheme="light"]'], 'light'],
        [['[data-color-scheme="dark"]'], 'dark'],
        [['[data-color-scheme="auto"]'], 'light'],
      ])
    })

    it('sets color-scheme to dark on auto when the system is dark', () => {
      expect(
        mediaBlocks.map((block) => [
          block.selectors,
          block.properties.get('color-scheme'),
        ]),
      ).toEqual([[['[data-color-scheme="auto"]'], 'dark']])
    })

    it('gives auto the light values, and the dark values when the system is dark', () => {
      expect(autoLight?.declared).toEqual(light.declared)
      expect(autoDark?.declared).toEqual(dark.declared)
    })

    it('puts the rules after the scheme files and the dark copy last', () => {
      const position = (block: Block | undefined) =>
        blocks.indexOf(block as Block)
      for (const block of [...propertyBlocks, autoLight]) {
        expect(position(block)).toBeGreaterThan(position(dark))
      }
      expect(layered.indexOf('@media')).toBeGreaterThan(
        layered.indexOf('[data-color-scheme="auto"] {'),
      )
      expect(layered.slice(media[0].index ?? 0).trim()).toBe(media[0][0].trim())
    })
  })

  describe('density (#5247)', () => {
    const dependents = blocks.filter(
      (block) => !isDensityBlock(block) && refersTo(block, densityNames),
    )

    it('has blocks that refer to the density tokens', () => {
      expect(dependents.length).toBeGreaterThan(0)
    })

    it('declares every such block on [data-density] too', () => {
      for (const block of dependents) {
        expect(block.selectors).toContain('[data-density]')
      }
    })

    it('does not widen the density layer to [data-color-scheme] (#5239)', () => {
      for (const block of densityBlocks) {
        expect(block.selectors).not.toContain('[data-color-scheme]')
        expect(block.selectors).not.toContain('[data-density]')
      }
    })
  })

  describe('shadows in a colour-scheme subtree', () => {
    type Probe = { root?: boolean; attributes: Record<string, string> }

    const matches = (selector: string, element: Probe) => {
      if (selector === ':root') return element.root === true
      const attribute = selector.match(/^\[([\w-]+)(?:="([^"]*)")?\]$/)
      if (!attribute) throw new Error(`no matcher for the selector ${selector}`)
      const [, name, value] = attribute
      return value === undefined
        ? name in element.attributes
        : element.attributes[name] === value
    }

    /**
     * The custom properties of each element in a chain from the root down,
     * worked out as the browser does it for this bundle. Every block whose
     * selector matches the element applies in source order, because `:root`
     * and the attribute selectors have the same specificity. The var()
     * references in a declared value are replaced by the element's own
     * values, and a name the element does not declare is inherited from its
     * parent.
     */
    const resolve = (chain: Probe[], source: Block[]) => {
      let inherited = new Map<string, string>()
      return chain.map((element) => {
        const declared = new Map<string, string>()
        for (const block of source) {
          if (!block.selectors.some((selector) => matches(selector, element)))
            continue
          for (const [name, value] of block.declared) declared.set(name, value)
        }
        const computed = new Map<string, string>()
        const valueOf = (name: string, visiting: string[]): string => {
          const known = computed.get(name)
          if (known !== undefined) return known
          const value = declared.get(name)
          if (value === undefined) return inherited.get(name) ?? `unset ${name}`
          if (visiting.includes(name))
            throw new Error(`var() cycle: ${[...visiting, name].join(' > ')}`)
          const substituted = value.replace(
            /var\(\s*(--[\w-]+)\s*\)/g,
            (_, reference: string) => valueOf(reference, [...visiting, name]),
          )
          computed.set(name, substituted)
          return substituted
        }
        for (const name of declared.keys()) valueOf(name, [])
        inherited = new Map([...inherited, ...computed])
        return inherited
      })
    }

    // Light and dark give the shadow colours the same values today, which
    // hides the bug, so the test gives each scheme its own. This is the
    // bundle a release produces once dark has a shadow colour of its own.
    const SHADOW_COLOURS = {
      light: {
        '--eds-elevation-key': 'light-key',
        '--eds-elevation-ambient': 'light-ambient',
      },
      dark: {
        '--eds-elevation-key': 'dark-key',
        '--eds-elevation-ambient': 'dark-ambient',
      },
    }
    const schemeOf = (block: Block) =>
      (['light', 'dark'] as const).find((scheme) =>
        block.selectors.includes(`[data-color-scheme="${scheme}"]`),
      )
    const source = blocks.map((block) => {
      const scheme = isSchemeBlock(block) ? schemeOf(block) : undefined
      if (!scheme) return block
      return {
        ...block,
        declared: new Map([
          ...block.declared,
          ...Object.entries(SHADOW_COLOURS[scheme]),
        ]),
      }
    })

    const SHADOWS = ['--eds-elevation-low', '--eds-elevation-high']

    it('sets the shadow colours in both colour schemes', () => {
      for (const block of schemeBlocks) {
        for (const name of Object.keys(SHADOW_COLOURS.light)) {
          expect(block.declared.has(name), name).toBe(true)
        }
      }
    })

    it('gives a dark subtree of a light page the dark shadow colours', () => {
      const [page, panel, compact] = resolve(
        [
          { root: true, attributes: {} },
          { attributes: { 'data-color-scheme': 'dark' } },
          { attributes: { 'data-density': 'compact' } },
        ],
        source,
      )
      for (const name of SHADOWS) {
        const light = page.get(name) ?? ''
        expect(light, name).toMatch(/light-key.*light-ambient/)
        expect(panel.get(name), name).toBe(light.replaceAll('light-', 'dark-'))
        expect(compact.get(name), name).toBe(panel.get(name))
      }
    })

    it('gives a light subtree of a dark page the light shadow colours', () => {
      const [page, panel] = resolve(
        [
          { root: true, attributes: { 'data-color-scheme': 'dark' } },
          { attributes: { 'data-color-scheme': 'light' } },
        ],
        source,
      )
      for (const name of SHADOWS) {
        const dark = page.get(name) ?? ''
        expect(dark, name).toMatch(/dark-key.*dark-ambient/)
        expect(panel.get(name), name).toBe(dark.replaceAll('dark-', 'light-'))
      }
    })
  })
})
