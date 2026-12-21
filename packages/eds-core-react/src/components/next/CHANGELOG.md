# Changelog - EDS 2.0 Beta Components

All notable changes to EDS 2.0 beta components (`@equinor/eds-core-react/next`) will be documented in this file.

These are experimental components available under the `/next` entry point. They follow semantic versioning with a `beta` prerelease tag.

## [3.0.0-beta.8](https://github.com/equinor/design-system/compare/eds-core-react-next@v3.0.0-beta.7...eds-core-react-next@v3.0.0-beta.8) (2026-12-21)


### ⚠ BREAKING CHANGES

* Badge sets `data-tone` in place of `data-color-appearance`, so CSS that targets the old attribute no longer matches. Badge needs the beta token bundle. Solid low now has a border, and the size follows the density. The `size` prop of an Icon inside a Badge has no effect.
* Select sets `data-tone` instead of `data-color-appearance`, and no longer sets `data-selectable-space` or `data-space-proportions`. The chevron is no longer accent coloured. Select needs the beta token bundle, and `data-color-scheme="dark"` for dark mode.
* the Search icon no longer sets `data-color-appearance` and is no longer accent coloured. In the error state, Input's error icon replaces the search icon. Search needs the beta token bundle, and `data-color-scheme="dark"` for dark mode.
* Menu no longer sets `data-selectable-space` or `data-space-proportions`. Menu items are taller with larger text, and the menu shows eight rows before it scrolls. Menu needs the beta token bundle, and `data-color-scheme="dark"` for dark mode.
* Link reads the beta tokens, so apps need the beta token bundle, and `data-color-scheme="dark"` on an ancestor for dark mode. Link no longer sets `data-color-appearance`, `data-font-family`, `data-font-size` or `data-line-height`. Icons that are direct children of a standalone link are sized by it, so an Icon's `size` prop has no effect there.
* Divider reads the beta tokens, so apps need the beta token bundle, and `data-color-scheme="dark"` on an ancestor for dark mode.
* the `weight` values of `Typography` and `Typography.Body` are `normal`, `medium` and `bold` (`bolder` is now `medium`, `lighter` is removed). `Typography.Header` has no `weight` prop and is always Medium. The `lineHeight` and `tracking` props are removed. Header sizes above `fourXl` and label sizes above `fiveXl` no longer exist, so `LinkSize` is narrower. The per-file font names such as `Inter-Regular` are no longer registered. Use `Inter` or `Equinor` with a weight. Inter Light is no longer shipped, so Inter at weight 300 renders as Regular.
* TextArea needs the beta token bundle, and `data-color-scheme="dark"` for dark mode. The character count no longer has `data-font-family` and `data-font-size` attributes.
* TextField needs the beta token bundle, and `data-color-scheme="dark"` for dark mode.
* Input (next) sets `data-tone` (`neutral` or `danger`) instead of `data-color-appearance`, and no longer sets `data-selectable-space`, `data-space-proportions`, `data-font-*` or `data-baseline`. Icons in `startAdornment` and `endAdornment` are sized by Input (`--eds-spacing-md`), so Icon's `size` prop has no effect there. Input needs the beta token bundle.

### ✨ Added

