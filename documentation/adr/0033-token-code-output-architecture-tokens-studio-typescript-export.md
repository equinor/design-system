# Token code output architecture with the TypeScript tokens from the Tokens Studio export

- **Status:** Accepted
- **Date:** 2026-12-15
- **Decision makers:** EDS Core Team
- **Scope:** Tokens

## Context

This record supersedes [ADR-0008](./0008-generate-ts-tokens-from-studio-exports.md) and [ADR-0028](./0028-token-code-output-architecture-typography-roles.md). ADR-0008 decided that the repository generates the TypeScript tokens itself, by combining the DTCG and CSS exports in `generate-ts-tokens.mjs`, because Tokens Studio had no TypeScript export. The platform has one now, and [#5930](https://github.com/equinor/design-system/pull/5930) replaced the converter with it: the saved `EDS-Typescript` export builds one file per colour scheme and density, and a check step in the repository compares every token with the DTCG export before it publishes the files. [#5929](https://github.com/equinor/design-system/pull/5929) moved the release and backup workflows to `studio pull`, which reads the export IDs from `.studio.json`.

ADR-0028 describes the converter in several places. Point 2 names it as the TypeScript step, point 4 calls the per-selection files "decided, implementation pending", point 7 lists `ts/*` modules that no longer exist, and the Confirmation looks for the export IDs in the workflows. The template asks for a full replacement, so this record restates ADR-0028 with these changes:

- **TypeScript output (points 2, 3, 4, 7 and 8):** the TypeScript comes from the platform's TypeScript export and is checked against the DTCG export by `$type`. The six per-selection files from point 4 are published, and the published contract in point 7 is the semantic layer in those six files, with each shadow as a `boxShadow` string and a `layers` list.
- **Export settings:** the settings of the TypeScript export that the decision depends on, and the ones `.studio.json` overrides, are listed in § Export settings this decision depends on.
- **Sync (point 1 and Confirmation):** one `studio pull` writes every output, and the export IDs are in `.studio.json`.
- **CSS (point 6):** the colour-scheme rules for `data-color-scheme="auto"` and the CSS `color-scheme` property, which the bundle step adds after the scheme files ([#5795](https://github.com/equinor/design-system/issues/5795), [#6009](https://github.com/equinor/design-system/pull/6009)), become a third post-export step. [ADR-0010](./0010-single-bundled-css-entry-for-eds-tokens-3.md) records the behaviour in its amendment of 2026-12-08.
- **Reasoning:** Option 1 is rewritten for the platform export, the converter and an unchecked platform export are added as Options 7 and 8, and the ownership driver now says that the team owns the checks that publish the TypeScript, while the platform generates it.

The point numbering in § Decision follows ADR-0028, so "ADR-0028 point 6" becomes "ADR-0033 point 6" in a reference. Everything else is carried over from ADR-0028. Details that change often, such as file paths, export IDs and setting values, are kept in [`TOKENS_STUDIO.md`](../agent-instructions/TOKENS_STUDIO.md), and the mechanics in the headers of the scripts in `packages/eds-tokens/scripts/`.

This ADR defines the **code and output layer** of the redefined token system: how the repository consumes the token structure from [ADR-0027](./0027-token-variable-architecture-typography-roles.md), and the shape of what it produces, namely the CSS custom properties, the CSS bundle and the TypeScript files. Two neighbouring ADRs own adjacent decisions: [ADR-0011](./0011-adopt-tokens-studio-platform-pipeline.md) decides the pipeline itself (trigger, auth and backup), and ADR-0010 decides the single bundled CSS entry and the behaviour the bundle step adds. The output replaces the legacy Figma REST and Style Dictionary build documented in [`TOKEN_SYSTEM_GUIDE.md`](../how-to/TOKEN_SYSTEM_GUIDE.md), which had no CI/CD (built locally, then shipped) and accumulated silent drift and zombie tokens ([#5108](https://github.com/equinor/design-system/issues/5108)).

### What the spike and the move to the platform export showed

- **The export works for React Native** ([#5464](https://github.com/equinor/design-system/issues/5464), [design-system-internal#313](https://github.com/equinor/design-system-internal/discussions/313)). Two mobile components, Badge and Divider, were pointed at the platform's TypeScript export instead of the generated files. Both rendered correctly, switching colour scheme and density worked, and the 11 existing tests passed unchanged. The first version of the export had eight defects, among them colours outside sRGB with invalid channels, dimensions and numbers as strings, shadows joined into one string and kebab-case keys. A later export version fixed all eight. The last objection, that the export was only a download in the Studio UI, was corrected on 29 September 2026: the CLI produces it like any other saved export.
- **The values match the converter's, apart from colours outside sRGB** ([#5552](https://github.com/equinor/design-system/issues/5552), [design-system-internal#323](https://github.com/equinor/design-system-internal/discussions/323)). With the settings in § Export settings this decision depends on, the export has no `px` strings, no numbers as strings and no `oklch()`, `color(srgb …)`, `calc(`, `pow(` or `var(`. `selections: included` builds all six colour scheme and density files in one run, with values identical to six separate runs. Across the six variants (1,013 values each, without the `foundation` and `input` sets and with keys such as `2xl` renamed), every spacing, typography, density and corner radius value was identical to the converter's output. The shadows differed in shape. 37 distinct colour tints differed slightly, because the platform's gamut mapping rounds differently from the converter's ([design-system-internal#324](https://github.com/equinor/design-system-internal/discussions/324)), and the contrast check in [#5528](https://github.com/equinor/design-system/issues/5528) found no result that changed.
- **What stays in the repository.** No export setting leaves out the hidden collections and the `foundation` and `input` sets, or writes a shadow as CSS text as well as a list of layers, so the repository does these two things. It also renames keys that start with a digit (`2xl` to `twoXl`, point 3), and checks every value before the release PR opens, because that PR gets no CI.

## Decision Drivers

- **One evaluation source.** CSS and TypeScript output must descend from the same evaluation of the token source, so that structure and source values cannot drift apart. Rendered colour values still differ by design between the two formats (see Consequences).
- **Unattended CI with loud failures.** The pipeline runs on Tokens Studio releases without a human watching, and the release PR gets no CI. Anything unexpected must fail the run before the PR opens and never produce silently wrong output.
- **React Native compatibility.** The mobile library, `packages/eds-mobile-components`, consumes the TypeScript files ([#5495](https://github.com/equinor/design-system/issues/5495)), so values must be ones React Native can parse: hex colours instead of `oklch()`, and unitless numbers instead of `px` strings.
- **Consumer overridability without specificity fights.** Products override token values, and the output must make that easy and predictable.
- **Refactor-safe publish boundary.** Code consumes only the mode-free semantic layer (ADR-0027), so restructuring the mode-bearing internals must not break consumers.
- **Team ownership.** The team must understand and own every stage (#5108), with no opaque generated tooling. Since the platform generates the TypeScript, the stages the team owns are the export configurations, the workflows and the checks that decide what is published, and the team can read each of them.

## Options Considered

### Option 1: Consume the Tokens Studio exports, with the TypeScript from the platform's TypeScript export, checked in the repository (chosen)

One `studio pull` writes the raw token sets and the saved CSS, DTCG and TypeScript exports. A check step compares every token of the TypeScript export with the DTCG export by `$type`, and publishes the semantic set as one file per colour scheme and density.

**Pros:**

- The platform evaluates every export, so the repository maintains no formula engine, reference resolver or gamut mapping. The converter that this replaces was about 840 lines.
- The settings live in the saved export configuration in Tokens Studio, so the TypeScript export is adjusted in one place, as the CSS export already was.
- The check step is short, has no dependencies, and fails the run on a missing, unknown or unevaluated token.

**Cons:**

- The TypeScript depends on the platform's export: its shape, field names and gamut mapping change when Tokens Studio changes them.
- The check step cannot see every setting. A clipped colour is valid hex too (see Consequences).

### Option 2: Keep Style Dictionary on the pulled raw token sets (rejected)

**Pros:**

- Familiar tooling and formats.

**Cons:**

- The raw sets contain unevaluated colour formulas Style Dictionary cannot compute, and it keeps the dependency the new pipeline exists to retire. Rejected in ADR-0008.

### Option 3: Keep syncing from Figma variables via the REST API (rejected)

**Pros:**

- No new platform dependency.

**Cons:**

- Figma is no longer the source of truth. ADR-0027 (as ADR-0007 before it) makes Tokens Studio canonical, with Figma variables synced from it, and building the pipeline on the synced copy would bring back the drift the redesign removes.

### Option 4: Wrap the published CSS bundle in `@layer eds-tokens` (chosen)

**Pros:**

- Consumer overrides win by design: unlayered author CSS always beats layered styles, so products override tokens with a plain unlayered rule such as `:root { --eds-*: … }`, with no specificity fights. Overrides that should reach colour-scheme and density subtrees need the same selector list as the semantic layer (see Consequences).
- Consistent with EDS 2.0 components, which ship in the `eds-components` layer behind the explicit `@layer eds-tokens-legacy, eds-tokens, eds-elements, eds-components;` order statement from point 6.

**Cons:**

- The wrap is a post-export step we own, because the platform's CSS export cannot emit `@layer`.
- Unlayered _legacy_ stylesheets also beat the layer (see Consequences).

### Option 5: Ship the CSS export as it is, with bare selectors and no layer (rejected)

**Pros:**

- No post-export step.

**Cons:**

- Token declarations at `:root` and `[data-*]` specificity compete with consumer CSS unpredictably, and the output would stay outside the layer order the components declare.

### Option 6: Post-process selectors with `:where()` (rejected)

**Pros:**

- Zero specificity, so the tokens are as easy to override as possible.

**Cons:**

- Zero specificity makes the tokens easy to override, but they stay unlayered. They still beat every layered EDS rule, including any `eds-components` rule that sets the same custom property, and they still tie with consumer rules that have zero specificity (`*`, `:where()`), where source order decides. `@layer` puts the tokens below both the components and all unlayered consumer CSS, whatever the specificity. Inside the bundle, mode files depend on source order with either option (point 6).

### Option 7: Keep generating the TypeScript from the DTCG and CSS exports (rejected, the decision of ADR-0008)

The converter took the token tree and `$type` from the DTCG export and the evaluated values from the CSS export, resolved the `var()` chains for each colour scheme and density, gamut-mapped `oklch()` to hex and turned `px` into unitless numbers.

**Pros:**

- The gamut mapping is under our control. Against the colorjs.io reference, the converter's values were closer than the platform's for 35 of the 37 tints where the two differ (design-system-internal#323).
- No dependency on the platform's TypeScript format.

**Cons:**

- The repository maintains a CSS parser, a `var()` resolver and a gamut-mapping implementation that has to follow the CSS Color 4 algorithm, for values the platform already computes.
- ADR-0008 chose it because the platform had no TypeScript export, and it rejected the platform's resolved-tokens API only because the `studio` CLI did not expose it. The platform has a TypeScript export now, and the CLI runs it like the other saved exports.

### Option 8: Publish the platform's TypeScript export as it comes (rejected)

**Pros:**

- No step in the repository at all.

**Cons:**

- Nothing would fail the release on an unevaluated or wrongly typed value, and the release PR gets no CI.
- Keys that start with a digit stay quoted (`spacing['2xl']`) as the export is saved. Its `naming.leadingDigits` setting can spell them out, but it only warns when two keys get the same name (point 3).
- The export carries every collection, including the primitives, density and the `foundation` and `input` palette sets, so the hidden layers would become importable API.
- A shadow arrives only as a list of layers, without the CSS text point 7 publishes.

## Decision

The pipeline consumes the Tokens Studio exports, with the TypeScript from the platform's TypeScript export, checked in the repository (Option 1), and the published CSS bundle is wrapped in `@layer eds-tokens` (Option 4). All `src/tokens/…` paths below are relative to the `packages/eds-tokens` package root, and [`TOKENS_STUDIO.md`](../agent-instructions/TOKENS_STUDIO.md) documents each step of the workflow:

```
Tokens Studio release
  └─ CI trigger (ADR-0011)
       └─ tokens_studio_release.yaml
            ├─ studio pull            → src/tokens/raw/        (raw sets)
            │                         → src/tokens/css/        (EDS-CSS, evaluated values)
            │                         → src/tokens/dtcg/       (EDS-DTCG, structure + $type)
            │                         → src/tokens/ts-export/  (EDS-Typescript, git-ignored)
            ├─ strip:internal-token-sets                       (foundation, input)
            ├─ build:ts-modules       → src/tokens/ts/         (checked against DTCG, point 4)
            ├─ generate:css-bundle    → src/tokens/css/variables.css
            │                            (scope widening, file order, colour-scheme rules,
            │                             layer wrap: point 6)
            ├─ checks on the built CSS and the TypeScript      (Confirmation)
            └─ release PR → release-please → npm publish
```

The committed CSS is therefore **not byte-identical to the Studio export**. The strip step removes the `foundation` and `input` sets, one post-export step rewrites the selectors of the semantic files, the density base and the light colour scheme, and the bundle step decides the file order and adds rules of its own (point 6). The committed TypeScript is a checked subset of the platform's export with renamed keys (points 3, 4 and 7). All of these steps are code-owned (point 8).

1. **Source of truth and sync, decided in ADR-0011.** Tokens Studio is canonical (ADR-0027) and the repository is a pull-based consumer. The release-triggered, OIDC-authenticated pipeline (trigger event, auth model and the hourly `tokens-studio-backup` recovery branch) is decided in [ADR-0011](./0011-adopt-tokens-studio-platform-pipeline.md) and documented in [`TOKENS_STUDIO.md`](../agent-instructions/TOKENS_STUDIO.md). One `studio pull` writes every output that `.studio.json` lists ([#5929](https://github.com/equinor/design-system/pull/5929)), and `.studio.json` references each saved export by ID instead of by name, so a rename in the Studio UI cannot break the run. This ADR takes that pipeline as given and decides the shape of what it produces.

2. **Output targets: four outputs from one release.** One `studio pull` of a release writes the **raw token sets** (`src/tokens/raw/`, reference and recovery) and three saved exports, which the platform evaluates from the same source: the **CSS export** (`src/tokens/css/`, evaluated values that keep the aliases as `var()` references), the **DTCG export** (`src/tokens/dtcg/`, the token tree with `$type` metadata, used for interchange and as the checklist in point 4) and the **TypeScript export** (`src/tokens/ts-export/`, git-ignored, resolved for each colour scheme and density). The published **TypeScript files** (`src/tokens/ts/`) are built from the TypeScript export by `packages/eds-tokens/scripts/build-ts-modules.mjs`, and no value in them comes from another export. The committed directories `src/tokens/{raw,css,dtcg,ts}` are generated output and are **never edited by hand**. The format list stays open: a further platform, for example Swift or Jetpack Compose, must not require the token shape to change. The platform has exports for both (#5464), and the route a further platform takes is decided when one is added.

3. **Path → naming transform.** One deterministic mapping from token path to both output names:
   - **CSS:** `eds` prefix and the path segments joined with `-`: `background/interactive/accent/emphasis/hover` → `--eds-background-interactive-accent-emphasis-hover`.
   - **TypeScript:** slashes become nested object keys, and hyphenated segments become camelCase (`corner-radius` → `cornerRadius`, `rounded-outer` → `roundedOuter`), which the export writes with its key casing setting. Digit-leading tiers become spelled-out JavaScript-safe keys (`2xl` → `twoXl`, `4xs` → `fourXs`) in `build-ts-modules.mjs`, and the step fails the run when two keys would get the same name. The export's `naming.leadingDigits: spell` setting gives the same keys, but on a collision it only warns and keeps one of the tokens, so the saved export leaves the setting at `quote` and the rename stays in the repository. The platform's export writes the tree, so the flattened CSS names never have to be parsed back into one (the ambiguity for which ADR-0008 rejected generating TypeScript from the CSS export alone).
   - Spelling fixes happen **in the Studio source** and are never papered over in a build step. The `heading` → `header` unification (ADR-0007) was made that way, before the first committed export.

4. **One complete tree per colour scheme and density.** The published TypeScript is one file per colour scheme and density, `<scheme>-<density>.ts` (six files, such as `light-comfortable.ts`), and each exports `theme` and its type `Theme`. Each file is a complete, self-contained tree resolved for its own selection, with no cross-file references for consumers to assemble, so the density-dependent semantic values (spacing, corner radius and typography) are correct in every file, and an app imports the file for the mode it renders. The platform builds every file in one run with `selections: included` ([#5930](https://github.com/equinor/design-system/pull/5930)), so a colour scheme or density added in Studio gives a new file without a change here. Before anything is written, `build-ts-modules.mjs` checks every file against the DTCG export, which lists every token with its `$type` and is used only as a checklist:
   - every token the DTCG export names has to be in the file, and every token in the file has to be named by the DTCG export, so a new or renamed set stops the run instead of shipping unreviewed
   - every value is checked by its `$type`: a colour is hex, a dimension, font size, line height, font weight, number or duration is a finite number, a font family is a plain string, and a shadow is a list of layers with plain numbers and a hex colour. A `$type` that no check covers fails the run
   - the colour schemes and densities come from the DTCG export, so a selection the TypeScript export does not build, or one it builds that the DTCG export lacks, fails the run

   A problem fails the run and writes nothing, so a release PR never carries a half-updated set of files. The resolution check the converter gave as a side effect is kept for the CSS export: `check:css:references` fails the run on a `var()` that points at an undeclared name, or on a chain of references that loops.

   Mode-as-file is a deliberate divergence from the mode-as-key shape requested for React Native in the [PR #5178 review](https://github.com/equinor/design-system/pull/5178#pullrequestreview-4865110798), where density is a top-level object key and a provider reads `spacing[density].md`. An app that pins one mode imports one file and tree-shakes the rest, while a runtime provider can still assemble the keyed object by importing every file. The reverse derivation, splitting a keyed object back into tree-shakeable modules, is not possible.

5. **Typography output per role.** The output carries the typography tokens of the three roles in ADR-0027 as the semantic layer defines them, `typography/{header,label,body}/{size}/{font-size,line-height}`, with `font-family/*` and `font-weight/*` beside them. It does not compose them into text styles. ADR-0027 (point 7) composes each text style from a size ramp, a weight and a family, and each platform applies that composition in its own components: the web in its element and component CSS ([ADR-0029](./0029-typography-approach-for-eds-2-web.md)), and React Native in the Typography component in `packages/eds-mobile-components`. The output therefore ships no composed per-role trees and no React Native `textStyle` objects, and no build step has typography logic.

   Body is a token like every other role. Its font size and line-height come from the `typography/body/*` tokens, so no build step computes a ratio or owns a typography value.

6. **CSS specificity: `@layer eds-tokens`.** The raw CSS export files stay unlayered generated artifacts; the **published bundle** wraps them in `@layer eds-tokens`, ordered before the component layers. Both the tokens bundle and the components bundle open with the same order statement, `@layer eds-tokens-legacy, eds-tokens, eds-elements, eds-components;`, because layer order is fixed by the first appearance of each layer name and a later statement only appends the names it introduces. A components bundle that declared only `eds-elements, eds-components` before importing a wrapped token bundle would make `eds-tokens` the last, highest-priority layer. `eds-tokens-legacy` is where the stylesheets that load the 2.x bundle alongside this one put it, so the names the two share resolve from this bundle; both statements name it for the reason just given, and it disappears with the legacy bundle at the `./css/variables` repoint. Three post-export steps sit between the Studio export and the published bundle, and this ADR owns all three:
   - **Scope widening.** Every semantic file (`src/tokens/css/semantic/*.css`) is widened from `:root` to `:root, [data-color-scheme], [data-density]`, and the density base (`src/tokens/css/density/comfortable.css`) from `:root` to `:root, [data-density="comfortable"]`. Custom properties substitute where they are _declared_. Declared only at `:root`, the semantic layer resolves once for the whole page, so neither a colour-scheme subtree ([#5226](https://github.com/equinor/design-system/issues/5226)) nor a density subtree ([#5247](https://github.com/equinor/design-system/issues/5247), widened in [#5568](https://github.com/equinor/design-system/pull/5568)) reaches it. The widened density base lets `data-density="comfortable"` inside a Compact subtree get the Comfortable values back. The light colour scheme (`src/tokens/css/color-scheme/light.css`) is widened from `[data-color-scheme="light"]` to `:root, [data-color-scheme="light"]`, so a page with no `data-color-scheme` renders light instead of unresolved colours ([#5795](https://github.com/equinor/design-system/issues/5795)); the bundler puts it before `dark.css`, because `:root` and `[data-color-scheme="dark"]` have equal specificity. Nothing else is widened: the export's `rootSelector` is global across all non-dimensional layers, and widening the density base to every `[data-color-scheme]` or `[data-density]` element would clobber a `[data-density]` ancestor's values, which is why the base only gets its own attribute value. The bundler fails if any of the widenings is missing.
   - **Bundle file order.** Inside the layer, mode files win by **source order**. `[data-density='compact']` and `:root` have equal specificity (0,1,0), so the density base comes before the compact and relaxed files. No check enforces that order, so a renamed or added density mode has to be checked against it. The **colour-scheme files come last**, after everything else. On a `[data-color-scheme]` element the widened semantic block and the scheme block apply at equal specificity, so if the two ever declare the same name, the scheme value must win by source order, or the self-referential focus-ring bug in Consequences comes back. Source order only helps where both blocks match: on an element that carries only `data-density` the scheme block does not apply, and the duplicate-name check (Confirmation) is the only guard. Both orders are invariants of this ADR, so a bundler change or the layer wrap has to keep them.
   - **Colour-scheme rules.** After the colour-scheme files, the bundler adds rules the export cannot write ([#5795](https://github.com/equinor/design-system/issues/5795)): the CSS `color-scheme` property on the selectors of each scheme, and `data-color-scheme="auto"`, a copy of the light declarations followed by a copy of the dark declarations inside `@media (prefers-color-scheme: dark)`. Every one of these selectors has the specificity of `:root`, so the rules come after `dark.css`, and the dark copy comes after the light one. The light copy has no condition, so an `auto` subtree inside a dark page turns light when the operating system is light. The export cannot write them because every token becomes a custom property, and its `condition` strategy replaces a mode's attribute selector instead of adding to it. Whether the bundle follows the operating system at all is decided in [ADR-0010](./0010-single-bundled-css-entry-for-eds-tokens-3.md): only where the app sets `auto`.

   This point decides the wrap, which ADR-0010 records among the behaviour the bundle step adds of its own. ADR-0010 also records the generic font family the bundle step appends to the family declarations, and [ADR-0031](./0031-rem-for-spacing-and-font-sizes-in-token-css.md) decides the conversion of spacing and font sizes to rem in the same step. Each of these steps is deterministic, so the bundle stays a pure function of the source files.

7. **Publish boundary: the mode-free semantic layer is the contract.** ADR-0027 (point 3) hides primitives, density and font: no consumer targets a primitive or a mode-bearing variable directly. This ADR makes that boundary explicit for the generated output, because the artifacts necessarily carry more names than the contract.

   **Published contract:** the mode-free semantic names in CSS, and their TypeScript twins, which are the tokens of the semantic set in the per-selection files from point 4. A finished shadow is published in every file as `elevation.high` and `elevation.low`, each an object with a `boxShadow` string and a `layers` list in the platform's field names (`offsetX`, `offsetY`, `blur`, `spread`, `color`, `inset`). The TypeScript values are resolved, so unlike the CSS bundle nothing needs the hidden collections at runtime, and every file carries the correct density values under the semantic names. ADR-0028 published the per-density trees (`ts/density/*`) as a temporary exception to ADR-0027 point 3, because the semantic modules carried only the `comfortable` values; the per-selection files end that exception.

   **Internal:** everything else. The scheme, primitive, density and font-collection custom properties are physically present in the published CSS bundle, because `var()` resolution is late-bound and every name a semantic alias references must exist at runtime. They exist for resolution only: they can be renamed or restructured in any release without notice, and consumer code (human **or agent**) must never reference them. In TypeScript, the hidden collections (the primitives, density, the colour ladders, the font set and the loose parts of a shadow) and the `foundation` and `input` sets are checked by point 4 and left out of the published files, and the platform's export itself stays git-ignored. The font values ship in the semantic set as `fontFamily` and `fontWeight`, the TypeScript twins of the published `--eds-font-family-*` and `--eds-font-weight-*` names, so consumers have one source for each value.

   Documentation presents only the contract surface, and the 3.0.0 `exports` map must not expose the internal directories (ADR-0010's granular-stays-internal decision). The beta line's `./next/{css,dtcg,ts}/*` wildcards ([ADR-0009](./0009-temporary-next-subpaths-for-eds-tokens-beta.md)) predate this boundary and disappear at the flip.

8. **Ownership boundary.** Design owns the variable structure (primitive, mapping and semantic) and the text-style layer (ADR-0027), including every typography value. Code owns everything downstream: the saved export configurations and the settings `.studio.json` overrides, the pipeline workflows, the checks that publish the TypeScript and the bundle steps. The platform computes the values in every export, and the team decides which of them are published and fails the run when one is wrong. No ratio-derived values are planned for code.

### Export settings this decision depends on

Option 1 depends on these settings of the saved `EDS-Typescript` export. [`TOKENS_STUDIO.md`](../agent-instructions/TOKENS_STUDIO.md) has the export ID and the current values.

| Setting      | Value          | What depends on it                                                                                                              |
| ------------ | -------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `shapes`     | `theme-object` | One `theme` object per file, which point 4 publishes as `theme`                                                                 |
| `keyCasing`  | `camelCase`    | The TypeScript names in point 3                                                                                                 |
| `colorSpace` | `hex`          | Hex colours, which React Native reads                                                                                           |
| `gamut`      | `auto`         | A colour outside sRGB is moved to the nearest one at the same lightness and hue (CSS Color 4), instead of clipping each channel |
| `values`     | `typed`        | Plain numbers without units, and shadows as lists of layers                                                                     |
| `selections` | `included`     | One file per colour scheme and density from one run (point 4)                                                                   |

The first five come from the saved export in Tokens Studio, where `gamut` is left unset, which means `auto`. `selections` is set in `.studio.json` as a local option on the output, together with the CommonJS module format and two options that turn off the declarations and the `package.json` the export would otherwise write (pnpm would treat a `package.json` inside the workspace as a package). The check in point 4 fails the run when a change to `keyCasing`, `colorSpace`, `values` or `selections` reaches the files, because it then finds a kebab-case key, a colour that is not hex, a unit string or a missing selection. It cannot see `gamut`, because a clipped colour is valid hex too (see Consequences).

### Consequences

- Good, because token structure and source values cannot drift between CSS and TypeScript: both come from the platform's evaluation of the same release, and the check step fails the run when the TypeScript and DTCG exports disagree on a token. One deliberate exception: **rendered colour differs by format**. CSS ships wide-gamut `oklch()`, while TypeScript ships sRGB hex through the platform's gamut mapping, so colour steps outside the sRGB gamut (high-chroma reds and oranges at high lightness, and the lightest blues, worst in dark mode) render visibly differently on web and React Native.
- Good, because the repository no longer maintains a CSS parser, a `var()` resolver or a gamut-mapping implementation for the TypeScript. The check step reads the values and decides whether to publish them.
- Good, because consumer overrides need no specificity fights: unlayered author CSS beats `@layer eds-tokens` by design.
- Good, because the team owns every step that decides what is published: the saved export configurations, plain workflows and a check step without dependencies, as the #5108 driver asks.
- Good, because a new colour scheme or density in the source gives a new file without a change here, and a disagreement between the TypeScript and DTCG exports about the variants fails the run instead of being dropped.
- Good, because the TypeScript files contain only the semantic set, so a TypeScript consumer cannot import a hidden collection (point 7).
- Good, because every typography value in the output traces to a Studio token, and no build step has typography logic of its own (point 5).
- Bad, because generated names follow the Studio source (point 3), so a rename in Studio reaches consumers as a breaking change in the next release, as the ADR-0027 renames did: `--eds-typography-ui-*` became `--eds-typography-label-*` and `--eds-font-weight-bolder` became `--eds-font-weight-medium`.
- Bad, because the published TypeScript layout changed once on the beta line ([#5930](https://github.com/equinor/design-system/pull/5930), a breaking change): the modules by token set were removed, and the `layers` of a shadow use the platform's field names instead of React Native's older shadow fields. React Native 0.88 draws the `boxShadow` string as it is, so mobile needs no rename (#5495).
- Bad, because the TypeScript depends on the platform's export: its shape, field names and gamut mapping change when Tokens Studio changes them. The check step stops the run when a change reaches the keys, the value types or the selections, and lets a change that only moves a colour through. The platform's gamut mapping already gives different values from the converter's for 37 tints, and against the colorjs.io reference the converter was closer for 35 of them (design-system-internal#323). The platform's values are accepted: [#5506](https://github.com/equinor/design-system/issues/5506) kept the colours outside sRGB as authored and left their conversion for mobile to the export, and [#5528](https://github.com/equinor/design-system/issues/5528) found that the export's gamut mapping changes no contrast result, so #5930 publishes them. A change of `gamut` from `auto` to `clip` would pass the check as well, so the colour diff in the release PR is where it shows.
- Bad, because **unlayered legacy stylesheets also beat the layer**: if the legacy bundle (`@equinor/eds-tokens/css/variables`) loads in the same app as the layered bundle, every `--eds-*` name the two share resolves to the legacy value, whatever the import order. The duplicate-name check keeps the shared names to a known list (Confirmation). Every stylesheet in this repository that loads both bundles imports the legacy one into `eds-tokens-legacy`, which a test checks ([#5423](https://github.com/equinor/design-system/issues/5423)); a consumer outside this repository has to do the same, or keep the legacy values.
- Bad, because an override on `:root` alone stops at the first `[data-color-scheme]` or `[data-density]` element: the semantic layer is declared again there (point 6), and a declared value beats an inherited one whatever its layer. Overrides meant to reach those subtrees must use the same selector list, `:root, [data-color-scheme], [data-density]`.
- Bad, because the CSS name transform is **not injective**: both `.` and `-` in token paths flatten to `-`, so distinct tokens can end up with the same custom property. It has happened inside the new output: semantic `border.focus` flattened to the same name as scheme `border-focus`, and where the one aliased the other the declaration was self-referential (`--eds-border-focus: var(--eds-border-focus)`) and resolved to nothing, which broke the focus ring in the Button and Chip token migrations ([#5222](https://github.com/equinor/design-system/pull/5222), [#5225](https://github.com/equinor/design-system/pull/5225)). The semantic restructure released in [#5280](https://github.com/equinor/design-system/pull/5280) removed those names, but that was a change of token content, and the transform can produce the same bug with any new token name. **Platform-side tooling does not show this:** Tokens Studio resolves by token _name_, where `border.focus` and `border-focus` are distinct, so `studio` previews look healthy while the built CSS is broken. Verification must run on the **built CSS output**.
- Bad, because the layer wrap, the scope widening and the bundle order are pinned to the CSS export configuration's shape (file layout, `eds` prefix, kebab casing, base density), and the check step to the DTCG export's layout (the `semantic`, `color-scheme` and `density` folders) and to the TypeScript export settings above. Changing those in Studio requires a matching change here.
- Bad, because layer order **inverts for `!important`** (earlier layers win): token sheets must never contain `!important`, or overrides stop working the way point 6 describes.
- Neutral: browser support is not a new constraint. `@layer` has been baseline since 2022, and the output already requires newer support (`oklch()`).

### Confirmation

- The release workflow runs on every Tokens Studio release. `build:ts-modules` fails the run, and writes nothing, on a missing or unknown token, a value of the wrong type or not evaluated, a `$type` no check covers, or a missing or unexpected selection; `check:css:references` fails it on an unresolved or looping `var()`. A failed run opens no PR and alerts via the Slack step. `src/__tests__/build-ts-modules.test.ts` runs the check step against a small stand-in for the exports, for the published layout and for each of these failures.
- Code review rejects hand edits to the generated directories (`src/tokens/{raw,css,dtcg,ts}`).
- The saved exports are referenced by ID in `.studio.json` (`outputs.<name>.use.id`), which is committed and reviewed, and `studio pull` reads them from there (ADR-0011).
- A **duplicate-name and self-reference check on the built CSS output** gates the release workflow with a non-zero exit ([#5407](https://github.com/equinor/design-system/issues/5407)): `packages/eds-tokens/scripts/assert-no-duplicate-names.mjs` runs in `tokens_studio_release.yaml` after the bundle step and before the PR is created, so a colliding export opens no PR at all. The `generate:css-bundle` package script chains it too, so a local pipeline run is held to the same guard. It catches flattening collisions inside the new output (the `border.focus` and `border-focus` class, whether as a self-referential `var()`, a redeclaration shadowed inside one block, or a name spread across two layer directories), and shared `--eds-*` names between the legacy and new outputs, against a known list that may only shrink and has to be empty before the `next/*` → `css/*` flip. Platform-side resolution cannot replace this check (see Consequences). The same assertions run over the committed artifact in `packages/eds-tokens/src/__tests__/assert-no-duplicate-names.test.ts`, so a hand edit or a merge is caught without a release run.
- The one-way reference rule (primitive → mapping → semantic, ADR-0027) is to be linted in the pipeline once the expanded colour architecture is in place. ADR-0007 and ADR-0027 leave it to code review, which will not keep up at that volume.

## Related

- Supersedes [ADR-0008](./0008-generate-ts-tokens-from-studio-exports.md) (the TypeScript converter) and [ADR-0028](./0028-token-code-output-architecture-typography-roles.md) (the output architecture, which superseded ADR-0014)
- [ADR-0027](./0027-token-variable-architecture-typography-roles.md): the token variable architecture this layer consumes, and the ownership boundary
- [ADR-0011](./0011-adopt-tokens-studio-platform-pipeline.md): the release-triggered pipeline this output architecture sits on
- [ADR-0010](./0010-single-bundled-css-entry-for-eds-tokens-3.md): the single bundled `./css/variables` entry and the behaviour the bundle step adds, including the `auto` colour scheme; pointed to by point 7 (granular stays internal)
- [ADR-0009](./0009-temporary-next-subpaths-for-eds-tokens-beta.md): the temporary `./next/*` subpaths the output ships under during the beta
- [ADR-0031](./0031-rem-for-spacing-and-font-sizes-in-token-css.md): rem for spacing and font sizes in the CSS bundle
- [`documentation/agent-instructions/TOKENS_STUDIO.md`](../agent-instructions/TOKENS_STUDIO.md): pipeline operations, the `.studio.json` outputs and the TypeScript export settings
- [`documentation/how-to/TOKEN_SYSTEM_GUIDE.md`](../how-to/TOKEN_SYSTEM_GUIDE.md): the legacy pipeline this replaces
- Issues: [#5933](https://github.com/equinor/design-system/issues/5933) (this record), [#5464](https://github.com/equinor/design-system/issues/5464) (the spike), [#5496](https://github.com/equinor/design-system/issues/5496) (revisit ADR-0008), [#5552](https://github.com/equinor/design-system/issues/5552) (the pipeline onto the platform export), [#5495](https://github.com/equinor/design-system/issues/5495) (mobile onto the TypeScript files), [#5506](https://github.com/equinor/design-system/issues/5506) (the colours outside sRGB), [#5528](https://github.com/equinor/design-system/issues/5528) (gamut mapping and contrast), [#5795](https://github.com/equinor/design-system/issues/5795) (light default, `auto` and `color-scheme`), [#5108](https://github.com/equinor/design-system/issues/5108) (pipeline rebuild), [#5423](https://github.com/equinor/design-system/issues/5423) (layer wrap, point 6), [#5407](https://github.com/equinor/design-system/issues/5407) (duplicate-name check)
- PRs: [#5929](https://github.com/equinor/design-system/pull/5929) (`studio pull` and the v2 `.studio.json`), [#5930](https://github.com/equinor/design-system/pull/5930) (the per-selection TypeScript files from the platform export), [#6009](https://github.com/equinor/design-system/pull/6009) and [#6011](https://github.com/equinor/design-system/pull/6011) (the colour-scheme rules in point 6), [#5166](https://github.com/equinor/design-system/pull/5166) (the first TypeScript generation cycle)
- Internal discussions: [design-system-internal#313](https://github.com/equinor/design-system-internal/discussions/313) (the spike and the export defects), [design-system-internal#323](https://github.com/equinor/design-system-internal/discussions/323) (findings and decisions for the move to the platform export), [design-system-internal#324](https://github.com/equinor/design-system-internal/discussions/324) (the 37 colour tints)
