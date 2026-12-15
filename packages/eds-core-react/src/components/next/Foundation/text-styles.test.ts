/// <reference types="node" />
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

// jsdom has no cascade layers or @scope, so these tests read the CSS as
// text. That a class wins over the element defaults in a browser is checked
// by tests/visual/TextStyles.next.spec.ts.

const read = (...path: string[]) =>
  readFileSync(join(__dirname, ...path), 'utf8')

const withoutComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

const textStyles = withoutComments(read('text-styles.css')).trim()
const tokenBundle = read(
  '../../../../../eds-tokens/src/tokens/css/variables.css',
)
const indexCss = read('../index.css')

const ROLES = {
  header: { family: 'header', weight: 'medium' },
  label: { family: 'ui', weight: 'normal' },
  body: { family: 'ui', weight: 'normal' },
} as const

type Role = keyof typeof ROLES

/** Every role and step that has a font size token in the beta bundle */
const stepsInBundle = [
  ...tokenBundle.matchAll(
    /--eds-typography-(header|label|body)-([a-z0-9]+)-font-size:/g,
  ),
]
  .map(([, role, step]) => `${role}-${step}`)
  .filter((name, index, all) => all.indexOf(name) === index)

/** The file is one layer block that contains plain rules and nothing else */
const layer = /^@layer ([a-z-]+) \{([\s\S]*)\}$/.exec(textStyles)
const layerBody = layer?.[2] ?? ''

const rules = [...layerBody.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(
  ([, selector, body]) => ({
    selector: selector.trim(),
    declarations: Object.fromEntries(
      body
        .split(';')
        .map((declaration) => declaration.trim())
        .filter(Boolean)
        .map((declaration) => {
          const colon = declaration.indexOf(':')
          return [
            declaration.slice(0, colon).trim(),
            declaration.slice(colon + 1).trim(),
          ]
        }),
    ),
  }),
)

describe('Text style classes', () => {
  describe('Coverage', () => {
    it('reads the steps of all three roles from the token bundle', () => {
      const roles = new Set(stepsInBundle.map((name) => name.split('-')[0]))
      expect([...roles].sort()).toEqual(['body', 'header', 'label'])
    })

    it('has one class for each step of each role in the token bundle', () => {
      const classes = rules.map((rule) => rule.selector)
      const expected = stepsInBundle.map((name) => `.eds-typography-${name}`)
      expect([...classes].sort()).toEqual([...expected].sort())
    })
  })

  describe('Declarations', () => {
    it.each(rules.map((rule) => [rule.selector, rule.declarations]))(
      '%s sets the family, size, line height and weight of its text style',
      (selector, declarations) => {
        const [, role, step] =
          /^\.eds-typography-(header|label|body)-([a-z0-9]+)$/.exec(
            selector as string,
          ) ?? []
        expect(role).toBeDefined()
        const { family, weight } = ROLES[role as Role]
        expect(declarations).toEqual({
          'font-family': `var(--eds-font-family-${family})`,
          'font-size': `var(--eds-typography-${role}-${step}-font-size)`,
          'font-weight': `var(--eds-font-weight-${weight})`,
          'line-height': `var(--eds-typography-${role}-${step}-line-height)`,
        })
      },
    )

    it('reads only names that the token bundle declares', () => {
      const names = new Set(
        [...layerBody.matchAll(/var\((--[a-z0-9-]+)\)/g)].map(
          ([, name]) => name,
        ),
      )
      expect(names.size).toBeGreaterThan(0)
      for (const name of names) {
        expect(tokenBundle).toContain(`${name}:`)
      }
    })

    it('sets no margin or padding, so the flow spacing stays with elements.css', () => {
      for (const { declarations } of rules) {
        for (const property of Object.keys(declarations)) {
          expect(property).not.toMatch(/^(margin|padding)/)
        }
      }
    })
  })

  describe('Layer and specificity', () => {
    it('puts every class in the eds-elements layer, with no other block', () => {
      expect(layer?.[1]).toBe('eds-elements')
      expect(layerBody).not.toContain('@')
      expect(rules.length).toBeGreaterThan(0)
    })

    it('gives each rule the specificity of one class', () => {
      for (const { selector } of rules) {
        expect(selector).toMatch(/^\.[a-z0-9-]+$/)
      }
    })

    it('is part of the beta component stylesheet', () => {
      expect(indexCss).toContain("@import './Foundation/text-styles.css';")
    })
  })
})
