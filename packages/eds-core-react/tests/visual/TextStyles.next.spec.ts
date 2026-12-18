import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { test, expect, type Page } from '@playwright/test'

/**
 * Cascade tests for the text style classes in Foundation/text-styles.css.
 *
 * jsdom has no cascade layers or @scope, so the Jest test next to the CSS
 * only reads it as text. These tests load the source CSS into a page with
 * `setContent`, so they need no Storybook story, and assert computed
 * styles instead of screenshots:
 *
 * - each class sets the four values of its text style from the tokens, in
 *   every density
 * - inside an .eds-elements wrapper, a class wins over the element default,
 *   and the element keeps the margin reset and the flow spacing
 * - a component's own CSS and CSS outside any layer win over a class
 */

const read = (...path: string[]) =>
  readFileSync(join(__dirname, ...path), 'utf8')

const foundation = ['..', '..', 'src', 'components', 'next', 'Foundation']

// The token bundle opens with the layer order statement, so it goes first,
// as the statement does at the top of next/index.css.
const stylesheets = [
  read('..', '..', '..', 'eds-tokens', 'src', 'tokens', 'css', 'variables.css'),
  read(...foundation, 'elements.css'),
  read(...foundation, 'text-styles.css'),
  read('..', '..', 'src', 'components', 'next', 'Button', 'button.css'),
]

type Role = 'header' | 'label' | 'body'

const STEPS: Record<Role, string[]> = {
  header: ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl'],
  label: ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl'],
  body: ['sm', 'md', 'lg', 'xl', '2xl', '3xl'],
}

type TextStyle = {
  /** The class, without the `eds-typography-` prefix */
  name: string
  family: 'header' | 'ui' | 'mono'
  /** The role whose size and line height tokens the text style binds */
  sizeRole: Role
  step: string
  weight: 'normal' | 'medium' | 'bold'
}

/** The 51 Figma text styles. The `default` styles have no suffix. */
const TEXT_STYLES: TextStyle[] = [
  ...STEPS.header.map((step): TextStyle => ({
    name: `header-${step}`,
    family: 'header',
    sizeRole: 'header',
    step,
    weight: 'medium',
  })),
  ...STEPS.label.flatMap((step) =>
    (['normal', 'medium', 'bold'] as const).map((weight): TextStyle => ({
      name: weight === 'normal' ? `label-${step}` : `label-${step}-${weight}`,
      family: 'ui',
      sizeRole: 'label',
      step,
      weight,
    })),
  ),
  ...STEPS.body.flatMap((step) =>
    (['normal', 'bold'] as const).map((weight): TextStyle => ({
      name: weight === 'normal' ? `body-${step}` : `body-${step}-${weight}`,
      family: 'ui',
      sizeRole: 'body',
      step,
      weight,
    })),
  ),
  ...['md', 'lg'].flatMap((step) =>
    (['normal', 'bold'] as const).map((weight): TextStyle => ({
      name: weight === 'normal' ? `mono-${step}` : `mono-${step}-${weight}`,
      family: 'mono',
      sizeRole: 'label',
      step,
      weight,
    })),
  ),
]

/** Inline styles that set a text style straight from its tokens */
const tokenStyle = (name: string) => {
  const style = TEXT_STYLES.find((textStyle) => textStyle.name === name)
  if (!style) throw new Error(`No text style ${name}`)
  const { family, sizeRole, step, weight } = style
  return [
    `font-family: var(--eds-font-family-${family})`,
    `font-size: var(--eds-typography-${sizeRole}-${step}-font-size)`,
    `font-weight: var(--eds-font-weight-${weight})`,
    `line-height: var(--eds-typography-${sizeRole}-${step}-line-height)`,
  ].join('; ')
}

async function render(page: Page, body: string) {
  const styles = stylesheets.map((css) => `<style>${css}</style>`).join('')
  await page.setContent(
    `<!doctype html><html><head>${styles}</head><body>${body}</body></html>`,
  )
}

