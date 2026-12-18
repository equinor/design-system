# Spacing approach for EDS 2.0 web with padding measured from the line box

- **Status:** Accepted
- **Date:** 2026-12-15
- **Decision makers:** EDS Core Team
- **Scope:** Web

## Context

This record supersedes [ADR-0017](./0017-spacing-approach-for-eds-2.md), which set out the spacing approach for the `/next` components and their element defaults in `packages/eds-core-react/src/components/next/Foundation/elements.css` in April 2026. Later records have replaced three of its decisions, so a reader who follows ADR-0017 writes CSS that the beta token migration ([#5119](https://github.com/equinor/design-system/issues/5119)) removes again:

| ADR-0017                                                                                                                    | Current                                                                                              | Decided in                                                                                                                                                                                                                                                                                         |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Padding combined with a baseline offset in `calc()`, under `text-box: trim-both ex alphabetic`                              | No trim. Padding and gaps are measured from the line box                                             | [ADR-0027 § Text trim](./0027-token-variable-architecture-typography-roles.md#text-trim), [ADR-0029](./0029-typography-approach-for-eds-2-web.md)                                                                                                                                                  |
| The density modes `spacious` and `comfortable`                                                                              | `compact`, `comfortable` and `relaxed`, set with `data-density` on an ancestor                       | [ADR-0027](./0027-token-variable-architecture-typography-roles.md) point 4                                                                                                                                                                                                                         |
| `data-selectable-space`, `data-space-proportions`, and names such as `--eds-spacing-inset-*` and `--eds-spacing-vertical-*` | One semantic scale, `--eds-spacing-{4xs…9xl}`. The attributes are removed or replaced by `data-size` | [ADR-0027 § Decision: variable structure](./0027-token-variable-architecture-typography-roles.md#decision-variable-structure) points 2 and 3, and its Context point 4 for the steps `4xl` to `9xl`, [`MIGRATING_TO_BETA_TOKENS.md`](../agent-instructions/MIGRATING_TO_BETA_TOKENS.md) § 5 and § 7 |

ADR-0017's other decision, to put the space above an element and not below it, still describes the code: the `elements.css` in the beta CSS ([#5477](https://github.com/equinor/design-system/issues/5477)) sets the space between elements with `margin-block-start`. Removing the trim changes how a component's padding is built, which [ADR-0001](./0001-use-adr-for-architecture-decisions.md#changing-an-accepted-adr) treats as a changed decision, so this record replaces ADR-0017 in full. It restates the direction of the space and the use of tokens directly in the element CSS, and it describes the flow spacing as `elements.css` sets it.

The values of the spacing scale and the way density shifts them are decided in ADR-0027 and kept in Tokens Studio, and the unit of the CSS bundle is decided in [ADR-0031](./0031-rem-for-spacing-and-font-sizes-in-token-css.md). This record covers how the web element and component CSS use the scale. `elements.css` in this record always means the file in `components/next/Foundation/`, which `components/next/index.css` imports. The `elements.css` that `@equinor/eds-tokens` publishes is an older file with literal font sizes and line heights, and this record does not cover it.

## Decision Drivers

- Spacing comes from the published semantic tokens, never from literal numbers or from the internal primitive and density names ([ADR-0033](./0033-token-code-output-architecture-tokens-studio-typescript-export.md) point 7)
- A spacing value from Figma gives the same height on the web as in Figma and in React Native
- Spacing follows the density set on an ancestor, and nothing in the element or component CSS is written per density
- The first element in a container does not push away from the container's edge (carried over from ADR-0017)
- The element defaults style plain HTML, with no attribute on each element (carried over from ADR-0017)

## Options Considered

Options 1 to 3 are the three ways for `elements.css` to get its spacing that ADR-0017 compared. Option 4 is the pattern ADR-0017 decided for trimmed text.

### Option 1: Spacing set by data attributes at runtime

Elements and components carry data attributes, `data-selectable-space` and `data-space-proportions`, that the 2.x token bundle resolves to custom properties.

**Pros:**

- Any element can be given any spacing in the markup, one instance at a time

**Cons:**

- Authors have to add an attribute to every element, so `elements.css` cannot style plain HTML
- The markup is coupled to the variables file
- The beta token bundle has no rules for these attributes, so they have no effect on the semantic tokens

### Option 2: Semantic spacing tokens directly in the element and component CSS (chosen)

The CSS names the semantic tokens itself, as in `--_elements-flow: var(--eds-spacing-lg)` in `elements.css` and `--_padding-block: var(--eds-spacing-xs)` in Button.

**Pros:**

- Plain HTML gets its spacing with no attribute on each element
- Each value can be read in the CSS and compared with the Figma binding
- The tokens follow the density set on an ancestor, so the CSS needs no rule per density

**Cons:**

- Changing the spacing of an element means changing CSS instead of markup

### Option 3: A generic numeric scale

Literal values on a numeric scale (4px, 8px, 12px …), with no tokens.

**Pros:**

- Simple and familiar

**Cons:**

- The values do not follow density, and a change in Tokens Studio does not reach the CSS

### Option 4: Padding plus a baseline offset under `text-box` trim

ADR-0017's pattern for trimmed text: trim the text box to the cap height and the alphabetic baseline behind `@supports (text-box: trim-both ex alphabetic)`, and add the baseline offset to the padding in `calc()`.

**Pros:**

- The padding measures the space to the letters, so single-line text is centred by its letters

**Cons:**

- The Figma text styles have trim set to None, so the same spacing value gives a different height on the web than in Figma
- React Native has no trim, so mobile would need font metrics stored for each font, or offsets set by hand in each component, to match
- A trimmed text style renders shorter than its line height, so designers cannot tell from a style's values how much space it takes

_Rejected: [ADR-0027 § Text trim](./0027-token-variable-architecture-typography-roles.md#text-trim) gives the reasons, and ADR-0029 removes the trim from the web._

## Decision

Use **Option 2**, with untrimmed text.

1. **One semantic spacing scale.** Element and component CSS take every margin, padding and gap from the semantic scale, `--eds-spacing-{none, 4xs…9xl}`, and every corner radius from `--eds-corner-radius-{none, rounded, rounded-outer, pill}`. ADR-0027 defines both in its published semantic layer (§ Decision: variable structure, points 2 and 3), and its Context point 4 gives the reason for the steps `4xl` to `9xl`. A component uses the token that its Figma component binds. The token set has no size tokens, so an icon size also takes the spacing token Figma binds. The CSS never reads `--eds-primitives-*` or `--eds-density-*`, which are internal and can change without notice (ADR-0033 point 7), and it does not use the 2.x names, such as `--eds-spacing-inset-*`, `--eds-spacing-vertical-*`, `--eds-selectable-space-*` and `--eds-container-space-*`. [`MIGRATING_TO_BETA_TOKENS.md`](../agent-instructions/MIGRATING_TO_BETA_TOKENS.md) § 5 maps the 2.x names to the scale and gives its values at the default density.

   ADR-0017 asked for every spacing value to sit on a 4px grid. The scale in ADR-0027 has steps that do not, such as `4xs` (2px) and `2xs` (6px) at `comfortable`, so this record does not carry that driver over. Text keeps to the 4px grid through its line heights, which are all multiples of 4px (ADR-0029).

2. **Density from an ancestor.** Density is `compact`, `comfortable` or `relaxed`, set with `data-density` on an ancestor. `comfortable` is the default, which the token bundle applies at `:root`. The bundle gives each semantic spacing name one value per density, one step down the spacing primitives in `compact` and one step up in `relaxed` (ADR-0027 point 4), so the element and component CSS writes nothing per density. `spacious` no longer exists. [ADR-0004](./0004-component-conventions-for-eds-2.md) decided that density is a global attribute set once on an ancestor and not a component prop. Its example still shows the 2.x attribute and modes.

3. **Padding and gaps are measured from the line box.** Text is not trimmed (ADR-0027 § Text trim, ADR-0029). Element and component CSS has no `text-box` and no `@supports (text-box: …)` block, adds no baseline offset to a padding, and does not adjust a line height to compensate for trimming. The height of a single-line component is its padding plus the line height of its text. Button has 8px of `--eds-spacing-xs` above and below a 20px `label/md` line height, which gives 36px at `comfortable`. The padding is the value the Figma component binds, with nothing added above or below the text.

4. **Flow spacing goes above an element, never below it.** `elements.css` styles plain HTML inside an element with the class `eds-elements`, and nothing outside it, so a page needs one class on the wrapper and no attribute on each element. Between the direct children of the wrapper, the space goes above an element that follows another, as `margin-block-start`. The first child gets none, and headings, paragraphs and lists add no space below themselves, so a wrapper of those elements has no space at its top or bottom edge.
   - The defaults cover headings, paragraphs and lists only: `elements.css` sets their type and removes the browser's margins from them. Other elements, such as `blockquote`, `figure`, `pre`, `dl` and `table`, inherit the body type and the text colour from the wrapper and keep the browser's margins, apart from the flow spacing above a direct child of the wrapper. A `blockquote`, `figure`, `pre` or `dl` therefore keeps the browser's margin below it. This is a change from ADR-0017, whose `elements.css` removed the margins of these elements as well.
   - Each element sets the space above itself in a custom property, `--_elements-flow`, and one rule turns it into `margin-block-start`. An element that follows a heading takes the smaller space below that heading instead of its own, so a heading has more space above it than below it and sits with the section it names. The higher the heading level, the more space above it.
   - Paragraphs and lists have `--eds-spacing-lg` between them, and any other direct child of the wrapper, a component included, gets the same space above it. A list item that follows another, and a list nested in an item, get `--eds-spacing-xs` above them.
   - A `section`, `article` or nested wrapper that starts with a heading takes the space of that heading.
   - An element that renders nothing, such as a `hidden` element, a `template` or a closed dialog or popover, does not count as the element before. Dialogs and popovers get no flow margin, because the browser centres them in the top layer with `margin: auto`.
   - A component placed directly in the wrapper gets the space above it, which positions it on the page. The margin reset and the type defaults stop at the component's root, so the component sets the spacing of everything it renders. A margin on the component's root in its own CSS, including `margin: 0`, replaces the space above it, because `@layer eds-components` comes after `@layer eds-elements`. [`BUILDING_EDS_2_COMPONENTS.md` § Components inside `.eds-elements`](../agent-instructions/BUILDING_EDS_2_COMPONENTS.md#components-inside-eds-elements) describes how a component decides its root margin.

   The step for each heading level, and the space below each, are listed on the [typography usage page § Flow spacing](../../apps/design-system-docs/docs/foundation/design-tokens/typography-usage.mdx#flow-spacing), which is maintained together with `elements.css`.

5. **A component's spacing is set in its own CSS.** A spacing that changes between sizes is held in a `--_` custom property on the component's root, and each size variant overrides that property under `data-size`, never the CSS property that reads it. The attribute is written together with the component class, because several components share the name, and a local variant never reuses the name of a global attribute such as `data-density` ([#5711](https://github.com/equinor/design-system/issues/5711)). ADR-0017 kept `data-selectable-space` and `data-space-proportions` for components such as Button. Under this record `data-selectable-space` becomes `data-size` where the component has sizes and is removed otherwise, and `data-space-proportions` is removed (`MIGRATING_TO_BETA_TOKENS.md` § 7).

### Consequences

- Good, because a spacing value from Figma gives the same height on the web as in Figma and in React Native, with no offsets in the component CSS.
- Good, because one scale replaces the 2.x inset, vertical, horizontal, selectable and container names, and a component takes the token its Figma component binds.
- Good, because density is set once on an ancestor, and the element and component CSS has no rule per density.
- Good, because plain headings, paragraphs and lists get their spacing from one class on the wrapper.
- Bad, because components padded for trimmed text need new padding for the full line box. The `/next` components that are not yet migrated under #5119 still use the trim, the 2.x names and the removed attributes, and follow this record only once they are migrated.
- Bad, because text is centred by its line box and not by its letters: Equinor capitals sit about 1px above centre in a single-line box ([design-system-internal#312](https://github.com/equinor/design-system-internal/discussions/312)).
- Bad, because a margin on a component's root replaces the flow spacing above it, so a component that sets `margin: 0` gets no space above it in the wrapper, and each component has to decide its root margin.
- Neutral: under ADR-0031 the CSS bundle gives spacing and line heights in rem, so both grow with the default font size the user sets. The px values in this record assume a 16px root font size.

### Confirmation

- The inventory step in `MIGRATING_TO_BETA_TOKENS.md` § 2 lists the trim, the baseline padding and the removed attributes for removal, and code review checks that a migrated component has none of them and no 2.x spacing names.
- [#5986](https://github.com/equinor/design-system/issues/5986) is to add a test that every `/next` component renders the same inside `.eds-elements`.

## Related

- Supersedes [ADR-0017](./0017-spacing-approach-for-eds-2.md)
- [ADR-0027](./0027-token-variable-architecture-typography-roles.md): the spacing scale, the density modes and their step shift, and [§ Text trim](./0027-token-variable-architecture-typography-roles.md#text-trim)
- [ADR-0033](./0033-token-code-output-architecture-tokens-studio-typescript-export.md) point 7: the publish boundary that keeps primitive and density names out of component CSS
- [ADR-0029](./0029-typography-approach-for-eds-2-web.md): typography on the web, with no `text-box` trim
- [ADR-0031](./0031-rem-for-spacing-and-font-sizes-in-token-css.md): rem for spacing and font sizes in the token CSS bundle
- [ADR-0004](./0004-component-conventions-for-eds-2.md): density as a global attribute on an ancestor
- [ADR-0002](./0002-use-vanilla-css-with-design-tokens-for-eds-2.md): vanilla CSS with design tokens
- [#6016](https://github.com/equinor/design-system/issues/6016): the issue for this record; [#5477](https://github.com/equinor/design-system/issues/5477): `elements.css` in the beta CSS; [#5119](https://github.com/equinor/design-system/issues/5119): the component migration
- [`MIGRATING_TO_BETA_TOKENS.md`](../agent-instructions/MIGRATING_TO_BETA_TOKENS.md), [`BUILDING_EDS_2_COMPONENTS.md` § Components inside `.eds-elements`](../agent-instructions/BUILDING_EDS_2_COMPONENTS.md#components-inside-eds-elements), [typography usage page § Flow spacing](../../apps/design-system-docs/docs/foundation/design-tokens/typography-usage.mdx#flow-spacing)
