# Token code / output architecture for the redefined token system, with header, label and body roles

- **Status:** Superseded by [ADR-0033](0033-token-code-output-architecture-tokens-studio-typescript-export.md)
- **Date:** 2026-10-08
- **Decision makers:** Frida Erdal (Tech Lead, carried over from ADR-0014), Edvard Bjørgen (Design Lead) and Alex (Designer) (points 5 and 8, from #5530), EDS Core Team
- **Scope:** Tokens

## Context

This record supersedes [ADR-0014](./0014-token-code-output-architecture.md). [ADR-0027](./0027-token-variable-architecture-typography-roles.md) restructured the typography this layer consumes: `ui` became `label`, body became tokens with explicit line-heights, `bolder` became `medium` and a `bold` (700) weight was added. Two points of ADR-0014 depended on the old typography: point 5 decided that the generator would derive body (this was never built), and point 8 made that derived leading code-owned. Accepted records are not edited, and the template asks for a full replacement, so this record restates ADR-0014 with these changes:

- **Typography (points 5 and 8):** body leading is a token, and the output composes no per-role typography, because each platform's components compose the text styles. Two consequences follow from this.
- **TypeScript output (points 4 and 7):** one tree per colour scheme and density; `ts/font/*` is internal because it is the Font collection ADR-0027 hides; `ts/density/*` stays published only as a temporary exception.
- **Reasoning:** a new argument for rejecting Option 6, reworded pros and cons for Options 4 and 5, a corrected explanation of layer order in point 6, and a new consequence of the scope widening for overrides on `:root`.
- **Factual corrections** where ADR-0014 no longer matched the repository on 2026-10-08: the scope widening extended in [#5568](https://github.com/equinor/design-system/pull/5568), the pipeline diagram, the mobile consumer, issue references and examples.
- **Less description of the code.** ADR-0014 described the generated output, the scripts and the release workflow in detail, and much of that went out of date as the pipeline changed. This record keeps what is decided. The mechanics are documented in [`TOKENS_STUDIO.md`](../agent-instructions/TOKENS_STUDIO.md) and in the headers of the scripts in `packages/eds-tokens/scripts/`.
- **References** that now point to ADR-0027 instead of the superseded ADR-0007.

Everything else, including the decisions in the other points, is carried over from ADR-0014.

This ADR defines the **code / output layer** of the redefined token system: how the repository consumes the token structure defined in [ADR-0027](./0027-token-variable-architecture-typography-roles.md) (which superseded ADR-0007), and the shape of what it produces — the build pipeline, the CSS custom-property output, and the TypeScript modules. It replaces the legacy Figma-REST + Style Dictionary build documented in [`documentation/how-to/TOKEN_SYSTEM_GUIDE.md`](../how-to/TOKEN_SYSTEM_GUIDE.md), which had no CI/CD (built locally, then shipped) and accumulated silent drift and zombie tokens (#5108).

ADR-0007 deliberately left this layer undecided until the first CSS/TS export cycle had run. That cycle has now run: the release pipeline (`.github/workflows/tokens_studio_release.yaml`) produces CSS, DTCG, and TypeScript output, committed to `main` under `packages/eds-tokens/src/tokens/` through a release PR. Two neighbouring ADRs own adjacent decisions and this ADR points to them rather than repeating them: [ADR-0011](./0011-adopt-tokens-studio-platform-pipeline.md) (Accepted) decides the pipeline itself — trigger, auth, backup — and [ADR-0008](./0008-generate-ts-tokens-from-studio-exports.md) records the TypeScript-generation mechanics. This ADR is the umbrella for the **output**: what the pipeline produces, its naming, its layering, and its publish boundary.

## Decision Drivers

- **One evaluation source.** CSS and TypeScript output must descend from the same evaluation of the token source — structure and source values must not be able to drift apart. (Rendered colour values still differ by design between the two formats — see Consequences.)
- **Unattended CI with loud failures.** The pipeline runs on Tokens Studio releases without a human watching; anything unexpected must fail the run, never produce silently wrong output.
- **React Native compatibility.** The mobile library (`packages/eds-mobile-components`, moved into this monorepo from the archived `equinor/design-system-mobile` in [#5138](https://github.com/equinor/design-system/issues/5138)) is to consume the TypeScript modules ([#5495](https://github.com/equinor/design-system/issues/5495) tracks the move), so values must be ones React Native can parse: hex colours, not `oklch()`, and unitless numbers, not `px` strings.
- **Consumer overridability without specificity fights.** Products override token values; the output must make that easy and predictable.
- **Refactor-safe publish boundary.** Code consumes only the mode-free semantic layer (ADR-0027); restructuring the mode-bearing internals must not break consumers.
- **Team ownership.** The team must understand and own every stage (#5108) — no opaque generated tooling.

## Options Considered

### Option 1: Consume the Tokens Studio exports, generate TypeScript locally (chosen)

Pull raw token sets and run the platform's saved CSS + DTCG export configurations via the `studio` CLI in CI; combine the two exports into TypeScript modules with our own zero-dependency script.

**Pros:**

- The platform's formula engine is the single evaluation source — CSS and TS cannot drift structurally or in source values.
- Every stage is a plain script or workflow the team owns and can read.

**Cons:**

- The codegen is pinned to the saved export configurations' shape (layout, prefix, casing).

### Option 2: Keep Style Dictionary on the pulled raw token sets (rejected)

**Pros:**

- Familiar tooling and formats.

**Cons:**

- The raw sets contain unevaluated colour formulas Style Dictionary cannot compute, and it keeps the dependency the new pipeline exists to retire. Rejected in ADR-0008.

### Option 3: Keep syncing from Figma variables via the REST API (rejected)

**Pros:**

- No new platform dependency.

**Cons:**

- Figma is no longer the source of truth — ADR-0027 (as ADR-0007 before it) makes Tokens Studio canonical, with Figma variables synced _from_ it. Building the pipeline on the synced copy reintroduces the drift the redesign removes.

### Option 4: Wrap the published CSS bundle in `@layer eds-tokens` (chosen)

**Pros:**

- Consumer overrides win by design: unlayered author CSS always beats layered styles, so products override tokens with a plain unlayered rule such as `:root { --eds-*: … }`, with no specificity fights. Overrides that should reach colour-scheme and density subtrees need the same selector list as the semantic layer (see Consequences).
- Consistent with EDS 2.0 components, which ship in the `eds-components` layer behind an explicit `@layer eds-elements, eds-components;` order statement.

**Cons:**

- The wrap is a post-processing step we own — the platform's CSS export cannot emit `@layer`.
- Unlayered _legacy_ stylesheets also beat the layer (see Consequences).

### Option 5: Ship the CSS export as-is, bare selectors, no layer (rejected)

**Pros:**

- No post-processing step.

**Cons:**

- Token declarations at `:root` / `[data-*]` specificity compete with consumer CSS unpredictably, and the output would stay outside the layer order the components declare.

### Option 6: Post-process selectors with `:where()` (rejected)

**Pros:**

- Zero specificity, maximally overridable.

**Cons:**

- Zero specificity makes the tokens easy to override, but they stay unlayered. They still beat every layered EDS rule, including any `eds-components` rule that sets the same custom property, and they still tie with consumer rules that have zero specificity (`*`, `:where()`), where source order decides. `@layer` puts the tokens below both the components and all unlayered consumer CSS, whatever the specificity. Inside the bundle, mode files depend on source order with either option (point 6).

## Decision

The pipeline consumes Tokens Studio exports and generates TypeScript locally (Option 1), and the published CSS bundle is wrapped in `@layer eds-tokens` (Option 4). All `src/tokens/…` paths below are relative to the `packages/eds-tokens` package root, and [`TOKENS_STUDIO.md`](../agent-instructions/TOKENS_STUDIO.md) documents each step of the workflow:

```
Tokens Studio release
  └─ CI trigger (ADR-0011)
       └─ tokens_studio_release.yaml
            ├─ studio tokens pull      → src/tokens/raw/    (raw sets)
            ├─ studio exports run CSS  → src/tokens/css/    (evaluated values)
            ├─ studio exports run DTCG → src/tokens/dtcg/   (structure + $type)
            ├─ generate-ts-tokens.mjs  → src/tokens/ts/     (DTCG ⨯ CSS → TS, point 4)
            ├─ generate:css-bundle     → src/tokens/css/variables.css
            │                             (scope widening, file order, layer wrap: point 6)
            ├─ duplicate-name check                         (Confirmation)
            └─ release PR → release-please → npm publish
```

The committed CSS is therefore **not byte-identical to the Studio export**: one post-export step rewrites the selectors of the semantic files and the density base before bundling (point 6), and the bundle step decides file order. Both steps are code-owned (point 8).

1. **Source of truth and sync — decided in ADR-0011.** Tokens Studio is canonical (ADR-0027) and the repository is a pull-based consumer: the release-triggered, OIDC-authenticated pipeline — trigger event, auth model, exports referenced by ID, and the hourly `tokens-studio-backup` recovery branch — is decided in [ADR-0011](./0011-adopt-tokens-studio-platform-pipeline.md) (Accepted) and operationally documented in [`documentation/agent-instructions/TOKENS_STUDIO.md`](../agent-instructions/TOKENS_STUDIO.md). This ADR takes that pipeline as given and decides the shape of what it produces.

2. **Output targets — three artifacts from one source.** The release PR commits three platform outputs and the TypeScript generated from two of them: the **raw token sets** (`src/tokens/raw/`, reference and recovery), the **CSS export** (`src/tokens/css/`, evaluated values; the only export the TypeScript generator reads values from) and the **DTCG export** (`src/tokens/dtcg/`, structural interchange with `$type` metadata). **TypeScript modules** (`src/tokens/ts/`) are generated by `packages/eds-tokens/scripts/generate-ts-tokens.mjs`, which combines the DTCG tree with the evaluated CSS values. The mechanics, the options considered and the value conversion (oklch → hex, px → unitless) are recorded in ADR-0008. All four directories are generated output and are **never edited by hand**. The format list is deliberately open-ended: further emitters, for example Swift or Jetpack Compose, hang off the same DTCG ⨯ CSS combination and must not require the token shape to change. The platform has its own Swift, Compose and TypeScript exports ([#5464](https://github.com/equinor/design-system/issues/5464)), and moving the pipeline onto the platform TypeScript export is proposed in [#5552](https://github.com/equinor/design-system/issues/5552).

3. **Path → naming transform.** One deterministic mapping from token path to both output names:
   - **CSS:** `eds` prefix + path segments joined with `-` — `background/interactive/accent/emphasis/hover` → `--eds-background-interactive-accent-emphasis-hover`.
   - **TypeScript:** slashes become nested object keys; hyphenated segments become camelCase (`corner-radius` → `cornerRadius`, `rounded-outer` → `roundedOuter`); digit-leading tiers become spelled-out JS-safe keys (`2xl` → `twoXl`, `4xs` → `fourXs`). The DTCG tree drives the nesting, so the flattened CSS names never need to be parsed back into a tree (the ambiguity that rejected CSS-only generation in ADR-0008).
   - Spelling fixes happen **in the Studio source**, never papered over in the codegen. The `heading` → `header` unification (ADR-0007) was made that way, before the first committed export.

4. **One resolved tree per mode.** Each TypeScript file is a complete, self-contained tree resolved for its own mode, with no cross-file references for consumers to assemble. Files under a dimension folder are resolved in their own variant's context (`ts/density/{compact,comfortable,relaxed}.ts`). Mode-less files are resolved once per colour scheme at the base density (`comfortable`, which must match the saved export configurations) and split per scheme **only when the resolved values differ**, so new colour schemes, and scheme divergence in a mode-less file, surface automatically. The dimensions are configured in the generator, and a new dimension folder fails the run until the generator is taught about it. Mode-as-file is a deliberate divergence from the mode-as-key shape requested for React Native in the [PR #5178 review](https://github.com/equinor/design-system/pull/5178#pullrequestreview-4865110798), where density is a top-level object key and a provider reads `spacing[density].md`: an app that pins one density imports one file and tree-shakes the rest, while a runtime provider can still assemble the keyed object by importing all three files. The reverse derivation, splitting a keyed object back into tree-shakeable modules, is not possible.

   **Per-selection trees (decided, implementation pending).** The published TypeScript moves to one complete tree per colour scheme and density: six files, such as `light-comfortable.ts`, each resolved for its own selection. The density-dependent semantic values (corner radius, spacing, typography) are then correct in every file, and an app imports the file for the mode it renders. This is the mode-as-file approach above, applied to both dimensions together. It is delivered by the platform TypeScript export ([#5552](https://github.com/equinor/design-system/issues/5552)) once that export can write one theme object per selection from one saved configuration, not by a change to `generate-ts-tokens.mjs`. Until then, mode-less files are not split by density, so their density-dependent values are the `comfortable` ones.

5. **Typography output per role.** The output carries the typography tokens of the three roles in ADR-0027 as the semantic layer defines them, `typography/{header,label,body}/{size}/{font-size,line-height}`, with `font-family/*` and `font-weight/*` beside them. It does not compose them into text styles. ADR-0027 (point 7) composes each text style from a size ramp, a weight and a family, and each platform applies that composition in its own components: the web in its element and component CSS ([ADR-0029](./0029-typography-approach-for-eds-2-web.md)), and React Native in the Typography component. The output therefore ships no composed per-role trees, and the TypeScript build step has no typography logic.

   Body is no longer derived output. Its font size and line-height come from the `typography/body/*` tokens like every other role, so the build step computes no ratio and owns no typography value. The renamed source tokens (`label`, `typography/body/*`, `medium`, `bold`) reach the generated output with release PR [#5555](https://github.com/equinor/design-system/pull/5555). The output also ships no composed React Native `textStyle` objects: the Typography component in `packages/eds-mobile-components` composes the text styles.

6. **CSS specificity — `@layer eds-tokens`.** The raw CSS export files stay unlayered generated artifacts; the **published bundle** wraps them in `@layer eds-tokens`, ordered before the component layers. Both the tokens bundle and the components bundle open with the same order statement, `@layer eds-tokens-legacy, eds-tokens, eds-elements, eds-components;`, because layer order is fixed by the first appearance of each layer name and a later statement only appends the names it introduces. A components bundle that declared only `eds-elements, eds-components` before importing a wrapped token bundle would make `eds-tokens` the last, highest-priority layer. `eds-tokens-legacy` is where the stylesheets that load the 2.x bundle alongside this one put it, so the names the two share resolve from this bundle; both statements name it for the reason just given, and it disappears with the legacy bundle at the `./css/variables` repoint. Three post-export steps sit between the Studio export and the published bundle, and this ADR owns all three:
   - **Scope widening.** Every semantic file (`src/tokens/css/semantic/*.css`) is widened from `:root` to `:root, [data-color-scheme], [data-density]`, and the density base (`src/tokens/css/density/comfortable.css`) from `:root` to `:root, [data-density="comfortable"]`. Custom properties substitute where they are _declared_. Declared only at `:root`, the semantic layer resolves once for the whole page, so neither a colour-scheme subtree ([#5226](https://github.com/equinor/design-system/issues/5226)) nor a density subtree ([#5247](https://github.com/equinor/design-system/issues/5247), widened in [#5568](https://github.com/equinor/design-system/pull/5568)) reaches it. The widened density base lets `data-density="comfortable"` inside a Compact subtree get the Comfortable values back. The light colour scheme (`src/tokens/css/color-scheme/light.css`) is widened from `[data-color-scheme="light"]` to `:root, [data-color-scheme="light"]`, so a page with no `data-color-scheme` renders light instead of unresolved colours ([#5795](https://github.com/equinor/design-system/issues/5795)); the bundler puts it before `dark.css`, because `:root` and `[data-color-scheme="dark"]` have equal specificity. Nothing else is widened: the export's `rootSelector` is global across all non-dimensional layers, and widening the density base to every `[data-color-scheme]` or `[data-density]` element would clobber a `[data-density]` ancestor's values, which is why the base only gets its own attribute value. The bundler fails if any of the widenings is missing.
   - **Bundle file order.** Inside the layer, mode files win by **source order**. `[data-density='compact']` and `:root` have equal specificity (0,1,0), so the density base comes before the compact and relaxed files. No check enforces that order, so a renamed or added density mode has to be checked against it. The **colour-scheme files come last**, after everything else. On a `[data-color-scheme]` element the widened semantic block and the scheme block apply at equal specificity, so if the two ever declare the same name, the scheme value must win by source order, or the self-referential focus-ring bug in Consequences comes back. Source order only helps where both blocks match: on an element that carries only `data-density` the scheme block does not apply, and the duplicate-name check (Confirmation) is the only guard. Both orders are invariants of this ADR, so a bundler change or the layer wrap has to keep them.
   - **Colour-scheme rules.** After the colour-scheme files, the bundler adds rules the export cannot write ([#5795](https://github.com/equinor/design-system/issues/5795)): the CSS `color-scheme` property on the selectors of each scheme, and `data-color-scheme="auto"`, a copy of the light declarations followed by a copy of the dark declarations inside `@media (prefers-color-scheme: dark)`. Every one of these selectors has the specificity of `:root`, so the rules come after `dark.css`, and the dark copy comes after the light one. The light copy has no condition, so an `auto` subtree inside a dark page turns light when the operating system is light. The export cannot write them because every token becomes a custom property, and its `condition` strategy replaces a mode's attribute selector instead of adding to it. Whether the bundle follows the operating system at all is decided in [ADR-0010](./0010-single-bundled-css-entry-for-eds-tokens-3.md): only where the app sets `auto`.

   This point decides the wrap, which [ADR-0010](./0010-single-bundled-css-entry-for-eds-tokens-3.md) (Accepted) records as the behaviour the bundle step adds of its own. The wrap keeps the bundle a pure function of the source files.

7. **Publish boundary — the mode-free semantic layer is the contract.** ADR-0027 (point 3) hides primitives, density and font: no consumer targets a primitive or a mode-bearing variable directly. This ADR makes that boundary explicit for the generated output, because the artifacts necessarily carry more names than the contract.

   **Published contract:** the mode-free semantic names (CSS) and their TypeScript twins (`ts/semantic/*`), and, until the per-selection trees from point 4 ship, the per-density trees (`ts/density/*`: spacing, corner radius and typography). Publishing `ts/density/*` is a stated, temporary exception to ADR-0027 point 3: until then `ts/semantic/*` carries only the `comfortable` values for those groups, so `ts/density/*` is the only TypeScript source with the correct value for each density. Once every file carries the correct density values under the semantic names, `ts/density/*` leaves the contract, and the post-export step in [#5552](https://github.com/equinor/design-system/issues/5552) leaves the hidden collections, density included, out of the published trees. TypeScript values are resolved, so unlike the CSS bundle nothing needs those collections at runtime.

   **Internal:** everything else. The scheme, primitive and font-collection custom properties are physically present in the published CSS bundle, because `var()` resolution is late-bound and every name a semantic alias references must exist at runtime. They are resolution plumbing, not API: they can be renamed or restructured in any release without notice, and consumer code (human **or agent**) must never reference them. The other generated TypeScript directories are committed reference output, not importable API:
   - `ts/primitives/*`: the primitive layer ADR-0027 hides (raw values, no modes).
   - `ts/color-scheme/*`: the mode-bearing colour-scheme layer. ADR-0027 leaves colour out of scope; this record makes the layer internal, in line with [ADR-0016](./0016-colour-approach-for-eds-2.md)'s static semantic colour, where components bind to the semantic tones.
   - `ts/colors/*` — the raw colour ladders: ingredients for the scheme layer, never a finished value.
   - `ts/font/*`: the Font collection (`family.*`, `weight.*`), which ADR-0027 point 3 hides. The same values ship as `fontFamily` and `fontWeight` in `ts/semantic/*`, the TypeScript twins of the published `--eds-font-family-*` and `--eds-font-weight-*` names, so consumers have one source for each value.
   - `ts/elevation/*` — the loose parts of a shadow (offset, blur, spread, colour). The finished shadow is published in the semantic set as `elevation.high` / `elevation.low`, both as a CSS `boxShadow` string and as a React Native `layers[]` array, so nobody downstream needs the parts. Elevation has one variant, where density has three that an app switches between at runtime, which is why `ts/density/*` is published for now and `ts/elevation/*` is not.

   Documentation presents only the contract surface, and the 3.0.0 `exports` map must not expose the internal directories (ADR-0010's granular-stays-internal decision). The beta line's `./next/{css,dtcg,ts}/*` wildcards (ADR-0009) predate this boundary and disappear at the flip.

8. **Ownership boundary.** Design owns the variable structure (primitive + mapping + semantic) and the text-style layer (ADR-0027), including every typography value. Code owns everything downstream: the export configurations, the pipeline workflows, the TypeScript codegen and the bundle layering. No ratio-derived values are planned for code: the body leading that ADR-0014 assigned to the generator, which was never built, has been a token since ADR-0027.

### Consequences

- Good, because token structure and source values cannot drift between CSS and TypeScript — both descend from the platform's single evaluation (ADR-0008). One deliberate exception: **rendered colour differs by format** — CSS ships wide-gamut `oklch()` while TypeScript ships sRGB hex via gamut mapping, so colour steps outside the sRGB gamut (high-chroma reds and oranges at high lightness, and the lightest blues, worst in dark mode) render visibly differently on web and React Native.
- Good, because consumer overrides need no specificity fights: unlayered author CSS beats `@layer eds-tokens` by design.
- Good, because the pipeline is owned end-to-end — plain workflows and a zero-dependency script, satisfying the #5108 "team owns it" driver.
- Good, because per-scheme splitting is data-driven: new colour schemes and scheme divergence surface automatically, and a new dimension fails the run instead of being dropped.
- Good, because the publish boundary (point 7) is stated before beta consumers land on internal names — breaking to change afterwards, cheap to decide now.
- Good, because every typography value in the output traces to a Studio token, and the build step has no typography logic of its own (point 5).
- Bad, because the ADR-0027 renames reach consumers as breaking changes in the first release after them: `--eds-typography-ui-*` becomes `--eds-typography-label-*` and `--eds-font-weight-bolder` becomes `--eds-font-weight-medium`, because generated names follow the Studio source (point 3).
- Bad, because **unlayered legacy stylesheets also beat the layer**: if the legacy bundle (`@equinor/eds-tokens/css/variables`) loads in the same app as the new layered bundle, every `--eds-*` name the two share resolves to the legacy value, whatever the import order. The duplicate-name check keeps the shared names to a known list (Confirmation), but a consumer that relies on the new bundle winning one of those names by import order loses it once the bundle is layered. The docs site was one: `apps/design-system-docs/src/css/theme-variables.css` relied on import order so that the Tokens Studio `--eds-elevation-low/high` won, because only that pair takes its shadow colours from the colour scheme. Every stylesheet here that loads both bundles now imports the legacy one into `eds-tokens-legacy` instead, which is checked by a test ([#5423](https://github.com/equinor/design-system/issues/5423)); a consumer outside this repository has to do the same, or keep the legacy values.
- Bad, because an override on `:root` alone stops at the first `[data-color-scheme]` or `[data-density]` element: the semantic layer is declared again there (point 6), and a declared value beats an inherited one whatever its layer. Overrides meant to reach those subtrees must use the same selector list, `:root, [data-color-scheme], [data-density]`.
- Bad, because the CSS name transform is **not injective**: both `.` and `-` in token paths flatten to `-`, so distinct tokens can land on the same custom property. This has already bitten _inside_ the new output — semantic `border.focus` flattens to the same name as scheme `border-focus`, and where the one aliases the other the emitted declaration is self-referential (`--eds-border-focus: var(--eds-border-focus)`) and resolves to nothing (the focus-ring breakage found in the Button and Chip token migrations, [#5222](https://github.com/equinor/design-system/pull/5222) and [#5225](https://github.com/equinor/design-system/pull/5225)). `border-disabled` and `text-disabled` had the same duplicate-name shape. The August 2026 semantic restructure (the `*.interactive.*` token layer, released in [#5280](https://github.com/equinor/design-system/pull/5280)) cleared all three from the export — but that fix was token _content_, not structure: the transform is still not injective, so the class of bug can return with any new token name. **The trap: platform-side tooling will not show this** — Tokens Studio resolves by token _name_, where `border.focus` and `border-focus` are distinct, so `studio` previews look healthy while the built CSS is broken. Verification must run on the **built CSS output**.
- Bad, because the codegen and the layer wrap are pinned to the saved export configurations' shape (file layout, `eds` prefix, kebab casing, base density) — changing those in Studio requires a matching change here (ADR-0008 caveat, now extended to bundling).
- Bad, because layer order **inverts for `!important`** (earlier layers win): token sheets must never contain `!important`, or the override story reverses.
- Neutral: browser support is not a new constraint — `@layer` has been baseline since 2022, and the output already requires newer support (`oklch()`).

### Confirmation

- The release workflow runs on every Tokens Studio release; unknown `$type`s, broken `var()` chains, and unsupported value syntax fail the run and alert via the Slack step — deviations are loud, never silent.
- Code review rejects hand edits to the generated directories (`src/tokens/{raw,css,dtcg,ts}`).
- Export configurations are verified to be referenced by ID in the workflows (ADR-0011).
- A **duplicate-name / self-reference check on the built CSS output** gates the release workflow with a non-zero exit ([#5407](https://github.com/equinor/design-system/issues/5407)): `packages/eds-tokens/scripts/assert-no-duplicate-names.mjs` runs in `tokens_studio_release.yaml` after the bundle step and before the PR is created, so a colliding export opens no PR at all. The `generate:css-bundle` package script chains it too, so a local pipeline run is held to the same guard. It catches flattening collisions inside the new output — the `border.focus` vs `border-focus` class, whether as a self-referential `var()`, a redeclaration shadowed inside one block, or a name spread across two layer directories — and shared `--eds-*` names between the legacy and new outputs, against a known list that may only shrink and has to be empty before the `next/*` → `css/*` flip. Platform-side resolution cannot substitute for this check (see Consequences). The same assertions run over the committed artifact in `packages/eds-tokens/src/__tests__/assert-no-duplicate-names.test.ts`, so a hand edit or a merge is caught without a release run.
- The one-way reference rule (primitive → mapping → semantic, ADR-0027) is linted in the pipeline once the expanded colour architecture lands — ADR-0007 and ADR-0027 leave it to code review, which will not hold at that volume.

## Related

- Supersedes [ADR-0014](./0014-token-code-output-architecture.md)
- [ADR-0027](./0027-token-variable-architecture-typography-roles.md) — the token variable architecture this layer consumes (supersedes ADR-0007); ownership boundary
- [#5530](https://github.com/equinor/design-system/issues/5530): the typography restructure behind points 5 and 8
- [ADR-0008](./0008-generate-ts-tokens-from-studio-exports.md) — TypeScript generation mechanics (DTCG ⨯ CSS combination, value conversion)
- [ADR-0010](./0010-single-bundled-css-entry-for-eds-tokens-3.md) (Accepted, added in [#5199](https://github.com/equinor/design-system/pull/5199)) — the single bundled `./css/variables` entry, which already names the layer wrap from point 6 as the behaviour the bundle adds of its own; pointed to by point 7 (granular stays internal)
- [ADR-0011](./0011-adopt-tokens-studio-platform-pipeline.md) (Accepted) — the release-triggered pipeline this output architecture sits on
- [`documentation/agent-instructions/TOKENS_STUDIO.md`](../agent-instructions/TOKENS_STUDIO.md) — pipeline operations playbook (CLI, auth, backup & recovery)
- [`documentation/how-to/TOKEN_SYSTEM_GUIDE.md`](../how-to/TOKEN_SYSTEM_GUIDE.md) — the legacy pipeline this replaces
- Issues: [#5140](https://github.com/equinor/design-system/issues/5140) (ADR-0014's issue), [#4963](https://github.com/equinor/design-system/issues/4963) (parent of #5140), [#5108](https://github.com/equinor/design-system/issues/5108) (pipeline rebuild), [#5423](https://github.com/equinor/design-system/issues/5423) (layer wrap, point 6), [#5495](https://github.com/equinor/design-system/issues/5495) (mobile onto the Tokens Studio TypeScript output)
- PR [#5166](https://github.com/equinor/design-system/pull/5166) — first TS generation cycle
