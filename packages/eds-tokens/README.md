# @equinor/eds-tokens

[Design tokens] used in the <abbr title="Equinor Design System">EDS</abbr>, including colors, spacing, typography, and more. These tokens are synchronized with Figma variables and provide a single source of truth for design decisions across the design system.


> For <abbr title="Large Language Model">LLM</abbr> instructions, see [instructions/colors.md](./instructions/colors.md) for colour, with the [static](./instructions/colors-static.md) and [dynamic](./instructions/colors-dynamic.md) colour instructions beside it, [instructions/typography.md](./instructions/typography.md) for typography, and [instructions/duration.md](./instructions/duration.md) for transition durations.

## Installation

```sh
pnpm add @equinor/eds-tokens
```

## Usage

> **⚠️ Transition notice.** The token structure in this package is being
> replaced. The replacement is developed on the beta line
> (`@equinor/eds-tokens@beta`) and ships as the next major release.
>
> * **Need tokens today?** Use the CSS variables — they are the supported
>   option for production and keep working throughout 2.x. Expect the
>   variable names to change in the next major release; keeping direct
>   variable references few and centralised will make that migration cheap.
> * **Do not** adopt the legacy `tokens` JavaScript object in new code — it
>   is deprecated and will be removed in the next major release.
> * The beta line is for testing and feedback, not production use. For what it
>   ships and what to import from it, see
>   [Beta: the redefined token structure](#beta-the-redefined-token-structure).

The package provides two token systems:

* **CSS Variables** -- Theme-aware design tokens synced from Figma. Supported for production; the variable names will change in the next major release.
* **Legacy Tokens** -- Original token format. Deprecated: do not use in new code.

---

## Beta: the redefined token structure

The redefined token structure ships on the beta line, additively, alongside
everything 2.x ships:

```sh
pnpm add @equinor/eds-tokens@beta
```

Three subpaths are published API:

| Import                                            | Siblings               | What it is                                                               |
| ------------------------------------------------- | ---------------------- | ------------------------------------------------------------------------ |
| `@equinor/eds-tokens/next/css/variables.css`      |                        | The CSS custom properties, every mode in one bundle                      |
| `@equinor/eds-tokens/next/ts/light-comfortable`   | `light-compact`, `light-relaxed`, `dark-comfortable`, `dark-compact`, `dark-relaxed` | TypeScript twins of the CSS names, one complete tree per colour scheme and density |

Everything else under `next/*` (the granular CSS files and the DTCG export) is
resolution plumbing, not API. The TypeScript files carry the semantic layer only. It
is physically present in the package because `var()` resolution is late-bound,
but it can be renamed or restructured in any beta without notice. Do not import
it, and do not reference its variable names. See
[ADR-0028](../../documentation/adr/0028-token-code-output-architecture-typography-roles.md)
point 7 for the full boundary.

### CSS

Import the bundle once in your application:

```css
@import '@equinor/eds-tokens/next/css/variables.css';
```

The bundle is wrapped in `@layer eds-tokens` and opens with the layer order
statement `@layer eds-tokens-legacy, eds-tokens, eds-elements, eds-components;`
(ADR-0028 point 6). Unlayered CSS beats any layer, so your own
`:root { --eds-spacing-md: 20px }` retunes a token with no specificity fight.

The colour names default to light: the light scheme is declared on `:root` as
well as on `[data-color-scheme="light"]`. Set `data-color-scheme="dark"` once, on
the `<html>` element or the root element of your application, to switch the
whole interface to dark. The attribute cascades from any ancestor, so a dark
region inside a light page is technically possible, but we do not recommend it.
Density defaults to `comfortable`, so `data-density` is only needed to switch
away from it:

```html
<html data-color-scheme="light" data-density="comfortable">
```

What each group of names needs:

| Names                                                                                                                     | Needs                                                                  |
| ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `--eds-background-*`, `--eds-text-*`, `--eds-border-*`, `--eds-icon-*`, `--eds-elevation-*`, `--eds-data-visualization-*` | `data-color-scheme="dark"` to pick dark, `"auto"` to follow the operating system, light otherwise |
| `--eds-spacing-*`, `--eds-corner-radius-*`, `--eds-typography-*`                                                          | `data-density` to pick `compact` or `relaxed`, `comfortable` otherwise |
| `--eds-font-family-*`, `--eds-font-weight-*`, `--eds-overlay-*`, `--eds-duration-*`                                       | nothing                                                                |

A page without the attribute stays light whatever the operating system prefers
([ADR-0010](../../documentation/adr/0010-single-bundled-css-entry-for-eds-tokens-3.md)).
To follow the operating system, set `data-color-scheme="auto"`. The bundle then
picks light or dark with `@media (prefers-color-scheme: dark)`, so the page is
right on first paint, needs no script, and switches when the setting changes
while the page is open. A Light, Dark and System setting in your app maps to
`light`, `dark` and `auto`. The 2.x bundle follows the operating system on a
page without the attribute; that behaviour does not carry over, so an app that
relied on it sets `auto`.

The bundle also sets the CSS `color-scheme` property to `light` or `dark` on the
same elements, so scrollbars, native form controls and autofilled fields follow
the scheme the tokens are in. A `color-scheme` declaration in your own unlayered
CSS overrides it. An app that uses `auto` can add
`<meta name="color-scheme" content="light dark">` to its HTML, so the browser
draws the page background and scrollbars in the right scheme before the
stylesheet loads.

#### Loading the legacy bundle alongside

`@equinor/eds-core-react` 2.x requires `@equinor/eds-tokens/css/variables`, so
an app adopting `next/*` loads both bundles. Ten names exist in both with
different values, `--eds-elevation-low` / `--eds-elevation-high` and the eight
`--eds-typography-header-*-font-size`. The legacy bundle is unlayered, and
unlayered CSS beats any layer, so it wins all ten whatever the import order.
Import it into the layer the token bundle already declares:

```css
@import '@equinor/eds-tokens/css/variables' layer(eds-tokens-legacy);
```

That is the whole recipe. Because the token bundle declares the order, the
layer is already positioned below `eds-tokens`, so neither import order nor
your bundler's emit order matters. The overlap disappears when the stable
`./css/variables` specifier is repointed at the new output.

If your app declares its own `@layer` statement, quote the bundle's four names
in full and put yours after them. Layer order is fixed by first declaration and
any name a statement leaves out is appended last, so a shorter statement would
place `eds-elements` and `eds-components` above your own layers.

Components then bind to the semantic names:

```css
.button {
  background: var(--eds-background-interactive-accent-emphasis-default);
  color: var(--eds-text-on-emphasis-accent);
  padding: var(--eds-spacing-xs) var(--eds-spacing-md);
  border-radius: var(--eds-corner-radius-rounded);
}
```

### TypeScript

For places a CSS custom property cannot reach, such as a chart library, canvas,
email template or React Native surface. There is one file per colour scheme and
density (`light-comfortable`, `light-compact`, `light-relaxed`,
`dark-comfortable`, `dark-compact` and `dark-relaxed`), each a complete tree for
its own mode:

```typescript
import { theme } from '@equinor/eds-tokens/next/ts/light-comfortable'

theme.background.interactive.accent.emphasis.default // '#21767e'
```

Each file is imported directly, there is no barrel. The object is `as const` and
each file exports its own type (`Theme`), so a name that does not exist is a
compile error.

The subpath serves raw `.ts` modules rather than compiled `.js` plus `.d.ts`, so
they have to be compiled by the consumer: a bundler (Vite, webpack, esbuild) or
`tsc`. Running them under Node directly does not work even with type stripping,
which Node refuses inside `node_modules`.

Two things differ from the CSS bundle:

* **Neither the colour scheme nor the density switches for you.** The six files
  are separate objects, and you choose which one to read. There is no attribute
  to resolve against.
* **Shadows come as CSS text and as layers.** `elevation.low` and
  `elevation.high` each have a `boxShadow` string and a `layers` list of
  `{ offsetX, offsetY, blur, spread, color, inset }`. React Native's
  `boxShadow` takes the layers, with `blur` named `blurRadius` and `spread`
  named `spreadDistance`.

```typescript
import { theme } from '@equinor/eds-tokens/next/ts/light-compact'

theme.spacing.md // 12
```

Durations are numbers of milliseconds, so `theme.duration.short` is `150` where
the CSS value is `150ms`.

### The `next` prefix is temporary

`next/*` exists only while the legacy build and the redefined output coexist in
one package. Before the next major graduates, this output moves to the stable
specifiers and the prefix disappears. The token names do not change. Until then
`@equinor/eds-tokens/css/variables` still serves the legacy 2.x build, even on
the `beta` dist-tag. See
[ADR-0009](../../documentation/adr/0009-temporary-next-subpaths-for-eds-tokens-beta.md)
for the lifecycle.

---

## CSS Variables

> These `--eds-*` variables will be replaced by the new token structure in
> the next major release. They remain the supported way to consume EDS
> tokens today (`@equinor/eds-core-react` 2.x requires `css/variables`) —
> just keep direct variable references organised so the rename in the next
> major is easy to absorb.

The new token system uses CSS custom properties that automatically adapt to light and dark color schemes via explicit `[data-color-scheme]` scope rules with a `prefers-color-scheme` media-query fallback. These tokens are directly synced from Figma variables.

### Dark mode

Dual-mode color tokens are emitted as explicit scope rules in the published `variables.min.css`:

```css
:root              { --eds-color-bg-floating: #fff; }
[data-color-scheme="light"] { --eds-color-bg-floating: #fff; }
[data-color-scheme="dark"]  { --eds-color-bg-floating: #202223; }

@media (prefers-color-scheme: dark) {
  :root:not([data-color-scheme="light"]) {
    --eds-color-bg-floating: #202223;
  }
}
```

The published CSS does **not** use the `light-dark()` CSS function, although the source CSS does. Some build tools (Vite 8 with Rolldown and lightningcss, esbuild with legacy targets, postcss with certain presets) convert `light-dark()` into older syntax for browsers that lack it, and the converted CSS does not always behave like the original. The published file therefore writes the light and the dark value as separate rules, as shown above, so your build tool has nothing to convert.

Set `data-color-scheme` once, on the `<html>` element:

```html
<html data-color-scheme="dark">
```

`dark` gives the dark values and `light` gives the light values, whatever the OS preference is. Without the attribute, the bundle follows the OS preference.

The attribute has to be on `<html>` itself. A wrapper element, or a root `<div>` around the application, is not supported. Many names, such as `--eds-color-text-neutral-strong` and `--eds-color-bg-neutral-surface`, are aliases declared only on `:root` and `[data-color-scheme="light"]`, so inside a `<div data-color-scheme="dark">` they keep the light values from `:root` while the colours around them turn dark. The result can be dark text on a dark background.

### Using CSS Variables in CSS

Import the variables stylesheet:

```css
@import '@equinor/eds-tokens/css/variables';
```

Then use the CSS custom properties in your styles:

```css
.my-component {
  background-color: var(--eds-color-bg-neutral-surface);
  color: var(--eds-color-text-neutral-strong);
  border: 1px solid var(--eds-color-border-neutral-subtle);
  padding: var(--eds-selectable-space-vertical) var(--eds-selectable-space-horizontal);
  border-radius: var(--eds-spacing-border-radius-rounded);
}
```

This CSS needs no dark variant of its own. The variables take their light or dark values from `data-color-scheme` on `<html>`, or from the OS preference when the attribute is absent. See [Dark mode](#dark-mode).

### Using variables in JavaScript/TypeScript

For scenarios where you need colour variables in JavaScript:

#### Color Scheme Tokens

Import the light and dark semantic color tokens:

```typescript
// Import semantic color scheme tokens
import * as lightSemantic from '@equinor/eds-tokens/js/color/color-scheme/light-semantic'
import * as darkSemantic from '@equinor/eds-tokens/js/color/color-scheme/dark-semantic'

// Use semantic tokens with light/dark values
const lightSurface = lightSemantic.BG_NEUTRAL_SURFACE
const darkSurface = darkSemantic.BG_NEUTRAL_SURFACE

const lightAccent = lightSemantic.BG_ACCENT_FILL_EMPHASIS_DEFAULT
const darkAccent = darkSemantic.BG_ACCENT_FILL_EMPHASIS_DEFAULT

const lightBorder = lightSemantic.BORDER_INFO_MEDIUM
const darkBorder = darkSemantic.BORDER_INFO_MEDIUM
```

#### Spacing Tokens

```typescript
// Import spacing values for different density modes
import * as comfortableSpacing from '@equinor/eds-tokens/js/spacing/comfortable'
import * as spaciousSpacing from '@equinor/eds-tokens/js/spacing/spacious'

// Use the values (numbers in pixels)
const padding = comfortableSpacing.SPACING_INLINE_MD
const borderRadius = comfortableSpacing.SPACING_BORDER_RADIUS_ROUNDED
```

#### Typography (non-CSS targets, 2.x)

This is the 2.x TypeScript output. It is built into the legacy `build/` folder together with `css/variables` and is removed with it before 3.0.0. For the beta output, see [TypeScript](#typescript) under the beta section.

Typography is composed at runtime from five orthogonal axes. The CSS bundle resolves them via `data-*` attributes; non-CSS consumers (React Native, SSR, design tooling) import the family-keyed matrix directly:

```typescript
import { typography as ui } from '@equinor/eds-tokens/ts/typography/font-family-ui'
import { typography as header } from '@equinor/eds-tokens/ts/typography/font-family-header'

const md = ui.fontFamilySize.md

const style = {
  fontFamily: ui.typography.fontFamily,
  fontSize: md.fontSize,
  fontWeight: md.fontWeight.normal,
  lineHeight: md.lineHeight.default,
  letterSpacing: md.tracking.normal,
}
// { fontFamily: 'Inter', fontSize: 14, fontWeight: 400,
//   lineHeight: 20, letterSpacing: 0 }
```

Each size cell exposes `fontSize`, nested `fontWeight` / `tracking` / `lineHeight` objects, and inlined `iconSize` / `gapHorizontal` / `gapVertical` extras for chip- and button-like layouts. Variant names can be derived with `keyof`:

```typescript
type Weight = keyof typeof ui.fontFamilySize.md.fontWeight // 'lighter' | 'normal' | 'bolder'
```

For React Native, coerce `fontWeight` to a string at the call site (`String(md.fontWeight.normal)`) so it slots into `<Text style>`.

See [`instructions/typography.md`](./instructions/typography.md) for the full axis model.

### Importing variables as JSON

The variables are available in two formats:

* **Flat format** (`/flat/`) -- Simple key-value pairs for easy access
* **Nested format** (`/nested/`) -- Hierarchical structure matching the token naming

* The semantic color tokens are available for light and dark color schemes.

* `light-semantic.json` / `dark-semantic.json` -- Semantic color tokens for each color scheme

#### Flat Format

```typescript
// Import flat format tokens
import lightSemanticFlat from '@equinor/eds-tokens/json/color/color-scheme/flat/light-semantic.json'
import darkSemanticFlat from '@equinor/eds-tokens/json/color/color-scheme/flat/dark-semantic.json'

// Access values directly
const lightSurface = lightSemanticFlat['bg-neutral-surface'] // "#ffffff"
const darkSurface = darkSemanticFlat['bg-neutral-surface'] // "#262626"
```

#### Nested Format

```typescript
// Import nested format tokens
import lightSemanticNested from '@equinor/eds-tokens/json/color/color-scheme/nested/light-semantic.json'
import darkSemanticNested from '@equinor/eds-tokens/json/color/color-scheme/nested/dark-semantic.json'

// Access values via hierarchical structure
const lightSurface = lightSemanticNested.bg.neutral.surface // "#ffffff"
const darkSurface = darkSemanticNested.bg.neutral.surface // "#262626"
```

### Available Token Categories

* **Colors** -- Semantic color tokens for backgrounds, text, borders, and states
* **Spacing** -- Layout spacing including inline, stack, inset, and border radius
* **Typography** -- Font sizes, line heights, and font families (requires font files, see below)

### Font loading

The typography system requires two font families: **Equinor** (headings) and **Inter** (UI/body text). Load both via the EDS variable font stylesheet:

```html
<link rel="stylesheet" href="https://cdn.eds.equinor.com/font/eds-uprights-vf.css" />
```

> **Note:** The older `equinor-font.css` only includes the Equinor font. Text set in the UI family, through `--eds-font-family-ui` in the beta bundle or `data-font-family="ui"` in 2.x, falls back to a generic sans-serif if Inter is not loaded.

### Typography variables that adapt to data-attributes (2.x)
  * Font family setup (UI and Header fonts)
  * Font size data attributes (`[data-font-size='xs']`, `[data-font-size='sm']`, etc.)
  * Line height data attributes (`[data-line-height='default']`, `[data-line-height='squished']`)
  * Font weight data attributes (`[data-font-weight='lighter']`, `[data-font-weight='normal']`, `[data-font-weight='bolder']`)
  * Letter spacing data attributes (`[data-tracking='tight']`, `[data-tracking='normal']`, `[data-tracking='wide']`)
  * Baseline grid alignment (`[data-baseline='grid']`, `[data-baseline='center']`)


#### Using Typography variables

The data-font-family sets these CSS custom properties:

```css
[data-font-family] {
  font-size: var(--eds-typography-font-size);
  font-family: var(--eds-typography-font-family);
  font-weight: var(--eds-typography-font-weight);
  line-height: var(--eds-typography-line-height);
  letter-spacing: var(--eds-typography-tracking);
}
```

**Using Data Attributes**

Set typography properties using data attributes:

```html
<!-- UI font with medium size -->
<p data-font-family="ui" data-font-size="md" data-line-height="default">
  UI font text
</p>

<!-- Header font with extra large size and bolder weight -->
<h1 data-font-family="header" data-font-size="xl" data-font-weight="bolder">
  Header font text
</h1>

<!-- Baseline grid alignment -->
<p data-font-family="ui" data-font-size="md" data-baseline="grid">
  Aligned to 4px baseline grid
</p>
```
### Spacing variables for consistent spacing that adapt to density modes and space proportions

#### Density Modes

The spacing system supports different density modes:

* `spacious` -- Default density for most applications 
* `comfortable` -- All the spacing values goes down one level on the scale in a way to maximize the space. 

#### Using spacing variables with data attributes

**Selectable Spacing** (for buttons, cards, and interactive elements)

Adapt to `data-selectable-space` (xs/sm/md/lg/xl) and `data-space-proportions` (squished/squared/stretched):

```css
.button {
  padding-inline: var(--eds-selectable-space-horizontal);
  padding-block: var(--eds-selectable-space-vertical);
  gap: var(--eds-selectable-gap-vertical) var(--eds-selectable-gap-horizontal);
}
```

```html
  <button class="button" data-selectable-space="md" data-space-proportions="squished">
    Button
  </button>
```

**Container Spacing** (for container elements)

Spacing values that adapt to `data-space-proportions`:

```css
.container {
  padding-inline: var(--eds-container-space-horizontal);
  padding-block: var(--eds-container-space-vertical);
  gap: var(--eds-container-gap-vertical) var(--eds-container-gap-horizontal);
}
```

**Page Spacing** (for page-level elements)

Spacing values that adapt to `data-space-proportions`:

```css
.page {
  padding-inline: var(--eds-page-space-horizontal);
  padding-block: var(--eds-page-space-vertical);
  gap: var(--eds-page-gap-vertical) var(--eds-page-gap-horizontal);
}
```

#### Baseline Grid Alignment

The foundation CSS includes baseline grid alignment for consistent vertical rhythm using data attributes:

* `data-baseline="grid"` -- Aligns text baseline to 4px grid intervals
* `data-baseline="center"` -- Centers text vertically while maintaining 4px grid alignment

```html
<p data-font-family="ui" data-font-size="md" data-baseline="grid">
  Text aligned to baseline grid
</p>
```

These utilities use modern CSS features (`text-box-trim`) and gracefully degrade in older browsers.

---

## Legacy Tokens (deprecated — do not use)

**Deprecated.** The original token format remains published only so existing applications keep working, and will be removed in the next major release. These tokens use a structured JavaScript object format.

### Using Legacy Tokens in JavaScript/TypeScript

```javascript
import { tokens } from '@equinor/eds-tokens'

// Access token values
const primaryColor = tokens.colors.interactive.primary__resting.rgba
const spacing = tokens.spacings.comfortable.medium
const typography = tokens.typography.heading.h1
```

### Legacy Token Categories

* Clickbounds
* Colors
* Elevation
* Shape
* Spacing
* Interaction states
* Typography (`ot`, `woff` or `woff2` font required)

> Do not adopt these legacy tokens in new projects. If you need tokens today, use the CSS variables above; the long-term replacement is the new token structure currently on the beta line (`@equinor/eds-tokens@beta`).

[design tokens]: https://css-tricks.com/what-are-design-tokens/


# Sync variables in Figma to tokens in code

This repository contains a couple of GitHub Actions workflows:

- Sync tokens to Figma
- Sync Figma variables to tokens

These workflows demonstrate bi-directional syncing between variables in Figma and design tokens in a codebase using Figma's [Variables REST API](https://www.figma.com/developers/api#variables). For more background and a graphical representation of what these workflows do, see our [Syncing design systems using Variables REST API](https://www.figma.com/community/file/1270821372236564565) FigJam file.

To use these workflows, you should copy the code in this repository into your organization and modify it to suit the needs of your design processes.

## Prerequisites

To use the "Sync Figma variables to tokens" workflow, you must be a full member of an Enterprise org in Figma. To use the "Sync tokens to Figma" workflow, you must also have an editor seat.

Both workflows assume that you have a single Figma file with local variable collections, along with one or more tokens json files in the `tokens/` directory that adhere\* to the [draft W3C spec for Design Tokens](https://tr.designtokens.org/format/). For demonstration purposes, this directory contains the tokens exported from the [Get started with variables](https://www.figma.com/community/file/1253086684245880517/Get-started-with-variables) Community file. Have a copy of this file ready if you want to try out the workflow with these existing tokens.

> \*See `src/token_types.ts` for more details on the format of the expected tokens json files, including the deviations from the draft design tokens spec we've had to make. **We expect there to be one tokens file per variable collection and mode.**

In addition, you must also have a [personal access token](https://www.figma.com/developers/api#access-tokens) for the Figma API to allow these workflows to authenticate with the API. For the "Sync Figma variables to tokens" workflow, the token must have at least the Read-only Variables scope selected. For the "Sync tokens to Figma" workflow, the token must have the Read and write Variables scope selected.

## Usage

Before running either of these workflows, you'll need to create an [encrypted secret](https://docs.github.com/en/actions/security-guides/encrypted-secrets#creating-encrypted-secrets-for-a-repository) in your repository named `GH_ACTION_VARIABLES_SYNC_FIGMA_TOKEN` containing your personal access token.

Both workflows are configured to [run manually](https://docs.github.com/en/actions/using-workflows/manually-running-a-workflow) for demonstration purposes, and are designed to be as conservative as possible in their functionality (see details below).

### Sync Figma variables to tokens

To run the "Sync Figma variables to tokens" workflow:

- Open the workflow under the **Actions** tab in your repository and click **Run workflow**
- You will be asked to provide the file key of the Figma file. The file key can be obtained from any Figma file URL: `https://www.figma.com/file/{file_key}/{title}`.
- After the workflow finishes, you should see a new pull request if there are changes to be made to the tokens files in the `tokens/` directory. If there are no changes to be made, then a pull request will not be created.

This workflow has some key behaviors to note:

- After generating the new tokens json files, this workflow creates a pull request for someone on the team to review. If you prefer, you can modify the workflow to commit directly to a designated branch without creating a pull request.
- If a variable collection or mode is removed from the Figma file, the corresponding tokens file will not be removed from the codebase.

### Sync tokens to Figma

To run the "Sync tokens to Figma" workflow:

- Open the workflow under the **Actions** tab in your repository and click **Run workflow**
- You will be asked to provide the file key of the Figma file. The file key can be obtained from any Figma file URL: `https://www.figma.com/file/{file_key}/{title}`. Note: if you are trying out this workflow for the first time, use a file that is separate from your design system to avoid any unintended changes.
- After the workflow finishes, open the file in Figma and observe that the variables should be updated to reflect the tokens in your tokens files.

This workflow has some key behaviors to note:

- Though this workflow is configured to run manually, you're free to modify it to run on code push to a specified branch once you are comfortable with its behavior.
- When syncing to a Figma file that does not have any variable collections, this workflow will add brand-new collections and variables. When syncing to a Figma file that has existing variable collections, this workflow will modify collections and variables **in-place** using name matching. That is, it will look for existing collections and variables by name, modify their properties and values if names match, and create new variables if names do not match.
- The workflow will not remove variables or variable collections that have been removed in your tokens files.
- When mapping aliases to existing local variables, we assume that variable names are unique _across all collections_ in the Figma file. Figma allows duplicate variable names across collections, so you should make sure that aliases don't have naming conflicts in your file.
- For optional Figma variable properties like scopes and code syntax, the workflow will not modify these properties in Figma if the tokens json files do not contain those properties.
- If a string variable is bound to a text node content in the same file, and the text node uses a [shared font in the organization](https://help.figma.com/hc/en-us/articles/360039956774), that variable cannot be updated and will result in a 400 response.

## Local development

You can run the GitHub actions locally by running `pnpm install` and creating a `.env` file.

Example: 
```
PERSONAL_ACCESS_TOKEN="your_personal_access_token"
```

[How to create your personal access token](https://www.figma.com/developers/api#access-tokens)

and then running:

```sh
# Defaults to writing to the tokens directory
pnpm run update-tokens

# and / or

pnpm run update-figma
```


## Figma Variables

- The semantic variable is the variable applied to a layer in Figma. 
- A semantic variable can have different modes defined, and the designer can select these


### How the variables are setup with references between collections

The semantic variable references the first segment (collection) in the variable. For example, the first segment is “appearance” for the action variables. Variables defined in appearance point to the next segment, which for action variables would be prominence. In the prominence collection, we define a variable for each of the appearance modes so that these are represented in the context of each prominence mode. The variables in the “prominence” collection point to variables in the state collection, and again, we represent all the prominence modes as new variables in the state collection. For action variables, the journey ends here, and the variables in the state collection point to the light/dark color scheme variables in the color scheme collection.

### Tokens in code

The color scheme collection variables support all the combinations of modes in the different collections and are used to generate tokens in code. All the combinations of modes in different collections must be provided here so that the code syntax matches tokens in the code.


### How to setup variable collections in Figma

To set up tokens in Figma, start with the base value defined in the Colour Scheme collection. Once these are defined, you have all the different combinations of a variable and are ready to set up the collections you want to provide. Using the action variables as an example, you would first create the base values and then start with the variable’s last segment(collection). This is the taxonomy of our action variables: `color/action/[appearance]/[prominence]/[state]`.  The last segment in this example would be the “state” collection. The state collection references the base values you defined in the Colour Scheme collection. In the state collection, you should define a variable for each mode in the previous segment; in this example, that would be all the modes you want to define in the prominence collection. Example: primary, secondary, tertiary. When this is ready, you continue to the segment before the prominence collection; in this example, this would be the appearance collection.   The appearance collection is, in this example, the first segment and, therefore, the last collection you need to create. In this collection, you create all the variables you need. In our token taxonomy, we create a variable for different properties (text, icon, border, surface). These variables should reference the variables you created in the previous collection; in this example, that would be the specific appearance variables you created in the prominence collection.
