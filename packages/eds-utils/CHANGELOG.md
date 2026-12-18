# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [2.2.3](https://github.com/equinor/design-system/compare/eds-utils@v2.2.2...eds-utils@v2.2.3) (2026-12-18)


### 🐛 Fixed

* devtools action di… ([c198da4](https://github.com/equinor/design-system/commit/c198da4dbcdb868d19b110130d5d623329308592))

## [2.2.2](https://github.com/equinor/design-system/compare/eds-utils@v2.2.1...eds-utils@v2.2.2) (2026-10-13)


### 🐛 Fixed

* keep the child's ref when reading it from a React 18 element ([#5627](https://github.com/equinor/design-system/issues/5627)) ([4bebe6c](https://github.com/equinor/design-system/commit/4bebe6c51094e21c5f101338449a3bc97bb22a07))

## [2.2.1](https://github.com/equinor/design-system/compare/eds-utils@v2.2.0...eds-utils@v2.2.1) (2026-05-20)


### 🐛 Fixed

* publish with correct workspace dependencies — 2.2.0 had an unresolved `workspace:^` reference to `@equinor/eds-tokens` that prevented installation via npm (CI workflow issue, no code changes)

## [2.2.0](https://github.com/equinor/design-system/compare/eds-utils@v2.1.0...eds-utils@v2.2.0) (2026-05-20)


### ✨ Added

* `getElementRef` helper to read refs across React 18 and 19 ([#4904](https://github.com/equinor/design-system/issues/4904)) ([d095239](https://github.com/equinor/design-system/commit/d0952399a167ec5a54e7b99353007d6649191d02))

## [2.1.0](https://github.com/equinor/design-system/compare/eds-utils@v2.0.0...eds-utils@v2.1.0) (2026-03-20)


### ✨ Added

* support React 18 and 19 ([#4648](https://github.com/equinor/design-system/issues/4648)) ([38ff591](https://github.com/equinor/design-system/commit/38ff5918f95a799e1d1ab44178b4647b6dd00887))

## [2.0.0](https://github.com/equinor/design-system/compare/eds-utils@v1.1.0...eds-utils@v2.0.0) (2025-11-06)

### ⚠ BREAKING CHANGES

- **eds-core-react, eds-tokens:** add spacing foundation variables, fix names in old variables and remove density specific spacing variables. eds-tokens package is now a peerDependency in eds-core-react to support using the new variables. ([#4200](https://github.com/equinor/design-system/issues/4200))
- **eds-core-react, eds-utils:** Improve onChange handler typing for TextField component and remove multiline support ([#4134](https://github.com/equinor/design-system/issues/4134))

### ✨ Added

- **eds-core-react, eds-tokens:** add spacing foundation variables, fix names in old variables and remove density specific spacing variables. eds-tokens package is now a peerDependency in eds-core-react to support using the new variables. ([#4200](https://github.com/equinor/design-system/issues/4200)) ([7621866](https://github.com/equinor/design-system/commit/7621866194f67d4118167285e9209c5a5194217c))

### 🐛 Fixed

- **eds-core-react, eds-utils:** Improve onChange handler typing for TextField component and remove multiline support ([#4134](https://github.com/equinor/design-system/issues/4134)) ([72c5f78](https://github.com/equinor/design-system/commit/72c5f78c1eba95beeb1e4363b3808168f3683745))

## [1.1.0](https://github.com/equinor/design-system/compare/eds-utils@v1.0.1...eds-utils@v1.1.0) (2025-10-29)

### ✨ Added

- **eds-core-react, eds-utils:** Create base typography component and opinionated heading and paragraph ([b2130c6](https://github.com/equinor/design-system/commit/b2130c6f2be82e63549caacf876f263253292f87)), closes [#4125](https://github.com/equinor/design-system/issues/4125)

### 🐛 Fixed

- Use semver ranges for internal eds dependencies ([#4163](https://github.com/equinor/design-system/issues/4163)) ([7cc8abe](https://github.com/equinor/design-system/commit/7cc8abe64f64f4e5a9081e21e19f71947f354c14))

### 🔧 Chores

- ⬆️ Update dependencies ([#4158](https://github.com/equinor/design-system/issues/4158)) ([344e555](https://github.com/equinor/design-system/commit/344e555ff53ed307026ebb68761281a563c3d3cf))

## [1.0.1](https://github.com/equinor/design-system/compare/eds-utils@1.0.0...eds-utils@v1.0.1) (2025-10-16)

### 🔧 Chores

- 🔧 Align peer deps across packages ([#4066](https://github.com/equinor/design-system/issues/4066)) ([869afad](https://github.com/equinor/design-system/commit/869afadb4a5a34b2c0f105cd1b834e4c824213aa))

## [1.0.0] - 2025-10-09

This release marks the utilities package as **production-ready**. The v1.0.0 milestone signals API stability and our commitment to semantic versioning.

### BREAKING CHANGES ⚠️

- **React 19 Required**: This version requires React >= 19.0.0. Previous versions are not compatible with React 19, and this version is not compatible with React 18.

### Changed

- chore: React 19 upgrade by @pomfrida in https://github.com/equinor/design-system/pull/4007

## [0.9.0] - 2025-09-11

### Added

- ✨ Added a Firefox detection util by @pomfrida in https://github.com/equinor/design-system/pull/3957

### Changed

- 🔥 Remove individual package lockfiles by @pomfrida in https://github.com/equinor/design-system/pull/3930
- ⬆️ Upgrade dependencies in all packages by @pomfrida in https://github.com/equinor/design-system/pull/3933
- ⬆️ Upgrade pnpm to v10 and node to v22 by @torleifhalseth in https://github.com/equinor/design-system/pull/3964

## [0.8.8] - 2025-08-27

### Changed

- ⬆️ Upgrade dependencies by @pomfrida in https://github.com/equinor/design-system/pull/3881

## [0.8.7] - 2025-04-11

### Changed

- `useHideBodyScroll`: Refactored useHideBodyScroll hook for improved reliability in https://github.com/equinor/design-system/pull/3749

## [0.8.6] - 2025-01-17

### Changed

- `useId`: changed from randomly generated number to deterministic counter in order to support server side rendering by @sebastianvitterso in https://github.com/equinor/design-system/pull/3706

## [0.8.5] - 2024-05-14

### Changed

- ⬆️ Updated prod dependencies by @oddvernes in https://github.com/equinor/design-system/pull/3425

## [0.8.4] - 2024-02-09

### Changed

- 🔧 Updated `babel` browserlist from "defaults" to "last 2 versions of chrome/edge/firefox/safari". This reduces build size significantly and removes all the babel runtime helpers. by @oddvernes in https://github.com/equinor/design-system/pull/3219

## [0.8.3] - 2023-10-20

### Fixed

- ⬆️ Update `@babel/runtime` to fix a vulnerability in its dependency `@babel/traverse` (https://nvd.nist.gov/vuln/detail/CVE-2023-45133) by @oddvernes in https://github.com/equinor/design-system/pull/3115

## [0.8.2] - 2023-09-26

### Added

- ⬆️ Support `Styled-components` v6 by @oddvernes in https://github.com/equinor/design-system/pull/3050

## [0.8.1] - 2023-07-14

### Added

- ✨ `useIsInDialog`: new hook to detect if an element is inside a `dialog` @oddvernes in https://github.com/equinor/design-system/pull/2970

## [0.8.0] - 2023-07-10

### Changed

- 💄`useHideBodyScroll`: added scrollbar detection and handling to prevent layout shift by @oddvernes in https://github.com/equinor/design-system/pull/2950
- ⬆️Updated dependencies @oddvernes in https://github.com/equinor/design-system/pull/2925
- ⬆️Updated Rollup to v3.x @oddvernes in https://github.com/equinor/design-system/pull/2908

### Removed

- 🔥Removed deprecated usePopper hook @oddvernes in https://github.com/equinor/design-system/pull/2955

## [0.7.0] - 2022-11-04

### Added

- ✨`useIsomorphicLayoutEffect`: new hook for better ssr support by @oddvernes in https://github.com/equinor/design-system/pull/2631

## [0.6.0] - 2022-10-19

### Added

- ✨ `typographyMixin` by @mimarz in https://github.com/equinor/design-system/pull/2395

## [0.5.0] - 2022-10-12

### Changed

- 🔧 Conform packages build, test & linting by @mimarz in https://github.com/equinor/design-system/pull/2555

## [0.4.0] - 2022-10-05

### Changed

- ⬆️ Upgrade to React 18 by @mimarz in https://github.com/equinor/design-system/pull/2510

## [0.3.0] - 2022-09-08

### Added

- ✨ Added `mergeRefs` utility function, this replaces `useCombinedRefs` and works the same way, except it doesn't internally memoize the ref, by @oddvernes in https://github.com/equinor/design-system/pull/2381
- ✨ Added OverridableComponent type by @oddvernes in https://github.com/equinor/design-system/pull/2410

### Removed

- 🗑️ `useCombinedRefs` was removed/renamed to `mergeRefs` by @oddvernes in https://github.com/equinor/design-system/pull/2381

### Deprecated

- 🗑️ Marked `usePopper` as Deprecated by @oddvernes in https://github.com/equinor/design-system/pull/2463

## [0.2.3] - 2022-06-24

### Changed

- ⬆️ Upgrade popperjs dependencies by @mimarz in https://github.com/equinor/design-system/pull/2347

## [0.2.2] - 2022-06-08

### Changed

- Upgraded dev dependencies & fixed missing types([#2183](https://github.com/equinor/design-system/pull/2183))

## [0.2.1] - 2022-04-06

### Changed

- Support for passed `null` element type on `useOutsideClick` hook ([#2068](https://github.com/equinor/design-system/issues/2068))

## [0.2.0] - 2022-03-18

### Changed

- Changed `usePopper` params to object instead

### Fixed

- Nullable anchorEl param for `useOutsideClick`

## [0.1.0] - 2022-01-05

### Changed

- First release of eds-utils
