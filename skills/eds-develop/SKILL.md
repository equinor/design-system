---
name: eds-develop
description: Builds and changes product UI with the Equinor Design System (EDS) in projects that use the EDS beta (@equinor/eds-core-react 3.0.0-beta.8 or later). Picks the right EDS component, looks up its props and the design tokens in the version the project has installed, and follows the EDS rules for styling and accessibility. Use when writing or reviewing UI code that uses the EDS beta packages, when a project uses EDS components such as Button, TextField, Dialog or Table, or when the user asks for an Equinor-styled page, form or component.
license: MIT
compatibility: For projects that use @equinor/eds-core-react 3.0.0-beta.8 or later. Uses @equinor/eds-cli 0.1.0 or later when it is installed, and reads the installed package files when it is not.
---

# Building product UI with EDS

Look up every component, prop and token in the packages the project has installed. Do not write EDS code from memory: most of what you know describes the older EDS components, and the props and token names have changed.

Always run the CLI as `npx --no-install eds`. Without `--no-install`, `npx` can download an unrelated package called `eds` from npm.

## 1. Check the setup

Run:

```sh
npx --no-install eds --version
```

| Result                                                                          | What to do                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Three lines with versions, `@equinor/eds-core-react` at `3.0.0-beta.8` or later | Use the CLI for every lookup below.                                                                                                                                                                                        |
| `@equinor/eds-core-react is not installed`                                      | In a monorepo, run the commands from the app that uses EDS, or add `--cwd <folder>`. Otherwise the project has no EDS yet: follow [references/setup.md](references/setup.md), and ask the user before installing anything. |
| `@equinor/eds-core-react` at an earlier `3.0.0-beta`                            | The text styles in step 4 need `3.0.0-beta.8` or later. Ask the user before upgrading both `@equinor/eds-core-react@beta` and `@equinor/eds-tokens@beta`.                                                                  |
| `@equinor/eds-core-react` below `3.0.0`                                         | The project uses the Latest version of EDS. This skill covers the Beta: follow the Latest docs at https://eds.equinor.com/docs/components/, and do not upgrade unless the user asks.                                       |
| The command is not found, or you cannot run commands                            | Follow **Without the CLI** at the end of this file.                                                                                                                                                                        |

If the CSS imports or fonts are missing, see [references/setup.md](references/setup.md).

## 2. Choose the components

EDS has two sets of components in `@equinor/eds-core-react`:

- **Beta**, imported from `@equinor/eds-core-react/next` during the beta. Use a Beta component wherever one exists, with the import line `eds show` prints.
- **Latest**, imported from `@equinor/eds-core-react`. Use a Latest component only when Beta has no component for the job. Never use the Latest one when a Beta one exists.

If the project so far uses only Latest components, ask the user before adding Beta components. The team decides when to adopt them.

`npx --no-install eds list` shows every Beta component. `npx --no-install eds search <words>` finds components by name, description or props, and can return near matches with other names, so a component is only in Beta if its own name is in the results. Table, Tabs, TopBar, SideBar, Card, Snackbar, Pagination and DatePicker are examples that exist only in Latest today. Neither `eds show` nor `components.json` covers Latest components. Look one up in its type definitions, which are installed with the package: list `node_modules/@equinor/eds-core-react/dist/types/components/` to find its folder (some names differ, such as `Datepicker` and `Textarea`), and read the props files there, which include descriptions and defaults. Import it from `@equinor/eds-core-react`. The Latest docs at https://eds.equinor.com/docs/components/ explain when to use it.

## 3. Look up each component before you use it

Start with the props of all the Beta components you need, in one call, then look up each one in full when you use it:

```sh
npx --no-install eds show Button TextField Dialog --section props
npx --no-install eds show TextField
```

The full entry has the import line, the props with their types and defaults, sub-components, examples, and guidance on usage and accessibility. `--section <name>` prints one part: `props`, `examples`, `features`, `usage`, `accessibility`, `related` or `links`.

- Use only the props `eds show` lists, with the values it lists.
- Beta and Latest components share names but not props. Latest `Button` takes `variant="contained"`, Beta `Button` takes `variant="primary"`. Check every prop against `eds show`, even when it looks familiar.
- Follow the examples for composition, such as how a field gets its label.
- If a component lacks something you need, run `npx --no-install eds show <Component> --section related` before writing your own solution. For example, Checkbox, Radio and Switch have no helper text or error message of their own: wrap them in `Field`, which has `Field.HelperMessage`, and `position` for toggles.
- **Form errors:** fields show the error state only when you set `invalid`, with the message in `helperMessage`. Read the example with the error state (`npx --no-install eds show <Component> --section examples`) for how to validate the form.
- **Icons** come from `@equinor/eds-icons`: `import { info_circle } from '@equinor/eds-icons'`, used as `<Icon data={info_circle} />`. Find the names in the icon preview at https://storybook.eds.equinor.com/?path=/docs/icons-preview--docs, where spaces in a name become underscores. If the project's `package.json` doesn't list `@equinor/eds-icons`, add it. It is already installed as part of `@equinor/eds-core-react`, but the app needs it listed to import icons. Mention it in the handover.

