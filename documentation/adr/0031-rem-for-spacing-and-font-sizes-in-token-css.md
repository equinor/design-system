# Use rem for spacing and font sizes in the token CSS bundle

- **Status:** Accepted
- **Date:** 2026-11-12 (rem decided at the dev/design alignment meeting on 2026-10-29, the conversion path decided on 2026-11-12 in [#5685](https://github.com/equinor/design-system/issues/5685))
- **Decision makers:** Edvard Bjørgen (Design Lead), EDS Core Team
- **Scope:** Tokens

## Context

The Tokens Studio pipeline ([ADR-0011](0011-adopt-tokens-studio-platform-pipeline.md)) exports spacing and font sizes in px. For example, `--eds-primitives-type-scale-inter-400-font-size` is `14px` and `--eds-primitives-spacing-125` is `20px`. The legacy pipeline in `eds-tokens-build` gave the same kinds of values in rem through its `pxToRem` transform ([#3494](https://github.com/equinor/design-system/pull/3494)). No decision to move to px was recorded: ADR-0011 and the CSS bundle in [ADR-0010](0010-single-bundled-css-entry-for-eds-tokens-3.md) do not mention units. [ADR-0007](0007-token-variable-architecture-spacing-typography.md) and [ADR-0027](0027-token-variable-architecture-typography-roles.md) still name the spacing primitives by the rem-relative convention `round(px / 16 × 100)`, which assumes a 16px root font size.

The unit decides what happens when a user sets a larger default font size in the browser settings. A length in rem grows with that setting. A length in px stays the same. Browser zoom scales both units, so text can be enlarged to 200% (WCAG 2.1 SC 1.4.4) either way.

When #5685 was opened, the CSS export had 84 px values: 43 spacing primitives, 22 font-size primitives, 16 shadow lengths and three copies of the pill radius (`9999px`). Line heights and corner radii have no px values of their own. All 12 line-height primitives and the corner radii alias spacing primitives, as in `--eds-primitives-lineheight-scale-500-default: var(--eds-primitives-spacing-150)`, so they take the unit of spacing.

The TypeScript export has unitless numbers for React Native ([ADR-0033](./0033-token-code-output-architecture-tokens-studio-typescript-export.md)), so the question is only about the CSS.

## Decision Drivers

- Text and the space around it must grow together when a user sets a larger default font size, so that line heights keep up with font sizes
- The unit must be fixed before `eds-core-react` 3.0.0 is released, because changing it afterwards changes the rendered size of every component for users with a different default font size
- Designers who edit primitives in Tokens Studio should not have to change how they work
- The TypeScript export must keep unitless px numbers for React Native
- A token added or renamed in Tokens Studio must not ship in the wrong unit without anyone noticing

## Options Considered

### Option 1: Keep px

Publish the values as Tokens Studio exports them.

**Pros:**

- No change to the pipeline or to the bundle
- What Studio shows, the DTCG export and the CSS all agree

**Cons:**

- Ignores the user's default font size, which the 2.x tokens respected
- Consumers moving from the 2.x tokens get px where they had rem

### Option 2: Author the values in rem in Tokens Studio

Edit the 65 spacing and font-size primitives to rem in Studio. According to the [Tokens Studio System Values page](https://documentation-v2.tokens.studio/tokens/system-values.html), the CSS export keeps rem as authored, Figma variables get a number resolved against `@system.baseFontSize`, and the DTCG export keeps the unit.

**Pros:**

- The unit is set in one place, so Studio, the DTCG export and the CSS agree

**Cons:**

- Designers read `0.875rem` in Studio where they read `14px` today
- The TypeScript generator fails on rem and has to multiply by the base to keep unitless numbers
- The Studio documentation says token maths that mixes rem and px can come out in px, and `rounded-outer` is exported as an unevaluated `calc()`, so the first export needs checking
- Not tried on a Studio branch

### Option 3: Convert to rem when the bundle is built (chosen)

`generate-css-bundle.mjs` rewrites the spacing and font-size primitives from px to rem in memory while it builds `variables.css`, with a 16px base. The script already appends the generic font family in the same way ([#5701](https://github.com/equinor/design-system/issues/5701)). Studio, Figma, the export files and the TypeScript export keep px.

**Pros:**

- Nothing changes in Studio or Figma, and designers keep working in px
- The TypeScript generator keeps reading px
- Every value divided by 16 has at most four decimals (3px is `0.1875rem`, 37px is `2.3125rem`), so nothing is rounded

**Cons:**

- The published CSS uses a unit that Studio and the DTCG export do not show
- The script matches token names, and those names can drift from the export

## Decision

**Option 3.** The CSS bundle gives spacing and font sizes in rem, converted by the bundle script with a base of 16px. Line heights and corner radii become rem with spacing, because they alias the spacing primitives. Using one unit for all three keeps a line height in step with its font size when the user's default font size changes.

Shadow lengths and the pill radius stay in px. A shadow is a visual effect and does not need to grow with text. `9999px` is a sentinel value that rounds any element into a pill, and converting it would give `624.9375rem` with the same effect.

The conversion fails the build when the bundle contains a px value that is neither converted nor on the list of values that stay px. A value that would need rounding fails the build too.

The comparison in #5685 put the choice between Options 2 and 3 down to whether the designers who edit primitives in Studio are fine reading rem. Option 3 keeps px for them and needs no change to the TypeScript generator. The cost is a step between Studio and the CSS that anyone comparing the two has to know about.

### Consequences

- Good, because spacing, line heights and font sizes follow the default font size the user has set, as they did with the 2.x tokens
- Good, because Studio, Figma and the TypeScript export do not change
- Good, because the spacing primitive names now read as their rem values: `spacing-125` is `1.25rem`. Names that were rounded, such as `spacing-12` (`0.125rem`), are the exception
- Bad, because the CSS bundle and the Studio preview show different units for the same token, so the step has to be documented where people compare them
- Bad, because an app that changes the root font size, for example with `html { font-size: 62.5% }`, scales every EDS spacing and font size with it. The 2.x tokens behaved the same way
- Bad, because the granular files under `./next/css/*` stay in px unless the script also rewrites them. This is the same gap as the font fallback in #5701, and nothing in the repository imports those files
- Neutral: code that reads values from the bundle and expects px, such as the spacing reference generator in the docs and `eds-cli`, has to read rem

### Confirmation

- The bundle step fails on a px value that is not converted and not on the list of values that stay px
- The `eds-tokens` tests check the committed bundle: no px outside that list, and a sample of converted values
- The Tokens Studio release workflow runs the bundle step, so every release is checked

## Related

- [#5685](https://github.com/equinor/design-system/issues/5685): the question, the two paths and the decision
- [ADR-0010](0010-single-bundled-css-entry-for-eds-tokens-3.md): the bundled CSS entry this conversion is applied to
- [ADR-0033](./0033-token-code-output-architecture-tokens-studio-typescript-export.md): the TypeScript export, which keeps unitless numbers
- [ADR-0027](0027-token-variable-architecture-typography-roles.md): the spacing primitive naming convention
- [#5701](https://github.com/equinor/design-system/issues/5701): the font fallback, which the bundle script adds in memory in the same way
- [#3494](https://github.com/equinor/design-system/pull/3494): the `pxToRem` transform in the legacy pipeline