* add a CSS class for each typography step on top of the element defaults ([#6069](https://github.com/equinor/design-system/issues/6069)) ([44f85fd](https://github.com/equinor/design-system/commit/44f85fd6ea3a7381d12ede7194007a65401015fa))
* add an auto colour scheme and set color-scheme in the token bundle ([#6009](https://github.com/equinor/design-system/issues/6009)) ([6f2e542](https://github.com/equinor/design-system/commit/6f2e5429bd22e026ff15cb0c0f49c32056ba7258))
* move Typography to the beta tokens and add Typography.Body ([#6020](https://github.com/equinor/design-system/issues/6020)) ([5c9dc56](https://github.com/equinor/design-system/commit/5c9dc56834f3398e9871f2387151eed3cc3e93a7))
* ship element defaults for headings, paragraphs and lists in the beta CSS ([#5982](https://github.com/equinor/design-system/issues/5982)) ([89f8d83](https://github.com/equinor/design-system/commit/89f8d83e837de8dc1f6dd3d464a82ee1ce9d8f60))


### ♻️ Refactoring

* migrate Badge (next) to beta tokens ([#6059](https://github.com/equinor/design-system/issues/6059)) ([e7228a7](https://github.com/equinor/design-system/commit/e7228a70ac841ca5866afb02281006ae7d5834a8))
* migrate Divider (next) to beta tokens ([#6021](https://github.com/equinor/design-system/issues/6021)) ([9c0c047](https://github.com/equinor/design-system/commit/9c0c047c870e8f652dbe027e64bc624c78dddb55))
* migrate Input (next) to beta tokens ([#5898](https://github.com/equinor/design-system/issues/5898)) ([2891edc](https://github.com/equinor/design-system/commit/2891edc7e89608ff0508a813dabed3ba11b16941))
* migrate Link (next) to beta tokens ([#6042](https://github.com/equinor/design-system/issues/6042)) ([1fdad4f](https://github.com/equinor/design-system/commit/1fdad4fc1b6eb5728c23e52920f01541bd6314bf))
* migrate Menu (next) to beta tokens ([#6037](https://github.com/equinor/design-system/issues/6037)) ([5da5650](https://github.com/equinor/design-system/commit/5da565017dcf9a8f4cf7ba7de35628a4bee15757))
* migrate Search (next) to beta tokens ([#6022](https://github.com/equinor/design-system/issues/6022)) ([af24064](https://github.com/equinor/design-system/commit/af2406411e9a55013b51528e09e3dfe33a7bdef7))
* migrate Select (next) to beta tokens ([#6041](https://github.com/equinor/design-system/issues/6041)) ([653fce2](https://github.com/equinor/design-system/commit/653fce26abb8a6c4ac7bb73b91562b5e0ed843c3))
* migrate TextArea (next) to beta tokens ([#5961](https://github.com/equinor/design-system/issues/5961)) ([bac820b](https://github.com/equinor/design-system/commit/bac820b32aabb182c99d5e2cfc5d95c2afa21523))
* migrate TextField (next) to beta tokens ([#5960](https://github.com/equinor/design-system/issues/5960)) ([1945c17](https://github.com/equinor/design-system/commit/1945c17220e3b9b1df2a94bfc2f77ec8e9b5edf9))
* use the duration token in the migrated /next components ([#6058](https://github.com/equinor/design-system/issues/6058)) ([f648223](https://github.com/equinor/design-system/commit/f6482234f4ffe24032c7fa922715f7c04d5570c2))

## [3.0.0-beta.7](https://github.com/equinor/design-system/compare/eds-core-react-next@v3.0.0-beta.6...eds-core-react-next@v3.0.0-beta.7) (2026-11-20)


### ⚠ BREAKING CHANGES

* the TypeScript tokens under `@equinor/eds-tokens/next/ts/*` are now one file per colour scheme and density (`light-comfortable` and five more), each exporting `theme` with the semantic layer only. The `semantic`, `density`, `colors`, `primitives`, `font`, `elevation` and `color-scheme` modules are removed. The `layers` of a shadow use the platform's field names (`offsetX`, `offsetY`, `blur`, `spread`, `color`, `inset`) instead of React Native's shadow fields.
* Switch (next) sets `data-tone="accent"` instead of `data-color-appearance`, and no longer sets `data-selectable-space`, `data-space-proportions` or `data-font-size`. Switch needs the beta token bundle.
* Checkbox (next) sets `data-tone="accent"` instead of `data-color-appearance`, and no longer sets `data-selectable-space` or `data-space-proportions`. Checkbox needs the beta token bundle.
* Radio (next) sets `data-tone="accent"` instead of `data-color-appearance`, and no longer sets `data-selectable-space` or `data-space-proportions`. A Radio without a label is a rounded square with the same padding and hover fill as a labelled Radio, instead of a circle. Radio needs the beta token bundle.
* Field.Label, Field.Description and Field.HelperMessage no longer set `data-baseline`, so their text is not trimmed and Field-based components get taller labels. Field needs the beta token bundle.

### ✨ Added

* publish the TypeScript tokens as one file per colour scheme and density ([#5930](https://github.com/equinor/design-system/issues/5930)) ([b2b8f3c](https://github.com/equinor/design-system/commit/b2b8f3c1bf10da921e6b551ad8f95ff20f715b8e))


### 🐛 Fixed

* default beta colour tokens to light when no data-color-scheme is set ([#5835](https://github.com/equinor/design-system/issues/5835)) ([b26fde5](https://github.com/equinor/design-system/commit/b26fde564e142708977665d42bfd9c2cb45445bb))


### ♻️ Refactoring

* migrate Checkbox (next) to beta tokens ([#5796](https://github.com/equinor/design-system/issues/5796)) ([11aedac](https://github.com/equinor/design-system/commit/11aedace921ac02cbbf28d9d62802304c321e089))
* migrate Field (next) to beta tokens ([#5794](https://github.com/equinor/design-system/issues/5794)) ([e5710cd](https://github.com/equinor/design-system/commit/e5710cd03cf4316930f2a75befeb6a6b2205de64))
* migrate Radio (next) to beta tokens ([#5803](https://github.com/equinor/design-system/issues/5803)) ([22b8515](https://github.com/equinor/design-system/commit/22b851558a36152eb0bf0adab567dcbb66e68548))
* migrate Switch (next) to beta tokens ([#5887](https://github.com/equinor/design-system/issues/5887)) ([531ac93](https://github.com/equinor/design-system/commit/531ac93348c6a3c3316f88e15dffd6e57e898d96))

## [3.0.0-beta.6](https://github.com/equinor/design-system/compare/eds-core-react-next@v3.0.0-beta.5...eds-core-react-next@v3.0.0-beta.6) (2026-11-04)


### 🐛 Fixed

* describe AvatarNameLabel for agents ([#5845](https://github.com/equinor/design-system/issues/5845)) ([ece25d6](https://github.com/equinor/design-system/commit/ece25d63bfc3b325f429700a064e934ed1d55c49))

## [3.0.0-beta.5](https://github.com/equinor/design-system/compare/eds-core-react-next@v3.0.0-beta.4...eds-core-react-next@v3.0.0-beta.5) (2026-11-02)


### ⚠ BREAKING CHANGES

* Button reads the beta token bundle, so apps need it and `data-color-scheme` for colours. Icons that are direct children of Button follow the button's size and density, so an `Icon`'s `size` prop no longer changes them.
* Chip reads the beta token bundle, so apps need it and `data-color-scheme` for colours. Icons that are children of a Chip take the chip's icon size, so an `Icon`'s `size` prop no longer changes them. Chip sets `data-tone` instead of `data-color-appearance`, so CSS that targets `.eds-chip[data-color-appearance]` no longer matches. Chip no longer sets `data-selectable-space`, and density follows `compact`, `comfortable` and `relaxed`.
* Icon reads its size from the beta token bundle, so apps need it. Icon sets `data-size` instead of `data-icon-size`. `size` now maps to the spacing token of the same name, and an Icon without `size` is `xl` (24px) whatever the surrounding text. To keep today's size, move up one name. The old names still compile, so TypeScript only catches `xs`:

  | Old          | New                                         |
  | ------------ | ------------------------------------------- |
  | `xs` (16px)  | `md`                                        |
  | `sm` (18px)  | no 18px size: `md` (16px) or `lg` (20px). The new `sm` is 12px |
  | `md` (20px)  | `lg`                                        |
  | `lg` (24px)  | `xl`                                        |
  | `xl` (28px)  | `2xl`                                       |
  | `2xl` (32px) | `3xl`                                       |
  | `3xl` (37px) | no equivalent, `3xl` (32px) or `4xl` (40px) |
  | `4xl` (42px) | no equivalent, `4xl` (40px) or `5xl` (48px) |
  | `5xl` (48px) | `5xl`                                       |

### ✨ Added

* add Avatar and AvatarNameLabel ([#5089](https://github.com/equinor/design-system/issues/5089)) ([cd16c6d](https://github.com/equinor/design-system/commit/cd16c6d36ab5ff002578fb0aece9072c5dd00f83))


### 🐛 Fixed

* expand Accordion panel in browsers without calc-size() ([#5740](https://github.com/equinor/design-system/issues/5740)) ([ce73731](https://github.com/equinor/design-system/commit/ce73731421d3b840d20921d3cfd476746b604faf))


### ♻️ Refactoring

* migrate Button to the beta tokens ([#5222](https://github.com/equinor/design-system/issues/5222)) ([d7ee02b](https://github.com/equinor/design-system/commit/d7ee02b1467b940217095b25aef1b519aea90f3d))
* migrate Chip to the beta tokens ([#5225](https://github.com/equinor/design-system/issues/5225)) ([e34181a](https://github.com/equinor/design-system/commit/e34181a1bec007e5f1559b6a4c19c1d8a84bf493))
* migrate Icon to the beta tokens ([#5735](https://github.com/equinor/design-system/issues/5735)) ([4479f6b](https://github.com/equinor/design-system/commit/4479f6be99fb406c92bc3a662683b80e908d2bf5))

## [3.0.0-beta.4](https://github.com/equinor/design-system/compare/eds-core-react-next@v3.0.0-beta.3...eds-core-react-next@v3.0.0-beta.4) (2026-10-19)


### ⚠ BREAKING CHANGES

* Checkbox no longer accepts `helperMessage`. Helper messages are not part of the Checkbox design.

### ✨ Added

* import the legacy token bundle into `@layer eds-tokens-legacy` and declare the full EDS layer order, so consumer CSS without a layer overrides tokens without a specificity fight ([#5653](https://github.com/equinor/design-system/issues/5653)) ([5352fbe](https://github.com/equinor/design-system/commit/5352fbee3b9750f822d408a2be9f8c631abfd96e)), closes [#5423](https://github.com/equinor/design-system/issues/5423)


### 🐛 Fixed

* remove helperMessage prop from Checkbox ([#5644](https://github.com/equinor/design-system/issues/5644)) ([586c057](https://github.com/equinor/design-system/commit/586c057f517a19d1066725b57c070db3c531d0ad))

## [3.0.0-beta.3](https://github.com/equinor/design-system/compare/eds-core-react-next@v3.0.0-beta.2...eds-core-react-next@v3.0.0-beta.3) (2026-10-13)


### ⚠ BREAKING CHANGES

* a consumer-supplied `id` is now applied verbatim to the input in TextField, TextArea, Search, Autocomplete and Select. It was previously suffixed with `-input`. Code that targeted `#my-id-input`, or pointed an external `htmlFor`/`aria-describedby` at it, must use `#my-id`. The same applies to the public `useFieldIds` hook: `useFieldIds(id)` now returns `id` itself as `inputId`, previously `${id}-input`. The derived ids (`my-id-label`, `my-id-description`, `my-id-helper-message`) are unchanged.

### 🐛 Fixed

* apply consumer id verbatim to input in next Field-based components ([#5564](https://github.com/equinor/design-system/issues/5564)) ([17e6647](https://github.com/equinor/design-system/commit/17e66471180ee165882eb792b84a7463903d4772))
* enable the Autocomplete Add option when no option matches exactly ([#5605](https://github.com/equinor/design-system/issues/5605)) ([73d423c](https://github.com/equinor/design-system/commit/73d423c2f140c2ee37768963f0c1a8e732d4b83b))
* keep the child's ref and honour preventDefault in Slot (next) ([#5627](https://github.com/equinor/design-system/issues/5627)) ([4bebe6c](https://github.com/equinor/design-system/commit/4bebe6c51094e21c5f101338449a3bc97bb22a07))

## [3.0.0-beta.2](https://github.com/equinor/design-system/compare/eds-core-react-next@v3.0.0-beta.1...eds-core-react-next@v3.0.0-beta.2) (2026-09-30)


### ⚠ BREAKING CHANGES

* `.eds-input` changes meaning — it is now the Input root container, while the native `<input>`/`<textarea>` carries `.control`. Any existing rule targeting `.eds-input` will silently match the wrong element. Consumers targeting any of the renamed classes in their own CSS must update. See ADR 0006 for the flat class name convention.
* `className` and `style` now land on the outer wrapper element of `Checkbox`, `Radio` and `Switch`, not on the hidden native `<input>`. For `Checkbox` and `Radio` both props move; for `Switch` only `style` moves, as its `className` already targeted the root. To reach the native input, use a descendant selector, e.g. `.my-checkbox input { ... }`.
* `className` and `style` now land on the root element of Input, TextField, Select, TextArea, Autocomplete and Search. They previously landed on the native `<input>` or `<textarea>`, and in Select on the inner `div.eds-select` wrapper. `Input.containerClassName` is removed; use `className`, which now targets that same container. To reach the native element, use a descendant selector, e.g. `.my-field input { ... }` (`.my-field select` in Select, `.my-field textarea` in TextArea).
* default Tooltip (next) placement to bottom, matching EDS 1.0 ([#5509](https://github.com/equinor/design-system/issues/5509))

### 🐛 Fixed

* convert Input and TextField BEM classes to flat class names ([#5127](https://github.com/equinor/design-system/issues/5127)) ([e329f5a](https://github.com/equinor/design-system/commit/e329f5affc39fc5170412913e5eb67a05ca98d5f))
* default Tooltip (next) placement to bottom, matching EDS 1.0 ([#5509](https://github.com/equinor/design-system/issues/5509)) ([1c553ac](https://github.com/equinor/design-system/commit/1c553ac57c27f4d821f7a5f48000fee51416224b))
* make Tooltip (next) fall back to a free side instead of shifting ([#5479](https://github.com/equinor/design-system/issues/5479)) ([e85c7d7](https://github.com/equinor/design-system/commit/e85c7d7cc6d26360ed56c11b71321e39e5815104))
* reflect inherited disabled state in Checkbox, Radio and Switch in /next ([#5406](https://github.com/equinor/design-system/issues/5406)) ([cdbd403](https://github.com/equinor/design-system/commit/cdbd4035a024aad539890b900729f4c53302b728))
* route className and style to outer wrapper in Checkbox, Radio and Switch ([#5410](https://github.com/equinor/design-system/issues/5410)) ([fe45fb3](https://github.com/equinor/design-system/commit/fe45fb332443e7e21bf8fb704b98da78c9bc8cbb))
* route className and style to root element in next text input components ([#5409](https://github.com/equinor/design-system/issues/5409)) ([8bcaf63](https://github.com/equinor/design-system/commit/8bcaf6368e801ed6ee1d6befcd94ebd96e36c087))

## [3.0.0-beta.1](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.8.0-beta.1...eds-core-react-next@v3.0.0-beta.1) (2026-07-20)


### ⚠ BREAKING CHANGES

* consumers targeting these class names directly in their own CSS must update to the new flat names.

### 🐛 Fixed

* convert Banner BEM classes to flat class names ([#5114](https://github.com/equinor/design-system/issues/5114)) ([778515c](https://github.com/equinor/design-system/commit/778515ca9e2eb6144fcf96f57b483d6afdaae25d))
* convert Field, Switch, Radio, Checkbox BEM classes to flat class names ([#5115](https://github.com/equinor/design-system/issues/5115)) ([84906f3](https://github.com/equinor/design-system/commit/84906f3932d6049190ca91859c7b9a03968ab7d3))

## [2.8.0-beta.1](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.7.0-beta.1...eds-core-react-next@v2.8.0-beta.1) (2026-06-23)


### ✨ Added

* Badge EDS 2.0 ([#4999](https://github.com/equinor/design-system/issues/4999)) ([2235377](https://github.com/equinor/design-system/commit/2235377b318cb4c75712d6b2380d16caa3aef721))
* Dialog EDS 2.0 ([#4956](https://github.com/equinor/design-system/issues/4956)) ([e2f6df2](https://github.com/equinor/design-system/commit/e2f6df2f62991d3f5a0205b416ffcf5d880a3d17))
* Select EDS 2.0 ([#4918](https://github.com/equinor/design-system/issues/4918)) ([0be44ad](https://github.com/equinor/design-system/commit/0be44adfbf0a45ad27b6b6b5f3a0cfb7337c4ec9))


### 🐛 Fixed

* correct TextArea helper message spacing in both density modes ([#4986](https://github.com/equinor/design-system/issues/4986)) ([f1a3b4d](https://github.com/equinor/design-system/commit/f1a3b4dcab016f4236e0d10ffcf63af4e25d6486))
* remove box-shadow from Switch handle ([#4980](https://github.com/equinor/design-system/issues/4980)) ([2f0dd96](https://github.com/equinor/design-system/commit/2f0dd96d685107e5d770bbfb00b8dde8cf80869a)), closes [#4838](https://github.com/equinor/design-system/issues/4838)
* replace styled-components Progress with spinning icon in Autocomplete ([#4982](https://github.com/equinor/design-system/issues/4982)) ([9581f89](https://github.com/equinor/design-system/commit/9581f892ef28d8d4fa1195ef05818c5fadf34f4c))
* rely on parent flex gap for Field helper-message spacing ([#5080](https://github.com/equinor/design-system/issues/5080)) ([8a18fb6](https://github.com/equinor/design-system/commit/8a18fb697aaeab3bdab6f14bd3a47160377b58a7))
* replace styled-components Tooltip with next/Tooltip in TextField and TextArea ([#4981](https://github.com/equinor/design-system/issues/4981)) ([e3ea724](https://github.com/equinor/design-system/commit/e3ea724eb99e9a3511686c07a2d7b9232f38cb10))


### ♻️ Refactoring

* migrate Banner.Message and Chip label off TypographyNext ([#4984](https://github.com/equinor/design-system/issues/4984)) ([ea19590](https://github.com/equinor/design-system/commit/ea195904f5321e89930f3d0247025ac4deeb9283)), closes [#4835](https://github.com/equinor/design-system/issues/4835) [#4836](https://github.com/equinor/design-system/issues/4836)

## [2.7.0-beta.1](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.6.0-beta.1...eds-core-react-next@v2.7.0-beta.1) (2026-05-27)


### ✨ Added

* Add Accordion component ([#4912](https://github.com/equinor/design-system/issues/4912)) ([fbe6874](https://github.com/equinor/design-system/commit/fbe6874a31249ada38656cd1444f770cf4004554))
* Add Autocomplete component ([#4808](https://github.com/equinor/design-system/issues/4808)) ([10e0217](https://github.com/equinor/design-system/commit/10e0217f266a97ef09f6972f6e4824d83ff29049))

## [2.6.0-beta.1](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.6.0-beta.0...eds-core-react-next@v2.6.0-beta.1) (2026-05-20)


### 🐛 Fixed

* publish with correct workspace dependencies — 2.6.0-beta.0 had unresolved `workspace:^` references that prevented installation via npm (CI workflow issue, no code changes in /next)

## [2.6.0-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.5.0-beta.0...eds-core-react-next@v2.6.0-beta.0) (2026-05-20)


### ✨ Added

* add Divider component to next/ ([#4844](https://github.com/equinor/design-system/issues/4844)) ([b5706db](https://github.com/equinor/design-system/commit/b5706dbb3dbb8e3617660e99bfa98a384feb3ed1))


### 🐛 Fixed

* correct Chip height to match Figma design spec ([#4871](https://github.com/equinor/design-system/issues/4871)) ([3364526](https://github.com/equinor/design-system/commit/3364526b79b697bdd33019eab6d7c8d25d53294e))


### ♻️ Refactoring

* migrate Field off TypographyNext ([#4843](https://github.com/equinor/design-system/issues/4843)) ([6cbc34d](https://github.com/equinor/design-system/commit/6cbc34d791eb4c7219a523826c26cf08e8d3dce2))

## [2.5.0-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.4.1-beta.0...eds-core-react-next@v2.5.0-beta.0) (2026-04-23)


### ✨ Added

* add asChild prop to Button (next) ([#4810](https://github.com/equinor/design-system/issues/4810)) ([06d961a](https://github.com/equinor/design-system/commit/06d961a49ad79a48e383a23265321d7c1babea16))
* add Chip component to next/ ([#4802](https://github.com/equinor/design-system/issues/4802)) ([81c6111](https://github.com/equinor/design-system/commit/81c61117fff150bcdd15f141afc223488b545f69))
* CSS-first typography system and Foundation element styles ([#4660](https://github.com/equinor/design-system/issues/4660)) ([284fbf6](https://github.com/equinor/design-system/commit/284fbf667d497ae24410ffbb9f7acff1e5e91c36)), closes [#4659](https://github.com/equinor/design-system/issues/4659)

## [2.4.1-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.4.0-beta.0...eds-core-react-next@v2.4.1-beta.0) (2026-04-14)


### 🔨 Refactored

* add Slot utility and asChild prop to Link ([#4778](https://github.com/equinor/design-system/issues/4778)) ([fae4e42](https://github.com/equinor/design-system/commit/fae4e4248e6fb9a2f7466f9a6dbc2d4763fe30f0))

## [2.4.0-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.3.6-beta.0...eds-core-react-next@v2.4.0-beta.0) (2026-04-08)


### ✨ Added

* add Banner component ([#4626](https://github.com/equinor/design-system/issues/4626)) ([44893b5](https://github.com/equinor/design-system/commit/44893b552bff463ae26dfc20c2a57a46d3108995))
* add Link component ([#4601](https://github.com/equinor/design-system/issues/4601)) ([05019e2](https://github.com/equinor/design-system/commit/05019e2a4686a7df7818c295048c3dd116b84326))
* add Search component ([#4637](https://github.com/equinor/design-system/issues/4637)) ([83a8446](https://github.com/equinor/design-system/commit/83a8446fe10aab3fadfca2685a5c98b211a72e97))
* add TextArea component ([#4652](https://github.com/equinor/design-system/issues/4652)) ([cfd254c](https://github.com/equinor/design-system/commit/cfd254cc829322e62c8417e69b0cdc3ce035cf40))
* add Tooltip component ([#4751](https://github.com/equinor/design-system/issues/4751)) ([dc96a24](https://github.com/equinor/design-system/commit/dc96a24122908404d6a4c26b1bec0cdc51813f98))

## [2.3.6-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.3.5-beta.0...eds-core-react-next@v2.3.6-beta.0) (2026-03-20)


### 🐛 Fixed

* add missing BEM classes to next components ([#4638](https://github.com/equinor/design-system/issues/4638)) ([0cf8194](https://github.com/equinor/design-system/commit/0cf8194431b70bb56cb7da5af14e53c8be0dd7ac))

## [2.3.5-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.3.4-beta.0...eds-core-react-next@v2.3.5-beta.0) (2026-03-03)


### 🐛 Fixed

* update Icon to follow next/ conventions ([#4612](https://github.com/equinor/design-system/issues/4612)) ([559d022](https://github.com/equinor/design-system/commit/559d0222718765aa41702b4151e38e81114924ed))

## [2.3.4-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.3.3-beta.0...eds-core-react-next@v2.3.4-beta.0) (2026-02-25)


### 🐛 Fixed

* use EDS Button for TextField info icon and fix helper message gap ([#4569](https://github.com/equinor/design-system/issues/4569)) ([28b0035](https://github.com/equinor/design-system/commit/28b0035fb8a699098f5fc9ae6356ff1f3b3781a6))

## [2.3.3-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.3.2-beta.0...eds-core-react-next@v2.3.3-beta.0) (2026-02-20)


### 🐛 Fixed

* improve Input component alignment and sizing ([#4531](https://github.com/equinor/design-system/issues/4531)) ([7564780](https://github.com/equinor/design-system/commit/756478081e2a549d9bd837bbc0f33dda825c80bf))

## [2.3.2-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.3.1-beta.0...eds-core-react-next@v2.3.2-beta.0) (2026-02-19)


### ♻️ Refactoring

* simplify Button CSS by removing TypographyNext and using explicit heights ([#4514](https://github.com/equinor/design-system/issues/4514)) ([79fa2d6](https://github.com/equinor/design-system/commit/79fa2d6e57997aca9f9d3bce9b8566f21eaa74df))
* use semantic disabled tokens in next components ([#4529](https://github.com/equinor/design-system/issues/4529)) ([6d4bbd9](https://github.com/equinor/design-system/commit/6d4bbd9a292e85b8b5f8bf8fd018b78ae2501fad))

## [2.3.1-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.3.0-beta.0...eds-core-react-next@v2.3.1-beta.0) (2026-01-29)


### ✨ Added

* Button component ([#4389](https://github.com/equinor/design-system/issues/4389)) ([94c9fbc](https://github.com/equinor/design-system/commit/94c9fbc148833e611f4c3b6ed9df6baf7a3b3d09))
* Radio component ([#4388](https://github.com/equinor/design-system/issues/4388)) ([b9cd9c3](https://github.com/equinor/design-system/commit/b9cd9c3931bbe666d2739b94335419107559a23b))
* Checkbox component ([#4208](https://github.com/equinor/design-system/issues/4208)) ([6171f95](https://github.com/equinor/design-system/commit/6171f95b4581d2e36d5bd14ea1204ba7357bb113))
* Field and HelperMessage components ([#4332](https://github.com/equinor/design-system/issues/4332)) ([6bbbad5](https://github.com/equinor/design-system/commit/6bbbad5feb18963054ef502cc83a6751c7d8592a))
* Input and TextField components ([8dd4dca](https://github.com/equinor/design-system/commit/8dd4dca74a6699a5cd1dfbf8977117c9e48fc445))
* Switch component ([#4387](https://github.com/equinor/design-system/issues/4387)) ([0a5226d](https://github.com/equinor/design-system/commit/0a5226d45bb5664c758240d03e3c0331369c875b))


### 🐛 Fixed

* align Checkbox CSS with Radio token usage ([#4393](https://github.com/equinor/design-system/issues/4393)) ([b5f886d](https://github.com/equinor/design-system/commit/b5f886d8eb7ca0ac39786ae9a016ab47ea20a3b2))
* align Switch with selection controls 2.0 ([#4394](https://github.com/equinor/design-system/issues/4394)) ([ba2d2fa](https://github.com/equinor/design-system/commit/ba2d2fab0b8e09ddcae13a4151c573a018051b68))
* update Field stories to use Input component ([#4397](https://github.com/equinor/design-system/issues/4397)) ([91a8626](https://github.com/equinor/design-system/commit/91a86264b65e3d888c4688e73af431a6e2d65802))


### 📝 Changed

* organize EDS 2.0 component navigation ([#4398](https://github.com/equinor/design-system/issues/4398)) ([44751b1](https://github.com/equinor/design-system/commit/44751b1c798d740da2d24ea7a13930e81a6f832c))


## [2.3.0-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.2.1-beta.0...eds-core-react-next@v2.3.0-beta.0) (2026-01-16)

**Version correction release.** This release contains the same code as `2.2.0-beta.0`, republished with correct version number.

The previous release `2.2.0-beta.0` was incorrectly versioned since `2.2.1-beta.0` already existed. This caused semver ordering issues where users on `2.2.1-beta.0` would not receive the update.

### ✨ Added

- Icon Component 2.0 ([#4331](https://github.com/equinor/design-system/issues/4331)) ([95c589a](https://github.com/equinor/design-system/commit/95c589aaeb9883793e3ee59d7e4079614027bbfa))

### 📝 Changed

- **eds-core-react:** add Figma Code Connect setup and documentation ([#4363](https://github.com/equinor/design-system/issues/4363)) ([e468ec2](https://github.com/equinor/design-system/commit/e468ec2fcab569c3cb742e4692abd6ccf8b3d25b))

## [2.2.0-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.2.1-beta.0...eds-core-react-next@v2.2.0-beta.0) (2026-01-15)

**Deprecated:** This version was incorrectly published. Use `2.3.0-beta.0` instead.

## [2.1.2-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.1.1-beta.0...eds-core-react-next@v2.1.2-beta.0) (2025-12-15)

### 🔧 Chores

- setup beta release workflow for eds-core-react 2.2.1-beta.0 ([f11fb44](https://github.com/equinor/design-system/commit/f11fb44ab949e1e2997334915b1f641b1d413bcf))

## [2.2.1-beta.0](https://github.com/equinor/design-system/compare/eds-core-react-next@v2.1.0-beta.0...eds-core-react-next@v2.1.1-beta.0) (2025-12-11)

### 🔧 Chores

- add /next subpath + (beta) release please for next components ([#4251](https://github.com/equinor/design-system/issues/4251)) ([0184d22](https://github.com/equinor/design-system/commit/0184d223620328a51a8e7f0162a548dfe40feb1b))
- sync beta version and include component name in tag ([#4320](https://github.com/equinor/design-system/issues/4320)) ([ee861e2](https://github.com/equinor/design-system/commit/ee861e2c773d8055e18247f1d91c44edcf434452))