## 4. Style with design tokens

Add to the project's existing pages and structure, and don't remove or replace existing content without asking.

Style through the component props first. Write your own CSS only for layout and for parts of the page that are not EDS components, and use EDS tokens in it:

- **Find tokens with the CLI.** `npx --no-install eds tokens <words>` lists the semantic tokens whose names contain every word, for example `eds tokens spacing` or `eds tokens text secondary`. Use only names it lists. `--all` also shows internal tokens; never use those, and never use primitive or palette names.
- **Colour:** read `node_modules/@equinor/eds-tokens/instructions/colors.md`, which comes with the installed tokens. It explains how a token name is built, how to choose one, and which text and icon colours go on which background.
- **Spacing:** in your own CSS, use the step for how related two things are, from the table below. Pick the nearest step instead of a literal `px`, and let the parent set the `gap` instead of putting `margin` on a component. Use logical properties, such as `padding-block`, `padding-inline` and `gap`.
- **No hard-coded values.** No hex, `rgb()` or named colours, and no fixed sizes where a spacing, corner radius or typography token exists.
- **Borders:** static borders, such as around a panel, use `--eds-border-non-interactive-*`. `--eds-border-interactive-*` is for controls.
- **Text:** wrap the page's content in an element with the class `eds-elements`, and write plain `h1` to `h6`, `p` and lists. They get the EDS text styles and the spacing between them. For other text, or a heading that should look bigger or smaller than its level, add a text style class: `eds-typography-{header,label,body,mono}-{step}`, with `-medium` or `-bold` for label, body and mono, such as `eds-typography-body-xl` or `eds-typography-label-md-bold`. Use `label` for short UI text, `body` for text that wraps and `header` for titles. Don't write your own font CSS.
- **Colour scheme and density** are set once on a parent element, usually `<html>`: `data-color-scheme="light"` or `"dark"`, and `data-density="compact"`, `"comfortable"` or `"relaxed"`. Tokens switch value under them. Always set `data-color-scheme`, also for light: without it, components that still use the older tokens follow the operating system's dark mode while the rest of the page stays light. Density is comfortable when `data-density` is not set. Never write CSS per colour scheme or density, and do not use `light-dark()`.
- **Do not restyle the inside of EDS components** by targeting their class names. If a prop cannot do what is needed, tell the user.
- **Overrides:** EDS CSS sits in cascade layers, so ordinary CSS outside a layer takes precedence without `!important`.

| You are spacing                               | Token                         |
| --------------------------------------------- | ----------------------------- |
| an icon from its label                        | `--eds-spacing-xs`            |
| one field from the next                       | `--eds-spacing-sm`            |
| one fieldset from the next                    | `--eds-spacing-lg`            |
| a panel or card's interior                    | `--eds-spacing-md`            |
| a panel or card's children from each other    | `--eds-spacing-sm`            |
| one section of a card or dialog from the next | `--eds-spacing-xl`            |
| one section of a page from the next           | `--eds-spacing-7xl`           |
| a page gutter                                 | `--eds-spacing-2xl` or `-3xl` |
| one major region of a page from another       | `--eds-spacing-5xl`           |

The values follow the [EDS spacing docs](https://eds.equinor.com/docs/Next/foundation/design-tokens/spacing-usage).

## 5. Accessibility

- Read `npx --no-install eds show <Component> --section accessibility` for each component you use, and follow it.
- Give every form field a visible label, and every icon-only button an `aria-label`.
- Keep the focus outlines EDS components draw.

## Before you finish

Copy this checklist and tick it off:

```
- [ ] Ran `eds --version`, or used the fallback without the CLI
- [ ] Looked up every Beta component with `eds show`, and used only the props it lists
- [ ] Imported Beta components with the import line `eds show` prints, and used Latest only where Beta has none
- [ ] Confirmed every `--eds-*` name with `eds tokens`, with no internal or primitive names
- [ ] No hard-coded colours, spacing or font sizes
- [ ] The project's type check passes
```

Then tell the user which components you used, which of them are Latest because Beta has none, and anything you could not do with EDS.

## Without the CLI

When `eds` is not installed or you cannot run commands, read the same data from the installed packages:

- **Components:** `node_modules/@equinor/eds-core-react/build/agent/components.json`. It is large, so search it for `"name": "Button"` rather than reading all of it. Each entry has `name`, `importLine`, `props` (with `name`, `type`, `default` and `description`), `examples` and `guidance`. A component that is not in the file is not in Beta.
- **Tokens:** `node_modules/@equinor/eds-tokens/src/tokens/css/variables.css`. Use only names that start with `--eds-background-`, `--eds-text-`, `--eds-border-`, `--eds-icon-`, `--eds-spacing-`, `--eds-corner-radius-`, `--eds-typography-`, `--eds-font-family-`, `--eds-font-weight-`, `--eds-elevation-`, `--eds-overlay-` or `--eds-data-visualization-`. The file also holds internal names that are not for use.

Suggest that the user installs the CLI, which gives shorter answers: `npm install --save-dev @equinor/eds-cli`.