/** Computed font of the element with the given id */
async function fontOf(page: Page, id: string) {
  return page.locator(`#${id}`).evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      fontFamily: style.fontFamily,
      fontSize: style.fontSize,
      fontWeight: style.fontWeight,
      lineHeight: style.lineHeight,
    }
  })
}

/** Computed margins and padding of the element with the given id */
async function boxOf(page: Page, id: string) {
  return page.locator(`#${id}`).evaluate((element) => {
    const style = getComputedStyle(element)
    return {
      marginTop: style.marginTop,
      marginBottom: style.marginBottom,
      paddingTop: style.paddingTop,
      paddingBottom: style.paddingBottom,
    }
  })
}

test.describe('Text style classes (next)', () => {
  test('each class sets the font of its text style from the tokens, in every density', async ({
    page,
  }) => {
    expect(TEXT_STYLES).toHaveLength(51)
    const densities = ['compact', 'comfortable', 'relaxed']
    await render(
      page,
      densities
        .map(
          (density) =>
            `<div data-density="${density}">${TEXT_STYLES.map(
              ({ name }) =>
                `<span id="${density}-${name}" class="eds-typography-${name}">Text</span>` +
                `<span id="${density}-${name}-tokens" style="${tokenStyle(name)}">Text</span>`,
            ).join('')}</div>`,
        )
        .join(''),
    )

    for (const density of densities) {
      for (const { name } of TEXT_STYLES) {
        const id = `${density}-${name}`
        expect(await fontOf(page, id), id).toEqual(
          await fontOf(page, `${id}-tokens`),
        )
      }
    }
  })

  test('inside the wrapper, a class wins over the element default', async ({
    page,
  }) => {
    await render(
      page,
      `<main class="eds-elements">
        <h1 id="h1" class="eds-typography-body-md">Title</h1>
        <h2 id="h2" class="eds-typography-header-4xl">Section</h2>
        <p id="p" class="eds-typography-header-md">Paragraph</p>
        <ul><li id="li" class="eds-typography-label-sm">Item</li></ul>
        <ul class="eds-typography-body-sm">
          <li id="item">Item
            <ul><li id="nested-item">Nested item</li></ul>
          </li>
        </ul>
        <ol><li id="default-item">Item</li></ol>
        <h3 id="h3" class="eds-typography-label-lg-medium">Label as a heading</h3>
        <p id="code" class="eds-typography-mono-md-bold">34/10-A-12</p>
      </main>
      <span id="label-lg-medium" style="${tokenStyle('label-lg-medium')}">Text</span>
      <span id="mono-md-bold" style="${tokenStyle('mono-md-bold')}">Text</span>
      <span id="body-md" style="${tokenStyle('body-md')}">Text</span>
      <span id="body-sm" style="${tokenStyle('body-sm')}">Text</span>
      <span id="body-lg" style="${tokenStyle('body-lg')}">Text</span>
      <span id="header-4xl" style="${tokenStyle('header-4xl')}">Text</span>
      <span id="header-md" style="${tokenStyle('header-md')}">Text</span>
      <span id="label-sm" style="${tokenStyle('label-sm')}">Text</span>`,
    )

    expect(await fontOf(page, 'h1')).toEqual(await fontOf(page, 'body-md'))
    expect(await fontOf(page, 'h2')).toEqual(await fontOf(page, 'header-4xl'))
    expect(await fontOf(page, 'p')).toEqual(await fontOf(page, 'header-md'))
    expect(await fontOf(page, 'li')).toEqual(await fontOf(page, 'label-sm'))
    expect(await fontOf(page, 'h3')).toEqual(
      await fontOf(page, 'label-lg-medium'),
    )
    expect(await fontOf(page, 'code')).toEqual(
      await fontOf(page, 'mono-md-bold'),
    )
    // A class on a list sets its items and the lists nested in them
    expect(await fontOf(page, 'item')).toEqual(await fontOf(page, 'body-sm'))
    expect(await fontOf(page, 'nested-item')).toEqual(
      await fontOf(page, 'body-sm'),
    )
    // Without a class, an item still gets body.lg from its list
    expect(await fontOf(page, 'default-item')).toEqual(
      await fontOf(page, 'body-lg'),
    )
  })

  test('inside a wrapper with a class, a list placed directly in it keeps body.lg', async ({
    page,
  }) => {
    // The class gives the wrapper another text style, so the item can only
    // get body.lg from the list selector, not by inheriting it from the
    // wrapper
    await render(
      page,
      `<main id="wrapper" class="eds-elements eds-typography-body-sm">
        <ol><li id="direct-item">Item</li></ol>
      </main>
      <span id="body-sm" style="${tokenStyle('body-sm')}">Text</span>
      <span id="body-lg" style="${tokenStyle('body-lg')}">Text</span>`,
    )

    expect(await fontOf(page, 'wrapper')).toEqual(await fontOf(page, 'body-sm'))
    expect(await fontOf(page, 'direct-item')).toEqual(
      await fontOf(page, 'body-lg'),
    )
  })

  test('inside the wrapper, an element with a class keeps the margin reset and the flow spacing', async ({
    page,
  }) => {
    // Two pages with the same elements, the second with a class on each.
    // The space around each element must be the same in both.
    const content = (prefix: string, withClasses: boolean) => {
      const cls = (name: string) =>
        withClasses ? ` class="eds-typography-${name}"` : ''
      return `<main class="eds-elements">
        <h1 id="${prefix}-h1"${cls('header-3xl')}>Title</h1>
        <p id="${prefix}-p1"${cls('body-xl')}>Ingress</p>
        <h2 id="${prefix}-h2"${cls('header-4xl')}>Section</h2>
        <p id="${prefix}-p2">Paragraph</p>
        <ul id="${prefix}-ul"${cls('body-md')}>
          <li id="${prefix}-li1">Item</li>
          <li id="${prefix}-li2">Item</li>
        </ul>
        <p id="${prefix}-p3">Paragraph</p>
      </main>`
    }
    await render(page, content('plain', false) + content('styled', true))

    for (const id of ['h1', 'p1', 'h2', 'p2', 'ul', 'li1', 'li2', 'p3']) {
      expect(await boxOf(page, `styled-${id}`), id).toEqual(
        await boxOf(page, `plain-${id}`),
      )
    }

    // The list keeps room for its markers, measured in its own font size
    const list = await page.locator('#styled-ul').evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        ratio:
          parseFloat(style.paddingInlineStart) / parseFloat(style.fontSize),
        listStyleType: style.listStyleType,
      }
    })
    expect(list).toEqual({ ratio: 1.5, listStyleType: 'disc' })
  })

  test("a component's own CSS wins over a class put on the component", async ({
    page,
  }) => {
    await render(
      page,
      `<button id="plain" class="eds-button">Save</button>
      <button id="styled" class="eds-button eds-typography-header-4xl">Save</button>`,
    )

    expect(await fontOf(page, 'styled')).toEqual(await fontOf(page, 'plain'))
  })

  test('a component class with a text style class still stops the element defaults', async ({
    page,
  }) => {
    await render(
      page,
      `<main class="eds-elements">
        <p id="reset">Paragraph</p>
        <div class="eds-button eds-typography-body-sm">
          <p id="inside">Text the component styles</p>
        </div>
      </main>`,
    )

    // The browser's 1em margin is left on a paragraph inside a component
    expect((await boxOf(page, 'reset')).marginBottom).toBe('0px')
    expect((await boxOf(page, 'inside')).marginBottom).not.toBe('0px')
  })

  test('CSS outside any layer wins over a class', async ({ page }) => {
    await render(
      page,
      `<style>.emphasis { font-weight: var(--eds-font-weight-medium); }</style>
      <p id="p" class="eds-typography-label-md emphasis">Label in medium</p>`,
    )

    const weight = await page
      .locator('#p')
      .evaluate((element) => getComputedStyle(element).fontWeight)
    expect(weight).toBe('500')
  })
})
