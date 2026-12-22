# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [3.0.0-beta.12](https://github.com/equinor/design-system/compare/eds-tokens@v3.0.0-beta.11...eds-tokens@v3.0.0-beta.12) (2026-12-21)


### ✨ Added

* add an auto colour scheme and set color-scheme in the token bundle ([#6009](https://github.com/equinor/design-system/issues/6009)) ([6f2e542](https://github.com/equinor/design-system/commit/6f2e5429bd22e026ff15cb0c0f49c32056ba7258))
* add the duration tokens (short and medium) and update tokens from the Tokens Studio release ([#6002](https://github.com/equinor/design-system/issues/6002)) ([9b47bf7](https://github.com/equinor/design-system/commit/9b47bf757b0f8ace9834b07b29e727af406e018c))
* update tokens from Tokens Studio release ([#6012](https://github.com/equinor/design-system/issues/6012)) ([adf75c0](https://github.com/equinor/design-system/commit/adf75c0ead2967e75ecdc9d38ab8c2572885e0f3))
* use rem for spacing and font sizes in the token CSS bundle ([#5972](https://github.com/equinor/design-system/issues/5972)) ([1b03304](https://github.com/equinor/design-system/commit/1b033049569088352c98668f0143ca3da38f3339))

## [3.0.0-beta.11](https://github.com/equinor/design-system/compare/eds-tokens@v3.0.0-beta.10...eds-tokens@v3.0.0-beta.11) (2026-11-20)


### ⚠ BREAKING CHANGES

* the TypeScript tokens under `@equinor/eds-tokens/next/ts/*` are now one file per colour scheme and density (`light-comfortable` and five more), each exporting `theme` with the semantic layer only. The `semantic`, `density`, `colors`, `primitives`, `font`, `elevation` and `color-scheme` modules are removed. The `layers` of a shadow use the platform's field names (`offsetX`, `offsetY`, `blur`, `spread`, `color`, `inset`) instead of React Native's shadow fields.

### ✨ Added

* publish the TypeScript tokens as one file per colour scheme and density ([#5930](https://github.com/equinor/design-system/issues/5930)) ([b2b8f3c](https://github.com/equinor/design-system/commit/b2b8f3c1bf10da921e6b551ad8f95ff20f715b8e))
* update tokens from Tokens Studio release ([#5846](https://github.com/equinor/design-system/issues/5846)) ([b5e4c0d](https://github.com/equinor/design-system/commit/b5e4c0d433632fc572911035ee19bc21137064b8)), closes [#5843](https://github.com/equinor/design-system/issues/5843)
* update tokens from Tokens Studio release ([#5885](https://github.com/equinor/design-system/issues/5885)) ([a858342](https://github.com/equinor/design-system/commit/a858342e66ae7dbda420009593d3e46648e88858))
* update tokens from Tokens Studio release ([#5937](https://github.com/equinor/design-system/issues/5937)) ([5429d51](https://github.com/equinor/design-system/commit/5429d51aa995bbcc809b3af9ed20d0559f491aa1))


### 🐛 Fixed

* default beta colour tokens to light when no data-color-scheme is set ([#5835](https://github.com/equinor/design-system/issues/5835)) ([b26fde5](https://github.com/equinor/design-system/commit/b26fde564e142708977665d42bfd9c2cb45445bb))
* fall back to monospace for the mono font family ([#5830](https://github.com/equinor/design-system/issues/5830)) ([72adb95](https://github.com/equinor/design-system/commit/72adb9510cd86dba3104d422b346070e0c912549)), closes [#5800](https://github.com/equinor/design-system/issues/5800)

## [3.0.0-beta.10](https://github.com/equinor/design-system/compare/eds-tokens@v3.0.0-beta.9...eds-tokens@v3.0.0-beta.10) (2026-11-02)


### ⚠ BREAKING CHANGES

* remove `--eds-border-interactive-selected-indicator`, which no EDS component reads ([#5698](https://github.com/equinor/design-system/issues/5698)) ([ea152bf](https://github.com/equinor/design-system/commit/ea152bfbfd4d5c26920a9402bb948ccea29b914d))

### ✨ Added

* add `--eds-font-family-mono` for monospace text ([#5798](https://github.com/equinor/design-system/issues/5798)) ([b81474b](https://github.com/equinor/design-system/commit/b81474b8a10847bcbfcd15e531ca532ae7b1bacf))


### 🐛 Fixed

* add a generic sans-serif fallback to the font-family tokens ([#5706](https://github.com/equinor/design-system/issues/5706)) ([f5066d9](https://github.com/equinor/design-system/commit/f5066d9ada549728206b0ef7bde3e155f0f16390)), closes [#5701](https://github.com/equinor/design-system/issues/5701)

## [3.0.0-beta.9](https://github.com/equinor/design-system/compare/eds-tokens@v3.0.0-beta.8...eds-tokens@v3.0.0-beta.9) (2026-10-19)


### ⚠ BREAKING CHANGES

* stop publishing the foundation and input token sets in eds-tokens ([#5660](https://github.com/equinor/design-system/issues/5660))

### ✨ Added

* stop publishing the foundation and input token sets in eds-tokens ([#5660](https://github.com/equinor/design-system/issues/5660)) ([ff712d8](https://github.com/equinor/design-system/commit/ff712d8cd657cd778daf4a5940aa92e61a76b72a)), closes [#5657](https://github.com/equinor/design-system/issues/5657)
* update tokens from Tokens Studio release ([#5650](https://github.com/equinor/design-system/issues/5650)) ([2b93619](https://github.com/equinor/design-system/commit/2b936199080c8cbb85f170de979a4cf73fc234ee))
* wrap the published eds-tokens CSS bundle in `@layer eds-tokens` ([#5653](https://github.com/equinor/design-system/issues/5653)) ([5352fbe](https://github.com/equinor/design-system/commit/5352fbee3b9750f822d408a2be9f8c631abfd96e)), closes [#5423](https://github.com/equinor/design-system/issues/5423)


### 🐛 Fixed

* next/ts/* specifiers no longer take a .ts extension ([#5678](https://github.com/equinor/design-system/issues/5678)) ([bef91ec](https://github.com/equinor/design-system/commit/bef91ec06ee70cdd02c1c0d8d6f340ad27907b99)), closes [#5671](https://github.com/equinor/design-system/issues/5671)

## [3.0.0-beta.8](https://github.com/equinor/design-system/compare/eds-tokens@v3.0.0-beta.7...eds-tokens@v3.0.0-beta.8) (2026-10-13)


### ✨ Added

* update tokens from Tokens Studio release ([#5555](https://github.com/equinor/design-system/issues/5555)) ([b97f080](https://github.com/equinor/design-system/commit/b97f0800e0aa96c27b6ef76e6da7534c6ff98989))


### 🐛 Fixed

* re-resolve semantic tokens inside data-density subtrees ([#5568](https://github.com/equinor/design-system/issues/5568)) ([dcae9ff](https://github.com/equinor/design-system/commit/dcae9ffe50918162c16dda6421ec499ff971e643))

## [3.0.0-beta.7](https://github.com/equinor/design-system/compare/eds-tokens@v3.0.0-beta.6...eds-tokens@v3.0.0-beta.7) (2026-09-01)


### ✨ Added

* update tokens from Tokens Studio release ([#5362](https://github.com/equinor/design-system/issues/5362)) ([916f867](https://github.com/equinor/design-system/commit/916f867e96977c4a15bf6c46ec1f98e54da0b6ee))

## [3.0.0-beta.6](https://github.com/equinor/design-system/compare/eds-tokens@v3.0.0-beta.5...eds-tokens@v3.0.0-beta.6) (2026-08-13)


### ✨ Added

* update tokens from Tokens Studio release ([#5331](https://github.com/equinor/design-system/issues/5331)) ([9120256](https://github.com/equinor/design-system/commit/91202564625a776bbe3a10e7b1374b575c740b84))

## [3.0.0-beta.5](https://github.com/equinor/design-system/compare/eds-tokens@v3.0.0-beta.4...eds-tokens@v3.0.0-beta.5) (2026-08-11)


### ✨ Added

* update tokens from Tokens Studio release ([#5284](https://github.com/equinor/design-system/issues/5284)) ([4be182a](https://github.com/equinor/design-system/commit/4be182af039471e9b06001b8a8537c6aa95ae35d))

## [3.0.0-beta.4](https://github.com/equinor/design-system/compare/eds-tokens@v3.0.0-beta.3...eds-tokens@v3.0.0-beta.4) (2026-08-05)


### ✨ Added

* update tokens from Tokens Studio release ([#5275](https://github.com/equinor/design-system/issues/5275)) ([7bff44b](https://github.com/equinor/design-system/commit/7bff44b292a215a74d467ee2c303e7bbc0802e0c))
* update tokens from Tokens Studio release ([#5280](https://github.com/equinor/design-system/issues/5280)) ([6ebf5b6](https://github.com/equinor/design-system/commit/6ebf5b65f9b97cd404e7447b2d36c8c92677ea1e))

## [3.0.0-beta.3](https://github.com/equinor/design-system/compare/eds-tokens@v3.0.0-beta.2...eds-tokens@v3.0.0-beta.3) (2026-07-30)


### 🐛 Fixed

* emit the beta semantic token layer under the color-scheme scopes ([#5239](https://github.com/equinor/design-system/issues/5239)) ([470a35e](https://github.com/equinor/design-system/commit/470a35e8c97dc3b6dee6235b4d809cf9fe5d894e))

## [3.0.0-beta.2](https://github.com/equinor/design-system/compare/eds-tokens@v3.0.0-beta.1...eds-tokens@v3.0.0-beta.2) (2026-07-22)


### ✨ Added

* add bundled variables.css to the Tokens Studio release pipeline ([#5209](https://github.com/equinor/design-system/issues/5209)) ([1243030](https://github.com/equinor/design-system/commit/1243030ac8175465241c4e9ea288393f00693010))

## [3.0.0-beta.1](https://github.com/equinor/design-system/compare/eds-tokens@v3.0.0-beta.0...eds-tokens@v3.0.0-beta.1) (2026-07-20)


### ✨ Added

* update tokens from Tokens Studio release ([#5182](https://github.com/equinor/design-system/issues/5182)) ([6074f72](https://github.com/equinor/design-system/commit/6074f721b4072741c50498d63c10ab3ebe45185e))

## [2.3.2](https://github.com/equinor/design-system/compare/eds-tokens@v2.3.1...eds-tokens@v2.3.2) (2026-07-20)

Documentation-only release — no token changes.

### 📝 Documentation

* mark the legacy `tokens` JavaScript object as deprecated (do not use in new code) and flag the CSS variables as transitional: still the supported option for production, but the variable names will be replaced by the new token structure (currently on `@equinor/eds-tokens@beta`) in the next major release ([#5120](https://github.com/equinor/design-system/issues/5120))

## [2.3.1](https://github.com/equinor/design-system/compare/eds-tokens@v2.3.0...eds-tokens@v2.3.1) (2026-06-23)


### 🐛 Fixed

* propagate density-aware spacing aliases to comfortable mode ([#5091](https://github.com/equinor/design-system/issues/5091)) ([331477d](https://github.com/equinor/design-system/commit/331477decf681fce4db1a385c8533e2574f38ca4))

## [2.3.0](https://github.com/equinor/design-system/compare/eds-tokens@v2.2.0...eds-tokens@v2.3.0) (2026-05-21)

> **Heads-up for downstream bundler setups:** Dark mode tokens are now emitted as explicit `[data-color-scheme="dark"]` scope rules instead of `light-dark()`. This fixes dark mode in bundlers that use lightningcss (including Vite 8+). No action required for most consumers — if you process the tokens CSS through your own build pipeline, the output no longer contains `light-dark()`.

### ✨ Added

* Add elevation shadow tokens ([#4783](https://github.com/equinor/design-system/issues/4783)) ([f775560](https://github.com/equinor/design-system/commit/f775560a46aba2207f175405639c248675b30116))
* Add nested TypeScript token output for typography and spacing ([#4538](https://github.com/equinor/design-system/issues/4538)) ([6100738](https://github.com/equinor/design-system/commit/6100738f24a677a3adeebbbae0b079e3c3e7d644))
* Add spacing tokens to all build outputs (CSS, TS, JSON) ([#4587](https://github.com/equinor/design-system/issues/4587)) ([5a5b1f0](https://github.com/equinor/design-system/commit/5a5b1f049b899095034b9fe66fde040d6e2d4ee7))
* Include concept tokens in semantic TS, CSS, and JSON outputs ([#4641](https://github.com/equinor/design-system/issues/4641)) ([adb74eb](https://github.com/equinor/design-system/commit/adb74eb9b9ed3c28b77a7b264b272debec176a79))


### 🐛 Fixed

* Strip concept token self-references from generated static CSS ([#4806](https://github.com/equinor/design-system/issues/4806)) ([61ba4b5](https://github.com/equinor/design-system/commit/61ba4b5d3c61dd4625cd481866e261246f3c9e05))
* Correct `5xl` tracking-wide alias in UI Body mode ([#4885](https://github.com/equinor/design-system/issues/4885)) ([4c4af83](https://github.com/equinor/design-system/commit/4c4af8365801e794b64b4b636a87f6db36a395a5)), closes [#4876](https://github.com/equinor/design-system/issues/4876)
* Inline size extras in nested typography TypeScript output ([#4915](https://github.com/equinor/design-system/issues/4915)) ([ea9cae3](https://github.com/equinor/design-system/commit/ea9cae3ca7feb84615012d52aa7b8b92d82b5b5a))
* Emit explicit dark-scope rules instead of `light-dark()` for broader browser support ([#4864](https://github.com/equinor/design-system/issues/4864)) ([e519ff2](https://github.com/equinor/design-system/commit/e519ff2113e13f7a826772cebc9abeda2f04cee7))
* Re-declare semantic color tokens on `data-color-scheme` scopes ([#4873](https://github.com/equinor/design-system/issues/4873)) ([a43fd38](https://github.com/equinor/design-system/commit/a43fd38c1af791404a9da6db792f90ffec39e712))
* Register typography length properties as proper CSS custom properties ([#4831](https://github.com/equinor/design-system/issues/4831)) ([34095a8](https://github.com/equinor/design-system/commit/34095a8bb5cc448c7866235bdfde2ea689232b7e))

## [2.2.0](https://github.com/equinor/design-system/compare/eds-tokens@v2.1.1...eds-tokens@v2.2.0) (2026-02-17)


### ✨ Added

* **eds-tokens:** add disabled state tokens ([#4525](https://github.com/equinor/design-system/issues/4525)) ([e8312bb](https://github.com/equinor/design-system/commit/e8312bb075956016b72d3250bfaa03cab5753bac))

## [2.1.1](https://github.com/equinor/design-system/compare/eds-tokens@v2.1.0...eds-tokens@v2.1.1) (2025-12-11)

### 🐛 Fixed

- unknown and high security alerts from radix. ([#4313](https://github.com/equinor/design-system/issues/4313)) ([3a9a666](https://github.com/equinor/design-system/commit/3a9a666f9188a1d0bee0f3ebcff1a7de8b03fe18))

## [2.1.0](https://github.com/equinor/design-system/compare/eds-tokens@v2.0.1...eds-tokens@v2.1.0) (2025-11-26)

### ✨ Added

- **eds-color-palette-generator:** add optional second color input to palette generator ([#4247](https://github.com/equinor/design-system/issues/4247)) ([5eaf173](https://github.com/equinor/design-system/commit/5eaf173feecb855ebef34718a1a584d0384912c6))
- **eds-tokens:** generate spacing and typography variables ([#4250](https://github.com/equinor/design-system/issues/4250)) ([6a5ef2c](https://github.com/equinor/design-system/commit/6a5ef2cf7a3821fd67809123f20f5f647ca43935))

## [2.0.1](https://github.com/equinor/design-system/compare/eds-tokens@v2.0.0...eds-tokens@v2.0.1) (2025-11-13)

- **eds-tokens:** update codeSyntax of the spacing and typography tokens ([#4227](https://github.com/equinor/design-system/issues/4227))

### ✨ Added

- **eds-tokens:** update codeSyntax of the spacing and typography tokens ([#4227](https://github.com/equinor/design-system/issues/4227)) ([31a6abc](https://github.com/equinor/design-system/commit/31a6abc2d99aa9e6877358718ff57ad6d19be7b3))

### 🐛 Fixed

- **eds-core-react:** rename text-icon className to eds-typography-text-icon to prevent conflicts and support using typography component as link ([#4233](https://github.com/equinor/design-system/issues/4233)) ([9069372](https://github.com/equinor/design-system/commit/906937262b7cf395a03d1867170791d046fd4734))

### 🔧 Chores

- **eds-core:** remove old unused variable collections ([26214af](https://github.com/equinor/design-system/commit/26214af425b5b63e6e2d668eaee3f32c6e765da8))

## [2.0.0](https://github.com/equinor/design-system/compare/eds-tokens@v1.1.4...eds-tokens@v2.0.0) (2025-11-06)

### ⚠ BREAKING CHANGES

- **eds-core-react, eds-tokens:** add spacing foundation variables, fix names in old variables and remove density specific spacing variables. eds-tokens package is now a peerDependency in eds-core-react to support using the new variables. ([#4200](https://github.com/equinor/design-system/issues/4200))
- **eds-tokens,eds-core-react:** move typography css foundation and remove core style ([#4173](https://github.com/equinor/design-system/issues/4173))

### ✨ Added

- **eds-core-react, eds-tokens:** add spacing foundation variables, fix names in old variables and remove density specific spacing variables. eds-tokens package is now a peerDependency in eds-core-react to support using the new variables. ([#4200](https://github.com/equinor/design-system/issues/4200)) ([7621866](https://github.com/equinor/design-system/commit/7621866194f67d4118167285e9209c5a5194217c))
- **eds-tokens,eds-core-react:** move typography css foundation and remove core style ([#4173](https://github.com/equinor/design-system/issues/4173)) ([0a20351](https://github.com/equinor/design-system/commit/0a20351e68d61334f877bc6ef0a05fcfc1c99c95))

## [1.1.4](https://github.com/equinor/design-system/compare/eds-tokens@v1.1.3...eds-tokens@v1.1.4) (2025-10-29)

### 🐛 Fixed

- Use semver ranges for internal eds dependencies ([#4163](https://github.com/equinor/design-system/issues/4163)) ([7cc8abe](https://github.com/equinor/design-system/commit/7cc8abe64f64f4e5a9081e21e19f71947f354c14))

### 🔧 Chores

- ⬆️ Update dependencies ([#4158](https://github.com/equinor/design-system/issues/4158)) ([344e555](https://github.com/equinor/design-system/commit/344e555ff53ed307026ebb68761281a563c3d3cf))
- **eds-tokens:** update tokens and generate variables ([#4151](https://github.com/equinor/design-system/issues/4151)) ([da830e0](https://github.com/equinor/design-system/commit/da830e0839e807edb9ffef74dc0b9e05f2b90e08)), closes [#4138](https://github.com/equinor/design-system/issues/4138)

## [1.1.3](https://github.com/equinor/design-system/compare/eds-tokens@v1.1.2...eds-tokens@v1.1.3) (2025-10-22)

### 📝 Changed

- **eds-tokens:** add info about importing json files and how to use the dynamic and static approach in your project ([#4120](https://github.com/equinor/design-system/issues/4120)) ([62742b9](https://github.com/equinor/design-system/commit/62742b9028ac721afcafc16323e33274ac08ec6f))

## [1.1.2](https://github.com/equinor/design-system/compare/eds-tokens@v1.1.1...eds-tokens@v1.1.2) (2025-10-16)

### 📝 Changed

- **eds-tokens:** edit docs to trigger publish action ([28b6263](https://github.com/equinor/design-system/commit/28b62633913566eda3e7df313a213fd53e46880a))

## [1.1.1](https://github.com/equinor/design-system/compare/eds-tokens@v1.1.0...eds-tokens@v1.1.1) (2025-10-16)

### 📝 Changed

- **eds-tokens:** update docs to trigger publish of package ([e73d676](https://github.com/equinor/design-system/commit/e73d6765aa471a2ae7f3c633c89c4ad21b7bdfa0))

## [1.1.0](https://github.com/equinor/design-system/compare/eds-tokens@1.0.0...eds-tokens@v1.1.0) (2025-10-16)

### ✨ Added

- **eds-color-palette-generator,eds-tokens,eds-tokens-build:** use oklch in the palette config ([#4081](https://github.com/equinor/design-system/issues/4081)) ([186cc5f](https://github.com/equinor/design-system/commit/186cc5f5866c71f5aa2a0e4ed0dddb2a82a892f2))
- **eds-tokens, eds-demo, eds-tailwind:** use single css variables export ([#4098](https://github.com/equinor/design-system/issues/4098)) ([15689fb](https://github.com/equinor/design-system/commit/15689fbd0b7df201be3be1a4f5774a5f44e6403e))

## [1.0.0] - 2025-10-09

This release aligns with the v1 release of our design system.
No breaking changes or migration required.

**Note:** We're moving from v0 to v1 to signal production stability across all packages in our monorepo.

### Added

- ✨ Create and implement new build scripts by @torleifhalseth in https://github.com/equinor/design-system/pull/4004
- ✨ Update tokens by @torleifhalseth in https://github.com/equinor/design-system/pull/4010

### Changed

- 🔧 Tokens build sync setup by @torleifhalseth in https://github.com/equinor/design-system/pull/3993
- 💄 Update variables by @torleifhalseth in https://github.com/equinor/design-system/pull/4013

## [0.10.0] - 2025-09-11

### Added

- ✨ Exposed `variables-static.css` and `variables-dynamic.css` with CSS custom properties for design tokens by @torleifhalseth in https://github.com/equinor/design-system/pull/3960

### Changed

- 🔥 Remove individual package lockfiles by @pomfrida in https://github.com/equinor/design-system/pull/3930
- ⬆️ Upgrade dependencies in all packages by @pomfrida in https://github.com/equinor/design-system/pull/3933
- ⬆️ Upgrade pnpm to v10 and node to v22 by @torleifhalseth in https://github.com/equinor/design-system/pull/3964

## [0.9.2] - 2023-07-04

### Changed

- 📦️ Use `.mjs` file extension for es-modules in the build output, added `exports` field in package.json by @oddvernes in https://github.com/equinor/design-system/pull/2866
- ⬆️ Updated `rollup` to v3.x by @oddvernes in https://github.com/equinor/design-system/pull/2908

## [0.9.1] - 2023-04-25

### Added

- Added css variables for typography colors by @bjartebore in https://github.com/equinor/design-system/pull/2840

## [0.9.0] - 2022-10-19

### Changed

- ✨ Moved outline to root of ComponentToken type by @mimarz in https://github.com/equinor/design-system/pull/2395

## [0.8.0] - 2022-10-12

### Removed

- 🔥 Remove commonjs path for in eds-icons & eds-tokens by @mimarz in https://github.com/equinor/design-system/pull/2571

### Changed

- 🔧 Conform packages build, test & linting by @mimarz in https://github.com/equinor/design-system/pull/2555
- 💄 `shape.icon_button` token changed from 48px to 40px by @mimarz in https://github.com/equinor/design-system/pull/2351

## [0.7.1] - 2022-06-09

### Changed

- Upgraded dev dependencies([#2183](https://github.com/equinor/design-system/pull/2183))

## [0.7.0] - 2021-09-30

### Added

- Typgraphy tokens for `compact` `Table`

### Changed

- Updates to internal types for tokens

## [0.6.0] - 2021-05-28

### Added

- New `Typography` token [(#1370)](https://github.com/equinor/design-system/issues/1370)
  - `menu_title_hover`

### Changed

- Updated `Typography` tokens [(#1370)](https://github.com/equinor/design-system/issues/1370)
  - Reduced line-height on `h1`, `h2` & `h3`

## [0.5.8] - 2021-05-06

### Changed

- Updates to internal types for tokens

## [0.5.7] - 2021-03-19

### Fixed

- Missing dist folder 🙈

## [0.5.6] - 2021-03-17

### Added ✨

- Support for both `dashed` and `solid` style in the `Outline` type

### Changed 📓

- Preparing the ground for theming ([#1118](https://github.com/equinor/design-system/issues/1118), [#401](https://github.com/equinor/design-system/issues/401), [#882](https://github.com/equinor/design-system/issues/882), [#1136](https://github.com/equinor/design-system/issues/1136), [#1129](https://github.com/equinor/design-system/issues/1129))
  - Added CSS variables for the rgba value in tokens as a first and simple step for theming support

## [0.5.5] - 2021-02-22

### Added

- New background token: `background__semitransparent ` [#1100](https://github.com/equinor/design-system/issues/1100))

## [0.5.4] - 2020-12-11

### Fixed

- Removed postinstall script

## [0.5.3] - 2020-12-09

### Removed

- Removed component tokens in favour of the base tokens approach
  - `Table` ([#830](https://github.com/equinor/design-system/issues/830))
  - `Button` ([#831](https://github.com/equinor/design-system/issues/831))
    - Danger
    - Disabled
    - Primary
    - Secondary

## [0.5.2] - 2020-11-26

### Changed 📓

- Updated README.md

## [0.5.1] - 2020-11-26

### Added

- Types, as part of the ([Typescript Milestone](https://github.com/equinor/design-system/milestone/7?closed=1))

### Changed

- Updated line height for Cell Text (`Table`) tokens and text color for `Snackbar` [#824](https://github.com/equinor/design-system/issues/824)
- Changed module types for better support with `commonjs` and `esm`. Using the `<some-eds-npm-package>/commonjs` path on packages should no longer be needed and will be deprecated in the future ([#887](https://github.com/equinor/design-system/issues/887))

## [0.4.0] - 2020-09-02

### Added

#### Color

- Added missing overlay color `pressed_overlay_light`

### Removed

- Removed unused colors in EDS
  - `field__fill_resting`
  - `field__fill_hover`
  - `field__fill_activated`

### Changed

#### Color

- Changed `link_in_snackbars` for better contrast.

## [0.3.0] - 2020-07-15

### Changed

- Font-weight is increased from 400 (regular) to 500 (medium) in all cases where the font-size is below 16px
- Font-size is increased and line-height decreased for label and helper
- Values such as underline, uppercase etc. are now lowercase

### Removed

- tabs.inactive-text is not in use in EDS Core React and has been removed

## [0.2.1] - 2020-07-08

### Changed

- Updated tokens to include text-align even if the value is “left”

## [0.2.0] - 2020-04-30

### Changed

- Updated tokens with latest values from Figma, see the [EDS Figma changelog](https://eds.equinor.com/updates/release-information/changelog/) for more details

## [0.1.0] - 2020-02-24

### Changed

- Updated README to me abit more clearer
- Adjustments to to `package.json` to be more in line with our other packages
- New versioning of packages

## [0.0.1-alpha.7] - 2020-01-22

### Changed

- Better support for using as commonjs or esm modules in different node versions

## [0.0.1-alpha.6] - 2020-01-20

### Added

- Compiled bundle for esm, cjs and umd modules

## [0.0.1-alpha.5] - 2019-12-13

### Changed

- Base tokens are now exported as esm instead of json

## [0.0.1-alpha.4] - 2019-08-04

### Changed

- Update readme with available tokens
- New model on `base` tokens

### Added

- `table` tokens

## [0.0.1-alpha.3] - 2019-07-23

### Changed

- Update missing fields in package.json

## [0.0.1-alpha.2] - 2019-07-23

### Changed

- Update license
- Add CHANGELOG
