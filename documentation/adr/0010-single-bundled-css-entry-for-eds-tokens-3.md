# Mirror the 2.x CSS export surface in eds-tokens 3.0.0: one bundled `./css/variables` entry

- **Status:** Accepted (2026-09-04; proposed 2026-07-20 — the bundle has
  shipped and been exercised on the beta line, see validation below)
- **Date:** 2026-07-20
- **Decision makers:** Frida Erdal, EDS Core Team
- **Scope:** Tokens

## Context

[ADR-0009](./0009-temporary-next-subpaths-for-eds-tokens-beta.md) left one
consequence open: what CSS export surface should eds-tokens 3.0.0 offer at
the flip — the beta release that drops the legacy `build/` output and moves
the Tokens Studio output onto the final specifiers?

The Tokens Studio pipeline generates granular, attribute-scoped CSS files
(`src/tokens/css/{colors,color-scheme,semantic,primitives,font,density}/*`,
nine files, ≈ 44 kB unminified), currently published under the temporary
`./next/css/*` wildcard. Legacy 2.x publishes exactly one CSS entry:
`./css/variables` → `variables.min.css`, a bundle of everything. 2.x has
no granular CSS exports at all — granular paths exist only for the data
formats (`./json/*`, `./js/*`, `./ts/*`). No consumer has ever assembled
EDS token CSS from parts.

Facts verified against the repo (2026-07-20):

- **Publishing granular files is an API commitment.** Export paths cannot
  be removed or renamed without a breaking change. Publishing the nine
  files freezes the internal file layout into public API while the token
  architecture is still being reworked in Figma. Keeping them internal
  preserves freedom to reorganize.
- **Payload is not a differentiator.** Full nine-file bundle: 4.6 kB
  minified + gzipped. The minimal subset (light-only, one density):
  3.7 kB. Subset loading saves under 1 kB.
- **Component consumers never see the specifiers.** `eds-core-react`'s
  rollup build inlines the token CSS (postcss-import) into its shipped
  `dist/**/index.css`. Only teams importing the tokens package directly
  are affected.
- **CSS variables fail silently.** A consumer who omits one required file
  from a granular set (e.g. `color-scheme/light.css`) gets no error —
  semantic tokens resolve to nothing and the UI renders unstyled. Several
  import lines are several chances to get this wrong without a signal.
