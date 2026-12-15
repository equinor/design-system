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

type Role = 'header' | 'label' | 'body'

/** Every step that has a font size token in the beta bundle, by role */
const stepsInBundle = (role: Role) =>
  [
    ...tokenBundle.matchAll(
      new RegExp(`--eds-typography-${role}-([a-z0-9]+)-font-size:`, 'g'),
    ),
  ]
    .map(([, step]) => step)
    .filter((step, index, all) => all.indexOf(step) === index)

type TextStyle = {
  /** The class, without the dot */
  name: string
  family: 'header' | 'ui' | 'mono'
  /** The role whose size and line height tokens the text style binds */
  sizeRole: Role
  step: string
  weight: 'normal' | 'medium' | 'bold'
}

const textStyle = (
  name: string,
  family: TextStyle['family'],
  sizeRole: Role,
  step: string,
  weight: TextStyle['weight'],
): TextStyle => ({ name, family, sizeRole, step, weight })

/**
 * The Figma text styles (ADR-0027 point 8): header in medium, label in
 * normal, medium and bold, body in normal and bold, and mono on the
 * label.md and label.lg sizes in normal and bold. The `default` styles,
 * in normal, have no suffix.
 */
const TEXT_STYLES: TextStyle[] = [
  ...stepsInBundle('header').map((step) =>
    textStyle(
      `eds-typography-header-${step}`,
      'header',
      'header',
      step,
      'medium',
    ),
  ),
  ...stepsInBundle('label').flatMap((step) => [
    textStyle(`eds-typography-label-${step}`, 'ui', 'label', step, 'normal'),
    textStyle(
      `eds-typography-label-${step}-medium`,
      'ui',
      'label',
      step,
      'medium',
    ),
    textStyle(`eds-typography-label-${step}-bold`, 'ui', 'label', step, 'bold'),
  ]),
  ...stepsInBundle('body').flatMap((step) => [
    textStyle(`eds-typography-body-${step}`, 'ui', 'body', step, 'normal'),
    textStyle(`eds-typography-body-${step}-bold`, 'ui', 'body', step, 'bold'),
  ]),
  ...['md', 'lg'].flatMap((step) => [
    textStyle(`eds-typography-mono-${step}`, 'mono', 'label', step, 'normal'),
    textStyle(
      `eds-typography-mono-${step}-bold`,
      'mono',
      'label',
      step,
      'bold',
    ),
  ]),
]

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
      expect(stepsInBundle('header')).toHaveLength(8)
      expect(stepsInBundle('label')).toHaveLength(9)
      expect(stepsInBundle('body')).toHaveLength(6)
    })

    it('has one class for each of the 51 Figma text styles', () => {
      const classes = rules.map((rule) => rule.selector)
      const expected = TEXT_STYLES.map(({ name }) => `.${name}`)
      expect(expected).toHaveLength(51)
      expect([...classes].sort()).toEqual([...expected].sort())
    })
  })

  describe('Declarations', () => {
    it.each(TEXT_STYLES.map((style) => [style.name, style]))(
      '.%s sets the family, size, line height and weight of its text style',
      (name, style) => {
        const { family, sizeRole, step, weight } = style as TextStyle
        const rule = rules.find(({ selector }) => selector === `.${name}`)
        expect(rule?.declarations).toEqual({
          'font-family': `var(--eds-font-family-${family})`,
          'font-size': `var(--eds-typography-${sizeRole}-${step}-font-size)`,
          'font-weight': `var(--eds-font-weight-${weight})`,
          'line-height': `var(--eds-typography-${sizeRole}-${step}-line-height)`,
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
