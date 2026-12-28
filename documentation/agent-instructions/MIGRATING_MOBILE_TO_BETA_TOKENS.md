# Migrating a mobile component to the new tokens

This is the recipe for changing a component in the first set (the 13 components in the first batch of #5912) from the old tokens to the Tokens Studio export, which components read as `token.theme`. Each component has its own issue under [#5912](https://github.com/equinor/design-system/issues/5912) and its own PR. Typography ([#6020](https://github.com/equinor/design-system/pull/6020)) is the worked example. When this doc and the code on `main` disagree, the code is the reference, and this doc should be corrected.

The rules that apply to every mobile component, such as how the tokens work, text-box trim, density and the definition of done, are in [`BUILDING_EDS_MOBILE_COMPONENTS.md`](./BUILDING_EDS_MOBILE_COMPONENTS.md). This doc adds only what is specific to a migration.

A migration is not a redesign. Leave the props and the structure alone, apart from what the tokens force. List every change to a prop, or to a value a prop accepts, as breaking.

## Which components this covers

| Kind of component                                            | Examples                                                                    | What to use                                                                                                                                    |
| ------------------------------------------------------------ | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| The first set: the 13 components in the first batch of #5912 | Button, Input, Badge                                                        | This guide: change the component in place                                                                                                      |
| In the code but excluded from type-checking                  | Menu, Popover, Cell, Chip, Tabs, Select, Dialog                             | Rebuild it from the Figma design with `/new-component <Name> mobile`, as the build guide says. The old code is a reference for behaviour only. |
| Not built yet                                                | Banner, Toast, Combobox, Card, Avatar, Skeleton, Breadcrumbs, Toggle button | `/new-component <Name> mobile`                                                                                                                 |

## Before you start

- **Read the component's issue.** Its scope table lists where the component reads old tokens, and it links the Figma page.
- **Open the Figma page** and look at each state: default, pressed, disabled, and error where it applies, in light and dark. Mobile has no hover, so the pressed state uses the hover design.
- **Check what the component builds on.** Search builds on Button and Input, for example. If one of those has not moved yet, say in the PR which parts still read old tokens.
- **Run the app.** `pnpm dev:mobile` needs macOS and Xcode. `pnpm start:mobile` starts Metro only.

## The recipe

1. **Find every old reference.** Search the component's folder for `token.colors`, `token.spacing`, `token.typography`, and for raw numbers and hex values.
2. **Find the new token in Figma, for each state,** as the build guide describes under Tokens.
3. **Replace the reads.** Define styles with `EDSStyleSheet.create` at module level, resolve them with `useStyles`, and merge the caller's `style` last.
4. **Set text with `Typography`.** There are no `lineHeight` or `tracking` props.
5. **Remove the compensation for trimmed text.** Button's two negative-margin constants and TextArea's `ICON_BASELINE_OFFSET` and its 2px label gap are examples.
6. **Update the tests, the docs and the demo screen,** then run the checks and open the PR.

### What earlier migrations confirmed

These pairs were checked against Figma, Typography's in #6020 and Badge's in #5915. Each migration adds rows here once its own tokens are confirmed.

| Old                                                               | New                                                                                                                                                                |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `token.colors.text.neutral.strong` (default text colour)          | `token.theme.text.primary`                                                                                                                                         |
| `token.typography.ui.fontFamilySize[size]` (size and line height) | `token.theme.typography.label[size]`                                                                                                                               |
| `token.typography.header.fontFamilySize[size]`                    | `token.theme.typography.header[size]`                                                                                                                              |
| `weight="bolder"`                                                 | `weight="medium"`                                                                                                                                                  |
| `weight="lighter"`, `lineHeight`, `tracking`                      | Removed, because the new tokens have no equivalent                                                                                                                 |
| Badge: `token.colors.bg[tone].canvas` and `.fillMuted.default`    | `token.theme.background.nonInteractive[tone].muted`, `.default` or `.emphasis`, by variant and emphasis                                                            |
| Badge: `token.colors.border[tone].subtle` and `.medium`           | `token.theme.border.nonInteractive[tone].muted`, `.default` or `.emphasis`                                                                                         |
| Badge: `token.colors.text[tone].subtle`                           | `token.theme.text.onMuted[tone]`, `.onDefault[tone]` or `.onEmphasis[tone]`, the level that matches the fill, and `token.theme.icon` at the same level for an icon |
| Badge: `token.spacing.sizing.stroke.thin`                         | `token.geometry.border.borderWidth`. Design uses 1pt for every border, so the new tokens have no width (#5692)                                                     |
| Badge: `spacing.vertical.threeXs`                                 | `token.theme.spacing.fourXs` minus the border width. Figma draws the border inside, so it adds no height there                                                     |
| Badge: `sizing.icon.lg` (minimum width)                           | Removed, because Figma has no minimum width                                                                                                                        |

## What you will see while the migration is half done

- Text set through `Typography` follows all three densities and is smaller in `compact` than it used to be. The `lg` label is 14pt in `compact`, where it was 16pt.
- A component that is not migrated keeps its old paddings, heights and icon sizes. A migrated text can therefore look small inside an unmigrated box. This is expected, and it goes away as components move. Mention it in the PR when it affects what a reviewer sees.

## The PR

- The title follows [`AGENTS.md`](../../AGENTS.md) § Conventional Commits. A prop, or a value a prop accepts, that changes or goes makes it `feat!:`.
- Put the `BREAKING CHANGE:` paragraph **last** in the description, with nothing after it. Text that follows it becomes part of the changelog entry.
- Keep the description within the limit in [`PR_AND_ISSUE_WRITING.md`](./PR_AND_ISSUE_WRITING.md).

## Definition of done

Everything in the [definition of done](./BUILDING_EDS_MOBILE_COMPONENTS.md#definition-of-done) in the build guide, and:

- [ ] Props, sizes or prop values that change or go are listed in the last paragraph of the PR description, under `BREAKING CHANGE:`