- **The new output is attribute-mandatory, unlike 2.x.** The scheme
  aliases exist only under `[data-color-scheme="light"|"dark"]`; without
  the attribute nothing resolves — not even light mode. The 2.x bundle
  works with no attribute (light values at `:root`, dark via explicit
  attribute, plus a `prefers-color-scheme` media fallback appended by
  `build-dark-scope` — added in #4864 to preserve the system-dark
  behaviour that `light-dark()` had provided implicitly).
  _Update 2026-11-04:_ no longer true. The light scheme is also declared
  at `:root`, so a page without the attribute is light
  ([#5795](https://github.com/equinor/design-system/issues/5795),
  [#5835](https://github.com/equinor/design-system/pull/5835)). There is
  still no `prefers-color-scheme` fallback.

## Decision Drivers

- The one-import habit (`@import '@equinor/eds-tokens/css/variables'`) is
  the only import pattern EDS consumers have ever had
- Smallest possible public API surface: keep the generated file layout an
  internal pipeline detail while the token architecture is in motion
- No demand for granular CSS exists, and the measured payload gain of
  subsetting is negligible
- A semver major legitimizes changing the content behind a kept
  specifier; consumers upgrading across a major expect breaking changes
  and read the migration guide

## Options Considered

### Option A: Granular files only

**Pros:** no bundle step; consumers load only the modes they use.

**Cons:** every direct consumer needs six-plus `@import` lines and must
learn which files are required versus opt-in, with silent failure as the
error mode; breaks the only established import habit; freezes the internal
file layout into public API; measured payload gain under 1 kB.

### Option B: Granular files plus a bundled convenience entry

**Pros:** one-import DX preserved; payload-sensitive consumers keep
subsetting.

**Cons:** still publishes the granular layout as permanent API (the real
cost of A) for a benefit measured at under 1 kB; two documented ways to do
the same thing.

### Option C: One bundled entry, granular files stay internal (chosen)

Mirror 2.x: publish a single generated bundle as `./css/variables`; the
granular files remain committed pipeline artifacts that are not exported.

**Pros:** identical consumer surface to 2.x (the variable _names_ change,
the _shape_ of the package does not); internal file layout stays free to
change; no subset footgun; shortest possible setup docs.

**Cons:** consumers cannot skip unused modes (costs < 1 kB); a blind 2.x →
3.0 upgrade keeps resolving the import and fails visually instead of at
build time (mitigated: with every variable renamed, the unstyled result is
unmissable, and the major-version migration guide is the intended path).

## Decision

**Option C.** eds-tokens 3.0.0 publishes one bundled CSS entry on the
reused `./css/variables` specifier, mirroring the 2.x export surface. The
granular files stay internal.

- **Name reuse is deliberate.** ADR-0009's "path continuity is
  misleading" argument applied to flipping specifiers mid-migration, where
  unmigrated components would break silently on install. At a major
  version boundary the same continuity is a feature: one import line, one
  habit, content change signalled by the major bump and the migration
  guide.
- **Where the bundle is built:** a bundle step in
  `tokens_studio_release.yaml`, committed as generated output alongside
  the nine source files (inspectable in the release workflow's automated
  PRs like everything else in `src/tokens/`). Concatenation is
  conflict-free by construction — every mode file is attribute-scoped.
  The step is a plain concatenation, deliberately not minified: the
  committed bundle stays a pure function of the source files (no
  minifier-version churn in release-PR diffs, no extra toolchain
  dependency in the pipeline) and diffs stay reviewable. Gzip closes
  the size gap (4.8 vs 4.6 kB); consumers that bundle minify with
  their own tooling. The behaviour the bundle adds of its own is the
  `@layer eds-tokens` wrap decided in
  [ADR-0033](./0033-token-code-output-architecture-tokens-studio-typescript-export.md)
  decision point 6 and implemented in
  [#5423](https://github.com/equinor/design-system/issues/5423): the
  output opens with
  `@layer eds-tokens-legacy, eds-tokens, eds-elements, eds-components;`
  and holds the whole concatenation in one `@layer eds-tokens` block.
  The step also appends a generic family to the `--eds-family-*`
  declarations, so text does not land on the browser's default serif in
  an app that has not loaded the font
  ([#5701](https://github.com/equinor/design-system/issues/5701)). Which
  generic family that is belongs to the script, not to this ADR. And it
  adds the colour-scheme rules described in § Colour-scheme behaviour
  after the scheme files: the `color-scheme` property for each scheme
  and the `auto` value. The three touches are deterministic, so the
  bundle stays a pure function of the source files; beyond them the step
  adds nothing on top of the generated files.
- **Beta validation costs nothing extra:** the existing `./next/css/*`
  wildcard maps to `src/tokens/css/*`, so the committed bundle is
  importable as `@equinor/eds-tokens/next/css/variables.css` in the next
  beta with no publish-workflow change. The temporary `next/*` paths
  (including the granular files) disappear at the flip as ADR-0009 already
  prescribes.

### Colour-scheme behaviour: governed by ADR-0034, not by 2.x

Consumers set `data-color-scheme` once at root level, per the theming
convention decided in
[ADR-0034](./0034-component-conventions-for-eds-2-static-colour.md).
A page without the attribute is light, because the light scheme is also
declared at `:root`
([#5835](https://github.com/equinor/design-system/pull/5835)), and it
does not follow the operating system. 2.x behaves differently (light at
`:root`, automatic system-dark via a media fallback on every page without
the attribute), but that behaviour is inherited from `light-dark()` in the
original 2024 build setup (#3447) and a bug-fix rewrite that preserved its
semantics (#4864), not from a design decision. It does not carry over,
because an operating system setting should not change the colours of an
app that has not asked for it.

An app that wants to follow the operating system sets
`data-color-scheme="auto"`. The bundle step adds the rules for it after
the scheme files: a copy of the light declarations on
`[data-color-scheme="auto"]`, then a copy of the dark declarations on the
same selector inside `@media (prefers-color-scheme: dark)`. `auto` is an
attribute value like `light` and `dark`, so it scopes to a subtree in the
same way
([ADR-0013](./0013-attribute-scoped-custom-properties-not-light-dark.md)).
On a subtree, `auto` depends on the scope widening in
[ADR-0033](./0033-token-code-output-architecture-tokens-studio-typescript-export.md)
point 6: the semantic layer is declared on every `[data-color-scheme]`
element, so the semantic tokens resolve again on an `auto` element and
take the light or dark values declared there. A change that narrows that
selector breaks `auto` subtrees together with `light` and `dark` ones.
The light copy has no condition, so an `auto` subtree inside a dark page
turns light when the system is light. Before `auto`, every app that
followed the operating system wrote its own `matchMedia` listener and had
to run it inline in `<head>`, or the page was first painted light. In CSS
the choice needs no script, is right on first paint, and follows a change
of the setting while the page is open. The design system provides the
switch and the `auto` value, and the app decides which one to set.

The same rules set the CSS `color-scheme` property to `light` or `dark` on
the selectors of each scheme, so scrollbars, native form controls,
autofill and the system colours follow the scheme the tokens are in. The
2.x token bundle sets it as well. It belongs in the token bundle and not
in an element stylesheet, because it has to switch on the same elements
and under the same conditions as the colour tokens. Setting it does not
reopen `light-dark()`: ADR-0013 rejected that for the downstream polyfill
hazard, which the property does not change.

Both are written by the bundle step because the Tokens Studio export
cannot write them: every token becomes a custom property, and the
export's `condition` strategy replaces a mode's attribute selector instead
of adding to it.

### Open question — resolved by the implementation

- **Whether anything beyond colour needs mode files bundled** as the
  token architecture rework lands (density set may change shape).
  Resolved: the bundle step globs `src/tokens/css/` instead of
  hard-coding file names, so shape changes are absorbed automatically —
  demonstrated when the `elevation` mode set was added after the step
  landed and flowed into the bundle without touching it. Which mode
  files exist is a pipeline detail this ADR does not need to gate on.

### Validation

The plan was to ship the bundle on the beta line and exercise it before
the flip. That has happened:

1. The concat step (`scripts/generate-css-bundle.mjs`) is live; the
   bundle has shipped as `next/css/variables.css` in every beta since
   `3.0.0-beta.2`
2. The `/next` Button and Chip token migrations
   ([#5222](https://github.com/equinor/design-system/pull/5222),
   [#5225](https://github.com/equinor/design-system/pull/5225)) import
   the bundle
3. At the flip, `./css/variables` is mapped to the bundle per ADR-0009's
   exit plan — a mechanical export-map change owned by that ADR, not a
   gate on this one

The original acceptance criterion ("at least one beta has exposed the
exact 3.0.0 surface") tied this ADR's status to ADR-0009's flip. The
decision made _here_ — one bundled entry, granular files internal — is
validated by the shipped, consumed bundle; the specifier mapping at the
flip adds no information about it. The criterion was therefore dropped
when the ADR was marked Accepted.

### Consequences

- Good, because 2.x consumers keep their single import line through the
  major upgrade; only variable names migrate
- Good, because the granular file layout stays changeable while designers
  rework the token architecture
- Good, because the bundle is validated on the beta line before the flip,
  matching ADR-0009's exit plan
- Bad, because the pipeline gains a small generated artifact whose build
  step must follow future changes to the export set (mitigated: the step
  should glob `src/tokens/css/`, not hard-code file names)
- Bad, because 2.x's automatic system-dark does not carry over to a page
  without the attribute: apps that relied on it set
  `data-color-scheme="auto"`, and the migration guide must call this out
  explicitly
- Bad, because the bundle carries the colour-scheme declarations twice
  more, as the light and dark copies for `auto` (336 lines before gzip)

## Amendments

- 2026-12-08: § Colour-scheme behaviour adds the `auto` value and the CSS `color-scheme` property, which the bundle step writes after the scheme files ([#5795](https://github.com/equinor/design-system/issues/5795), [#6009](https://github.com/equinor/design-system/pull/6009)). Until then the section said "There is no `prefers-color-scheme` media fallback in 3.0" and left following the operating system to a `matchMedia` listener in each app. The `auto` value moves that listener into the bundle as CSS. A page without the attribute is still light, so the operating system only decides the scheme where the app sets `auto`. The list of what the bundle step adds and the Consequences now include both ([#6011](https://github.com/equinor/design-system/pull/6011)).

## Related

- [ADR-0009](./0009-temporary-next-subpaths-for-eds-tokens-beta.md) — the
  open consequence this ADR settles
- [ADR-0034](./0034-component-conventions-for-eds-2-static-colour.md)
  — the theming convention (`data-color-scheme` set once at root by the
  consumer) that governs the bundle's colour-scheme behaviour
- [ADR-0013](./0013-attribute-scoped-custom-properties-not-light-dark.md)
  — why the token CSS uses attribute-scoped rules and never
  `light-dark()`
- [ADR-0033](./0033-token-code-output-architecture-tokens-studio-typescript-export.md)
  (Accepted, superseding ADR-0008 and ADR-0028) — the output architecture; decides
  the `@layer eds-tokens` wrap this bundle step applies
- PR [#4864](https://github.com/equinor/design-system/pull/4864) — why the
  2.x bundle has explicit dark scopes + the `prefers-color-scheme`
  fallback (`build-dark-scope`)
- Issue [#5795](https://github.com/equinor/design-system/issues/5795) and
  PR [#6009](https://github.com/equinor/design-system/pull/6009): the
  light default, the `auto` value and the `color-scheme` property
- `.github/workflows/tokens_studio_release.yaml` — where the concat step
  will live
- Epic [#4740](https://github.com/equinor/design-system/issues/4740);
  issue [#5108](https://github.com/equinor/design-system/issues/5108)
