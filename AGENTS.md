# AGENTS.md — Equinor Design System

This is the **canonical conventions file** for AI coding agents working in this repository. Tool-specific configs (`.claude/CLAUDE.md`, `.github/copilot-instructions.md`, `.opencode/`) reference this file rather than duplicating its content.

## Overview

Equinor Design System (EDS) is a pnpm monorepo containing React component libraries and design tokens. **New components are developed in `/next`** (`packages/eds-core-react/src/components/next/`).

### Key Packages

- `@equinor/eds-core-react` — Main React component library
- `@equinor/eds-core-react/next` — Beta components for 3.0.0 (active development)
- `@equinor/eds-tokens` — Design tokens, CSS variables, and theming
- `@equinor/eds-icons` — Icon library
- `@equinor/eds-cli`: command-line lookup of the installed beta components and tokens, for agents in product teams' repositories (ADR-0030)

### Existing /next components

Before scaffolding a new component, check [`documentation/AI-COMPONENT-INDEX.md`](./documentation/AI-COMPONENT-INDEX.md) — a generated list of every `/next` component with its props and sub-components. It is regenerated on `pnpm run build` (or run `pnpm run generate:component-index` ad-hoc). Don't edit it by hand.

### Mobile component scope

Before scaffolding a new `eds-mobile-components` component, check [`documentation/MOBILE_COMPONENT_SCOPE.md`](./documentation/MOBILE_COMPONENT_SCOPE.md) — the maintained list of EDS web components mobile renames, replaces, or explicitly excludes, and why. The component you're about to build may already be decided against.

## Secrets & Credentials

Never read, search, copy, or print the contents of secret files. The rule applies to **every** harness (Claude Code, Copilot, OpenCode) regardless of whether the harness enforces it.

Treat these patterns as off-limits:

- `.env`, `.env.*` (real `.env` lives at `packages/eds-tokens-sync/bin/.env` — see `packages/eds-tokens-sync/CLAUDE.md`)
- `id_rsa*`, `id_ed25519*`, `id_ecdsa*`, `id_dsa*`, `*.pem`, `*.key`
- `credentials.json`, `secrets.json`
- `secrets/**`, `config/credentials.json`
- Shell history (`.zsh_history`, `.bash_history`, `~/.zsh_sessions/`) and VS Code's local history (`User/History/`), where tokens typed on the command line and copies of saved `.env` files end up

The hooks stop accidental reads of these files by name. They do not protect a secret once it has been typed into a command, saved by an editor or printed in a session transcript, and a broad search such as `grep -r` over a folder can still find it. Keep tokens off the command line: let the script read them from its env file.

If you need to verify a secret file's shape, report length + first/last few characters only — never the body. If a tool blocks access (e.g. Claude Code's `read_hook.js`), do not try to work around it; the block is the intended behaviour.

The secret-file hooks match on the text of a shell command, so a commit message or PR body that names one of these files can be blocked even though no file is read. Write the text to a temp file outside the repo with the harness's file-writing tool (a shell heredoc is blocked the same way), then pass it with `git commit -F <file>` or `gh pr create --body-file <file>`. The Copilot CLI hook also checks the content that the file-writing tool writes, so in Copilot this only works when the text does not mention any of the secret-file patterns above.

**Enforcement matrix:**

| Harness        | Enforcement                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------- |
| Claude Code    | Hard-enforced via `.claude/settings.json` `permissions.deny` + `.claude/hooks/read_hook.js` |
| Copilot CLI    | Hard-enforced via `.github/hooks/block-secrets.json` + `.github/hooks/block-secrets.js`     |
| Copilot in IDE | Agent-respected only — IDE Copilot does not run the CLI hook; follow this rule manually     |
| OpenCode       | Agent-respected only — `permission.bash` covers commands, not file reads                    |

## Code Formatting

When an agent edits a file, the result must end up formatted and lint-fixed, regardless of which harness made the edit. Otherwise the same change lands as a clean diff in one harness and a noisy one in another.

The expected behaviour after any edit to a `.ts`, `.tsx`, `.css`, or `.md` file:

- ESLint `--fix` runs on `.ts` / `.tsx`, which also applies Prettier through `eslint-plugin-prettier`
- Stylelint `--fix` runs on `.css` files inside `packages/eds-core-react/src/components/next/`
- Prettier `--write` runs on `.css` and `.md`, after Stylelint. Stylelint only fixes ordering and notation, not Prettier's whitespace, so CSS needs both. The two converge in one pass — verified — so the order is stable and neither undoes the other. Prettier reads `.prettierignore` itself, which is why `*.mdx` stays untouched.

`.md` and `.css` outside `components/next/` were unformatted for a long time because nothing ran Prettier on them: ESLint's Prettier integration only covers JS/TS, and the hooks only called Stylelint inside `components/next/`. **100 `.css`/`.md` files repo-wide are still Prettier-unclean** — run `pnpm run format:check` to see them. 25 of those are `apps/design-system-docs/versioned_docs/version-1.1.0/`, the frozen docs archive, which is deliberately left alone; the rest of that app is clean and gated in CI by `pnpm run format:check:docs`.

**Enforcement matrix:**

| Harness        | Enforcement                                                                                                       |
| -------------- | ----------------------------------------------------------------------------------------------------------------- |
| Claude Code    | `.claude/hooks/format_hook.js` runs eslint/stylelint --fix and prettier --write after every Edit/Write            |
| Copilot CLI    | `.github/hooks/format-on-edit.{json,js}` runs the same eslint/stylelint --fix + prettier --write as `postToolUse` |
| Copilot in IDE | `.vscode/settings.json` `editor.formatOnSave: true` (Prettier) — does NOT run eslint/stylelint auto-fix           |
| OpenCode       | No enforced hook — run `pnpm run lint <file>` manually after edits, or configure an equivalent post-hook          |

If you edit code in a harness without enforced auto-fix, run `pnpm run lint <file>` before considering the change done.

**Exception:** `packages/eds-mobile-components` and `apps/mobile-storybook` are excluded from root's ESLint config — root's `lint` command exits 0 on their files (with an easy-to-miss "File ignored" warning) without actually checking anything. Use the per-package commands below instead.

Do not set `prettier.prettierPath` in `.vscode/settings.json`. It is an explicit override for where the extension loads Prettier from; it was once set to an empty string, which is not a valid path. Prettier is a root devDependency, so the extension resolves the workspace copy on its own and stays on the same version as the hooks.

## Build/Lint/Test Commands

Package manager: `pnpm@11.27.0`

```bash
pnpm run build                    # Build all packages
pnpm run build:core-react         # Build eds-core-react only
pnpm run lint:all                 # Lint entire codebase, except packages/eds-mobile-components and apps/mobile-storybook (they ship their own eslint.config.js — see below)
pnpm run lint ./path/to/file.tsx  # Lint specific file

pnpm --filter @equinor/eds-mobile-components run lint  # Lint eds-mobile-components with its own config
pnpm --filter @equinor/mobile-storybook run lint       # Lint mobile-storybook with its own config

pnpm run test:core-react          # Run eds-core-react tests
pnpm run test:scripts             # Run the root scripts/ tests (node --test, no jest)
pnpm run test:watch:core-react    # Watch mode

# Run a single test file (from package directory)
cd packages/eds-core-react
pnpm test -- --testPathPattern="Icon"

pnpm run storybook                # Start Storybook
```

## Component File Structure (`/next`)

New components go in `packages/eds-core-react/src/components/next/`:

```
ComponentName/
  index.ts                # Named exports only
  ComponentName.tsx       # Main component with forwardRef
  ComponentName.types.ts  # TypeScript types with JSDoc
  componentname.css       # Vanilla CSS with design tokens
  ComponentName.figma.tsx # Figma Code Connect (when a Figma design exists)
  ComponentName.test.tsx  # Jest + Testing Library + jest-axe
  ComponentName.stories.tsx
  ComponentName.docs.md   # Hand-written docs; the page ComponentName.docs.mdx is generated from it
```

For the per-component patterns that don't fit in this overview — foundation `data-*` attribute values, the `data-color-appearance` smallest-element rule, `data-space-proportions` calculation, disabled-state tokens, `data-baseline` for exact height, common mistakes, advanced patterns, and the anti-patterns checklist — see [`documentation/agent-instructions/BUILDING_EDS_2_COMPONENTS.md`](./documentation/agent-instructions/BUILDING_EDS_2_COMPONENTS.md). Harness scaffolding commands (`/new-component` in Claude Code, the `new-component` prompt in Copilot, the `eds-component` sub-agent in OpenCode) all reference that file. They take a platform, `web` or `mobile`, and ask for it when it is missing. Mobile components follow [`documentation/agent-instructions/BUILDING_EDS_MOBILE_COMPONENTS.md`](./documentation/agent-instructions/BUILDING_EDS_MOBILE_COMPONENTS.md).

The Storybook docs page is generated from the types, the stories and `ComponentName.docs.md`, never written by hand. See [`documentation/agent-instructions/STORYBOOK_DOC_STYLE.md`](./documentation/agent-instructions/STORYBOOK_DOC_STYLE.md).

## Code Style

### Formatting (Prettier)

- 2 spaces, no semicolons, single quotes, trailing commas, LF line endings

### Imports

```typescript
// 1. React
import { forwardRef, useId } from 'react'
// 2. Types (use `import type`)
import type { ComponentProps } from './Component.types'
// 3. Styles last
import './component.css'
```

**No default exports** (except Storybook files). Always use named exports.

### TypeScript

```typescript
export type IconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl'

export type IconProps = {
  /** Icon data from @equinor/eds-icons */
  data: IconData
  /** Title for accessibility - makes icon semantic with role="img" */
  title?: string
  /** Explicit size override */
  size?: IconSize
} & Omit<SVGProps<SVGSVGElement>, 'color'>
```

### React Components

```typescript
export const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon(
  { data, title, color = 'currentColor', size, className, ...rest },
  ref,
) {
  const titleId = useId()

  if (!data) {
    console.error('Icon: data prop is required')
    return null
  }

  const classes = ['icon', className].filter(Boolean).join(' ')

  return (
    <svg ref={ref} className={classes} data-icon-size={size} {...rest}>
      {title && <title id={titleId}>{title}</title>}
      <path d={data.svgPathData} />
    </svg>
  )
})

Icon.displayName = 'Icon'
```

Set `Component.displayName` after every `forwardRef` definition so React DevTools and snapshot output show the component name (sub-components use dotted names, e.g. `Field.Label`).

Place helper functions and constants at module scope, not inside the component body — they should not be recreated on every render.

### CSS (Vanilla + Tokens + Nesting)

Vanilla CSS only — no CSS-in-JS (`styled-components`, `emotion`), no Tailwind utility classes. One `.css` file per component (single responsibility), with an `eds-`-prefixed root class. The root class also stops the element defaults of an `.eds-elements` wrapper at the component, so the component styles everything it renders, and a margin on its root, even `margin: 0`, replaces the flow space above it in that wrapper (see [`BUILDING_EDS_2_COMPONENTS.md` § Components inside `.eds-elements`](./documentation/agent-instructions/BUILDING_EDS_2_COMPONENTS.md#components-inside-eds-elements)). Internal elements use simple class names scoped by CSS nesting. Variants and state use data attributes.

For the underlying token system — colour categories, static vs dynamic tokens, typography — see the package-local instruction files (frontmatter `applyTo: '**'` for Copilot users who configure their instruction-file location to include this path; Claude / OpenCode users read these on demand):

- [`packages/eds-tokens/instructions/colors.md`](./packages/eds-tokens/instructions/colors.md) — colour system overview, with the 3.x token names
- [`packages/eds-tokens/instructions/colors-static.md`](./packages/eds-tokens/instructions/colors-static.md) — 3.x colour token names in CSS and TypeScript
- [`packages/eds-tokens/instructions/colors-dynamic.md`](./packages/eds-tokens/instructions/colors-dynamic.md) — deprecated: the 2.x `data-color-appearance` pattern, for `/next` components that have not moved to the 3.x names yet
- [`packages/eds-tokens/instructions/typography.md`](./packages/eds-tokens/instructions/typography.md) — typography tokens, modes, baseline trimming
- [`documentation/how-to/TOKEN_SYSTEM_GUIDE.md`](./documentation/how-to/TOKEN_SYSTEM_GUIDE.md) — end-to-end token lifecycle (Figma → JSON → CSS bundle)

```css
@layer eds-components {
  .eds-button {
    --_padding-inline: var(--eds-spacing-sm);
    --_icon-size: var(--eds-spacing-lg);

    padding-inline: var(--_padding-inline);
    border-radius: var(--eds-corner-radius-rounded);

    &[data-size='small'] {
      --_padding-inline: var(--eds-spacing-xs);
      --_icon-size: var(--eds-spacing-md);
    }
  }
}
```

#### Semantic tokens

Use the semantic tokens from the beta bundle (e.g. `--eds-spacing-sm`, `--eds-typography-label-md-font-size`, `--eds-background-interactive-accent-emphasis-default`) instead of hard-coded values. They follow the density and colour scheme set on an ancestor, so the component needs no per-density or per-scheme overrides. Never reference `--eds-primitives-*` or `--eds-density-*` in component CSS: they are internal and can change without notice (ADR-0028 point 7). Many `/next` components still read the legacy 2.x names while they migrate; see [Migrating /next components to the beta tokens](#migrating-next-components-to-the-beta-tokens).

#### Typography in component CSS

Set `font-family`, `font-size`, and `line-height` directly in the component CSS using the per-role semantic typography tokens — do **not** add `data-font-family` / `data-font-size` / `data-line-height` attributes to the component's own elements:

```css
.eds-button {
  font-family: var(--eds-font-family-ui);
  font-size: var(--eds-typography-label-md-font-size);
  font-weight: var(--eds-font-weight-medium);
  line-height: var(--eds-typography-label-md-line-height);
}
```

Token shape: `--eds-typography-{header,label,body}-{size}-{font-size,line-height}`, with one line height per size. Use `label` for single-line functional text (buttons, form labels, table cells), `body` for text that wraps and `header` for titles (ADR-0027). The family is `--eds-font-family-ui` or `--eds-font-family-header`, and the weight is `--eds-font-weight-{normal,medium,bold}`, never per size (ADR-0029). Text is not trimmed with `text-box` (ADR-0029).

The `data-font-*` runtime-switching pattern comes from the 2.x bundle and is deprecated. Unmigrated `/next` components still set it on their own elements; when you migrate one, remove the attributes and express the size and role as tokens in the component CSS. See [`packages/eds-tokens/instructions/typography.md`](./packages/eds-tokens/instructions/typography.md) for both paths.

#### Pseudo-private custom properties

Define component-scoped variables with a `--_` prefix at the component root. Use these variables for all properties. In variants and states, **override only the variable — never the property directly**. The pattern was introduced for typography inheritance (see `documentation/adr/0018-typography-approach-for-eds-2.md`) and is now applied broadly across components. Tones use it too: each component maps its tones to shared `--_` slot names in its own CSS (#5711).

```css
/* CORRECT */
.eds-button {
  --_color: var(--eds-text-on-emphasis-accent);
  --_bg-color: var(--eds-background-interactive-accent-emphasis-default);
  color: var(--_color);
  background-color: var(--_bg-color);
}
.eds-button[data-variant='ghost']:disabled {
  --_color: var(--eds-text-interactive-disabled); /* override the variable */
}

/* WRONG — never override the property directly */
.eds-button[data-variant='ghost']:disabled {
  color: var(--eds-text-interactive-disabled);
}
```

#### CSS layers

Wrap all component styles in `@layer eds-components { }`. Rules outside the layer (e.g. display overrides) must be placed after the layer block with a comment explaining why they are outside.

The full order is `@layer eds-tokens-legacy, eds-tokens, eds-elements, eds-components;`, declared in both `components/next/index.css` and the published `@equinor/eds-tokens` CSS bundle, which ships wrapped in `@layer eds-tokens` (ADR-0028 point 6). `eds-tokens-legacy` holds the 2.x token bundle for as long as `/next` still needs its names. Everything EDS therefore sits below unlayered consumer CSS, which is what makes an override a plain `:root { --eds-*: … }`.

#### Data attributes for variants and states

Use `data-*` attributes for all variants, sizes, and boolean states — not modifier classes. Write them together with the component class, since several components share names such as `data-tone` and `data-size`, and never reuse the name of a global attribute such as `data-color-scheme` or `data-density` (#5711).

```css
.eds-button[data-variant='primary'] {
}
.eds-button[data-tone='danger'] {
}
.eds-button[data-size='small'] {
}
.eds-button[data-icon-only] {
}
.eds-button[data-round] {
}
.eds-button[data-multiline] {
}
```

#### Density via ancestor attribute

Density is set with `data-density` on an ancestor element: `compact`, `comfortable` (the default) or `relaxed`. The token bundle switches the values of the semantic spacing and typography names per density, so component CSS that uses them writes nothing per density. See ADR-0027 for the spacing scale and `documentation/adr/0004-component-conventions-for-eds-2.md` for the ancestor pattern.

```html
<div data-density="compact">
  <!-- every component inside uses the compact spacing and type sizes -->
</div>
```

#### Progressive enhancement with `@supports`

Use `@supports` to layer in advanced CSS features. The base styles work everywhere; the `@supports` block adds what only supported browsers can handle:

```css
/* Base, all browsers: a fixed minimum height of three lines */
min-block-size: calc(var(--eds-typography-body-md-line-height) * 3);

/* Enhancement: grow with the content where supported */
@supports (field-sizing: content) {
  field-sizing: content;
}
```

CSS `@function` (Chrome/Edge 128+) is a future enhancement — define it and comment it in once Safari ships support.

### Testing

Jest + Testing Library. Organize tests by category with `describe` blocks:

```typescript
import { render, screen } from '@testing-library/react'
import { axe } from 'jest-axe'
import { Icon } from '.'

describe('Icon (next)', () => {
  describe('Rendering', () => {
    it('renders with data prop', () => {
      render(<Icon data={save} />)
      expect(screen.getByTestId('eds-icon')).toBeInTheDocument()
    })
  })

  describe('Accessibility', () => {
    it('is decorative (aria-hidden) when no title', () => {
      render(<Icon data={save} />)
      expect(screen.getByTestId('eds-icon')).toHaveAttribute('aria-hidden', 'true')
    })

    it('passes axe accessibility test', async () => {
      const { container } = render(<Icon data={save} title="Save" />)
      expect(await axe(container)).toHaveNoViolations()
    })
  })
})
```

Query priority: `getByRole` > `getByLabelText` > `getByText` > `getByTestId`

### Naming Conventions

- **Components/Types**: PascalCase (`Button`, `ButtonProps`)
- **Variables/Functions**: camelCase (`isDisabled`, `useToken`)
- **CSS classes**: `eds-` prefix on root class (`eds-button`, `eds-text-area`); simple nested names for internal elements (`.label-row`, `.icon`); variants via data attributes
- **Files**: Match export (`Icon.tsx`, `Icon.types.ts`, `icon.css`)

## Polymorphism (`asChild` + `Slot`)

In `/next`, components that need polymorphic rendering (e.g. Link, Button) use the `asChild` pattern. This lets consumers swap the underlying element for router links, custom components, etc. See `documentation/adr/0005-use-aschild-slot-for-polymorphism.md` for the rationale.

- **`Slot`** utility in `packages/eds-core-react/src/components/next/Slot/` merges parent props onto the child element
- Add `asChild?: boolean` to the component's props type
- When `asChild` is true, render `<Slot>` instead of the default element
- Extract shared props into a `sharedProps` object to avoid duplication
- See `Slot/README.md` for merge behavior details and usage examples

Components that should support `asChild`: **Link**, **Button**, and any component rendering an interactive element that consumers may want to swap.

## Figma-to-Code Workflow

When implementing a component from a Figma design:

1. **Start fresh** — implement only what the design specifies. Do not borrow props or patterns from similar components without verifying them in Figma.
2. **Use exact variable names from the design.** Never assume tokens based on semantics ("looks like accent blue → `--eds-color-accent-*`"). Verify the actual variable name.
3. **Never hardcode hex values** — always use `--eds-*` CSS variables from `@equinor/eds-tokens`.
4. **Check every state** — Default, Hover, Focus, Disabled, Error. Tokens often change between states (especially `data-color-appearance` on disabled icons).

### Sub-component convention

Figma layers prefixed with `⌘`, `.`, or `↳` represent nested sub-components. In React, model them as composable sub-components or map their props with Code Connect's `figma.nestedProps()`:

```tsx
figma.connect(Component, 'figma-url', {
  props: {
    disabled: figma.enum('State', { Disabled: true }),
    inner: figma.nestedProps('⌘ InnerComponent', {
      open: figma.enum('Open', { true: true }),
    }),
  },
  example: ({ disabled, inner }) => (
    <Component disabled={disabled} open={inner.open} />
  ),
})
```

### Anti-patterns

- Combining Figma design with patterns from similar existing components
- Adding props or features not in the design
- Importing from other components without explicit design requirement
- Ignoring `⌘` / `.` / `↳` prefixed layers

### Figma MCP workflow

When the Figma MCP server is available (Claude Code, OpenCode):

1. **Analyze structure**: `figma_get_design_context` with the Figma URL to understand the component layers.
2. **See the design**: `figma_get_screenshot` for visual reference.
3. **Extract tokens for EACH state**: `figma_get_variable_defs` for Default, Hover, Focus, Disabled, Error (and any other states visible in the design).

**Do not skip step 3 per state.** A single `figma_get_variable_defs` call on the default state will miss state-specific tokens (especially `data-color-appearance` on disabled icons).

#### MCP anti-patterns

- Calling `figma_get_design_context` alone without `figma_get_variable_defs` for each state
- Reusing tokens extracted for a different state
- Generating Code Connect from intuition instead of from the actual MCP response

In Claude Code, `.claude/rules/figma-component.md` loads this section automatically when editing `*.figma.tsx`.

## Accessibility

- WCAG 2.1 AA compliance required
- Decorative elements: `aria-hidden="true"`
- Semantic elements: `role="img"` with `aria-labelledby`
- Proper ARIA attributes (roles, labels, states) and keyboard support (Tab, Enter, Escape, Arrow keys where relevant)
- Manage focus correctly: trap focus in modals/dialogs, restore focus on close, use `:focus-visible` for keyboard-only outlines
- Test with `jest-axe` in every component

### Colour contrast

EDS measures a colour pair on two levels. The APCA targets are what EDS measures against and aims for: Lc 90 for body text (`text.primary`) and Lc 60 for secondary text and interactive elements, against `background.surface` ([colour introduction § Contrast](./apps/design-system-docs/docs/foundation/colour/intro.mdx#contrast), ADR-0016). WCAG 2.1 AA is the minimum every pair must meet: 4.5:1 for text, and 3:1 for large text and for non-text content such as icons. When you report on a pair, give both the Lc and the ratio, in both colour schemes and every state (`default`, `hover`, `pressed`).

Check each token on the background it is made for, as [the colour usage page § Foreground pairing](./apps/design-system-docs/docs/foundation/colour/usage.mdx#foreground-pairing) documents:

- `text.on-<level>.<tone>` and `icon.on-<level>.<tone>` go on the fill of the same level and tone. `text.on-emphasis.danger` is checked on `background.interactive.danger.emphasis.default`, `.hover` and `.pressed`, and on `background.non-interactive.danger.emphasis`, not on the surface. A toned foreground with no fill behind it, as in the secondary and ghost buttons, takes `text.on-default.<tone>` or `icon.on-default.<tone>` on `background.canvas` or `background.surface`, and is measured against both.
- `text.primary`, `.secondary` and `.tertiary`, and the icon equivalents, are measured against `background.surface`, the reference backdrop for the targets. They are used on `background.canvas` too, but EDS does not measure them against it.
- `text.inverted` and `icon.inverted` go on `background.inverted`. The link tokens, `text.interactive.link.*` and `icon.interactive.link.*`, are measured against `background.surface` in every state.
- The selected fills have no foreground of their own. `text.primary` and `icon.primary` on them have to be checked per state before use, because on `accent` the hover and pressed states fall below the APCA target, the WCAG minimum or both, depending on the scheme. The accessibility page records this as the second documented exception, and [the usage page § Selected backgrounds](./apps/design-system-docs/docs/foundation/colour/usage.mdx#selected-backgrounds) gives the values for every state.

Three more rules from the docs decide what to flag:

- `text.tertiary` and `icon.tertiary` fall below the minimum in light. They are only for places where WCAG 2.1 does not require contrast, such as disabled controls ([accessibility page § Colour](./apps/design-system-docs/docs/foundation/accessibility.md#colour)). Flag tertiary on body text or any other text people need to read, and leave it alone on a disabled control.
- WCAG 1.4.11 asks for 3:1 only on what identifies a control or its state. `background.interactive.neutral.muted.default` resolves to the same colour as `background.canvas` in both schemes, because it is the resting state of a ghost control, which its label identifies. Do not flag that fill, and do not propose swapping `muted` for `emphasis` to raise its contrast.
- The border of a text field, `border.interactive.neutral.muted.*` and `border.interactive.danger.muted.*` in the error state, stays below 3:1 at rest and on hover, against the field's fill (`background.input`, or `background.non-interactive.danger.muted` in the error state) and against the background around it. It is not what identifies the field: the label or description above it does, or the icon inside Search, Select and Autocomplete, and in the error state an error icon inside the field marks the error ([accessibility page § Colour](./apps/design-system-docs/docs/foundation/accessibility.md#colour), #5825). A placeholder does not replace a label, because it disappears when people type. Do not flag the border, and do not propose `emphasis` for it. Flag a field without a label, description or icon. Such a field should never occur, because nothing then shows that it is a field.

`pnpm --filter @equinor/eds-tokens run check:contrast` measures every documented pair on the generated 3.x tokens and prints the hex values, the ratio and the Lc. It fails when a pair is below the WCAG minimum and only reports pairs below their APCA target (ADR-0016 § Confirmation 5). It also measures the categorical data visualisation colours as Chip, Badge and diagram objects use them (#5883, #5884): text on steps 1 and 2, where one of `text.primary` and `text.inverted` has to reach 4.5:1 on both steps, and step 4 at 3:1 against the canvas and the surface. It reports the chart goals from [the data visualisation page § Contrast](./apps/design-system-docs/docs/foundation/colour/data-visualisation.mdx#contrast) without failing.

For running an accessibility audit on a deployed page or Storybook story, see [`documentation/agent-instructions/ACCESSIBILITY_AUDIT.md`](./documentation/agent-instructions/ACCESSIBILITY_AUDIT.md) — checklist, output format, and severity rubric. Harness entry points (`/accessibility-audit` in Claude Code, the `accessibility-audit` prompt in Copilot, the `accessibility-audit` agent in OpenCode) all reference that doc.

## Component Documentation

Component docs live in `apps/design-system-docs/docs/components/{category}/{component}.md`. For writing or reviewing them — tone of voice, formatting (British English, no em-dashes, admonitions), section order, output template, Storybook iframes workflow, sidebar registration, verification checklist — see [`documentation/agent-instructions/COMPONENT_DOC_STYLE.md`](./documentation/agent-instructions/COMPONENT_DOC_STYLE.md). Harness entry points (`/create-component-doc` in Claude Code, the `structure_components_prompt` / `verify_components_prompt` in Copilot, the `component-doc` agent in OpenCode) all reference that doc.

## Tokens Studio Pipeline

EDS is adopting the Tokens Studio platform as the source for a new token pipeline, replacing the legacy Figma-REST sync over time. For platform concepts (organizations, projects, branches, releases), `studio` CLI setup and commands, the `.studio.json` configuration model, the safety rubric for CLI commands, and how to verify against live sources instead of answering from memory, see [`documentation/agent-instructions/TOKENS_STUDIO.md`](./documentation/agent-instructions/TOKENS_STUDIO.md). Harness entry points (`/tokens-studio` in Claude Code, the `tokens-studio` prompt in Copilot, the `tokens-studio` agent in OpenCode) all reference that doc. The legacy pipeline remains documented in [`documentation/how-to/TOKEN_SYSTEM_GUIDE.md`](./documentation/how-to/TOKEN_SYSTEM_GUIDE.md).

## Migrating /next components to the beta tokens

Every `/next` component moves from the legacy 2.x tokens to the redefined tokens from Tokens Studio, on colour, spacing and typography in one pass (#5119). Button and Chip are migrated. For the lookup in the beta bundle, the legacy-to-beta mapping per domain, the tone slots, the local data attribute renames, what to do when a token is missing, and how to verify, see [`documentation/agent-instructions/MIGRATING_TO_BETA_TOKENS.md`](./documentation/agent-instructions/MIGRATING_TO_BETA_TOKENS.md). Harness entry points (`/token-migration` in Claude Code, the `token-migration` prompt in Copilot, the `token-migration` agent in OpenCode) all reference that doc.

## Dependabot Duty

The weekly Dependabot rotation covers three things: the open Dependabot PRs, the Dependabot alerts on the Security tab that did not get a PR (usually transitive dependencies fixed via `overrides` in `pnpm-workspace.yaml`), and the code scanning alerts CodeQL raises against our own source. For the triage steps, the duplicate-PR pattern, the decision table for majors, the override recipe, the code scanning dismissal reasons, the report format, and the boundaries (report first, never approve/merge/close/dismiss without a go-ahead), see [`documentation/agent-instructions/DEPENDABOT_DUTY.md`](./documentation/agent-instructions/DEPENDABOT_DUTY.md). Harness entry points (`/dependabot-duty` in Claude Code, the `dependabot-duty` prompt in Copilot, the `dependabot-duty` agent in OpenCode) all reference that doc. The short human runbook is [`documentation/how-to/DEPENDABOT_GUIDE.md`](./documentation/how-to/DEPENDABOT_GUIDE.md).

## Conventional Commits

```
type: description
```

**Types**: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`

**Breaking**: `feat!: remove deprecated prop`

**Scope is optional and usually omitted in this repo.** Most monorepos using release-please _do_ use scopes — this repo is a deliberate exception because of the `exclude-paths` configuration in `release-please-config.json`. Storybook, test and other non-publishable directories are excluded from triggering releases based on file path (directories only — single-file entries never match, so package-root files like `README.md` or `tsconfig.json` always count; keep edits to them in `chore`/`build`/`docs` commits). Adding a package scope to a visible type (`feat`, `fix`) bypasses that exclusion and forces a bump regardless of which files changed. Hidden types (`chore`, `build`, `ci`, `docs`, `test`) don't trigger releases either way, so a scope on those is harmless. Default to no scope unless one of the exceptions below applies.

**When to add a scope:**

- The commit touches a single package and the file paths don't make that obvious from the diff (rare — usually the path makes it clear).
- It's an infrastructure scope (`config`, `github`, `build`, `deps`, `docs`, `devcontainer`) for changes that don't belong to any package.

**Available scopes (when needed):**

- Packages: `eds-cli`, `eds-core-react`, `eds-data-grid-react`, `eds-icons`, `eds-lab-react`, `eds-tailwind`, `eds-tokens`, `eds-tokens-build`, `eds-tokens-sync`, `eds-utils`, `design-system-docs`, `eds-color-palette-generator`, `eds-demo`, `figma-broker`
- Infrastructure: `config`, `github`, `build`, `deps`, `docs`, `devcontainer`

For non-publishable changes (config, Storybook, tests, README, docs), use hidden types: `chore`, `build`, `ci`, `docs`, or `test`.

**PR titles** must also follow the conventional commits format — they appear in changelogs and merge history.

A PR title or a `BREAKING CHANGE:` paragraph must not contain an opening tag-like `<Word`, such as `<TextInput>` or `Array<string>`, even inside backticks. Release Please's parser reads it as an unclosed HTML tag, merges the sections of different packages in the release pull request, and no release is created for the affected package. Reword the text instead. See § Breaking Changes in `documentation/how-to/CONVENTIONAL_COMMITS.md`.

See `documentation/how-to/CONVENTIONAL_COMMITS.md` for full guidelines.

## PR and Issue Descriptions

PR descriptions have a limit of 300 words and issues a limit of 400 words. For what counts towards the limit, the rules for each, the writing restrictions, examples and the checklist before posting, see [`documentation/agent-instructions/PR_AND_ISSUE_WRITING.md`](./documentation/agent-instructions/PR_AND_ISSUE_WRITING.md). Harness entry points (the `write-pr-description` and `write-issue` skills in Claude Code, the matching prompts in Copilot and the matching agents in OpenCode) all reference that doc.

## PR Reviews and the Project Board

The board moves a PR to "Needs revision" on a **Request changes** review and to "Approved" on an **Approve** review. A plain comment or a **Comment** review does not move it. These rules are for agents running under the user's `gh` login. The `@claude` action cannot create a pending review, so it keeps posting its review as a comment.

| Finding                                                                                        | Recommend                          |
| ---------------------------------------------------------------------------------------------- | ---------------------------------- |
| Blocking (bug, accessibility violation, wrong API, breaking change without `!`, leaked secret) | Request changes                    |
| Should fix, Suggestion, or a question that needs an answer first, with nothing Blocking        | Comment                            |
| Only nits, each prefixed `nit:`                                                                | Approve, with the nits as comments |

- Put the review in as a **pending review** with inline comments, and recommend a type. The user's request for a review covers creating it, so do not ask again before posting it. Submit it only when the user asks you to and names the type, Comment or Request changes. Otherwise the reviewer reads and edits it on GitHub and submits it with the type they choose. Never approve, except a Dependabot PR after an explicit go-ahead ([`DEPENDABOT_DUTY.md`](./documentation/agent-instructions/DEPENDABOT_DUTY.md)). The steps and the severity levels are in [`PR_REVIEWS.md`](./documentation/agent-instructions/PR_REVIEWS.md).
- The overall comment does not survive submitting on GitHub, because the "Finish your review" box opens empty. Give the summary in your reply for the reviewer to paste there, and keep the findings in the inline comments. If you submit the review, pass the summary as its body.
- Nits are optional and do not send the PR back. Reviews post under the user's account.
- An open Request changes outranks an approval: the PR keeps the `awaiting author` label, belongs in Needs revision, and cannot merge until the Request changes is dismissed or the same reviewer approves. The board moves the card to Approved on any approval, so the reviewer who approved moves it back to Needs revision by hand. This is the reviewer's move, not the author's agent's, so it is not in the table below.
- Nobody is requested as a reviewer automatically. When the user says they are reviewing a PR, add them as its reviewer (`gh pr edit <number> --add-reviewer <login>`, with their login from `gh api user --jq .login`). The reviewer list on the board then shows who has claimed the PR. The same command re-requests a reviewer who has already reviewed.
- A workflow (`.github/workflows/pr-review-signals.yml`) assigns the author when a PR is opened, adds an `awaiting author` label when someone other than the author leaves a Comment or Request changes review, and removes it when new commits are pushed, the author re-requests review or a reviewer approves and no Request changes is still open. It skips bot and fork PRs. A reply in a review thread counts as a Comment review and a merge of `main` counts as a push, so fix the label by hand when it is wrong.

The board does not give a new PR a status, move it between draft and ready, or move it back after feedback, so the author's agent does:

| When                                                                                              | Move the card to              |
| ------------------------------------------------------------------------------------------------- | ----------------------------- |
| A PR is opened as a draft, or converted back to a draft                                           | **In Progress**               |
| A PR is opened as ready, a draft is marked ready, or review is re-requested after Request changes | **Review**                    |
| A push to an approved PR (while `main` dismisses stale approvals, even a nit fix)                 | **Review**, and re-request it |
| A push of fixes for a Request changes review (`reviewDecision` is `CHANGES_REQUESTED`)            | **Review**, and re-request it |

- Change the draft state with `gh pr ready` or `gh pr ready --undo` and move the card in the same step. A click on github.com leaves the card where it was. Name the move when you ask to open the PR, because the user's request for the action covers it.
- The board is project 1076. Get the Status option IDs with `gh project field-list 1076 --owner equinor --format json` and set the status with `gh project item-edit`. A new PR's card appears a few seconds after it opens, so tell the user if it has not appeared after a minute. Set the status, read it back, and set it again if it shows something else.
- This needs the `project` scope on the user's `gh` login (`gh auth refresh -s project`). If `gh project` fails for lack of it, ask the user to run that.
- A PR opened without an agent has no status. If its author opened it on github.com, they set the status themselves: **In Progress** for a draft, **Review** when it is ready. If it comes from someone outside the core team, whoever picks it up adds themselves as its reviewer and moves it to **Review**. Bot PRs (Dependabot, release) stay in No Status and follow their own routines.

## Git Workflow

⚠️ **CRITICAL: Always ask the user for permission before:**

- Creating commits
- Pushing to remote
- Creating branches
- Creating or editing PRs or issues with `gh`

The `gh` edits that § PR Reviews and the Project Board names (a pending review, submitting it when the user asks, claiming a PR as its reviewer, the draft state and the card) are covered by the user's request for them.

**Never assume these actions are okay.** Even for small changes, always confirm with the user first. Example: "Ready to commit. Should I proceed?"

NEVER attribute AI, or add to the commit message "Co-authored by Claude" or similar.

## Architecture Decision Records (ADRs)

Non-obvious patterns in the `/next` components are documented in `documentation/adr/`. Read the relevant ADR before changing or extending these patterns:

- `0002-use-vanilla-css-with-design-tokens-for-eds-2.md` — why vanilla CSS over CSS-in-JS
- `0004-component-conventions-for-eds-2.md` — data attributes vs props, color scheme, density
- `0005-use-aschild-slot-for-polymorphism.md` — `asChild` + `Slot` for polymorphic components
- `0017-spacing-approach-for-eds-2.md` — spacing tokens, density modes, 4px baseline
- `0027-token-variable-architecture-typography-roles.md`: the redefined token structure, the `header`, `label` and `body` roles, the spacing scale
- `0028-token-code-output-architecture-typography-roles.md`: token output, the `@layer eds-tokens` wrap, the publish boundary that keeps primitives and density names out of component CSS
- `0029-typography-approach-for-eds-2-web.md` — typography roles and weights on the web, `<strong>` and `<b>` resolve to bold, no `text-box` trim

Those are the ones that come up most while building `/next` components. For the full set, see [`documentation/adr/README.md`](./documentation/adr/README.md), a generated index of every ADR with its scope, status and date. It is regenerated on `pnpm run build` (or run `pnpm run generate:adr-index` ad-hoc), and it fails on duplicate ADR numbers, so take the next free number when adding one. Don't edit the index by hand.

## Tool-Specific Configurations

This file is the canonical source. Tool-specific configs add only what's unique to that tool:

| File                              | Purpose                                                                                    |
| --------------------------------- | ------------------------------------------------------------------------------------------ |
| `.claude/CLAUDE.md`               | Claude Code: hooks, slash commands, skills, settings                                       |
| `.claude/commands/*.md`           | Claude Code: slash-command entry points                                                    |
| `.claude/settings.json`           | Claude Code: `permissions.deny` for secrets + hook wiring                                  |
| `.claude/rules/*.md`              | Claude Code: path-scoped rules (`/next`, `*.figma.tsx`, colour contrast)                   |
| `.claude/skills/*/SKILL.md`       | Claude Code: skills, applied automatically when their task comes up                        |
| `.github/copilot-instructions.md` | GitHub Copilot: hub for path-scoped `applyTo` instructions                                 |
| `.github/instructions/*.md`       | GitHub Copilot: file-pattern specific rules                                                |
| `.github/prompts/**/*.prompt.md`  | GitHub Copilot: prompt entry points                                                        |
| `.github/hooks/block-secrets.*`   | Copilot CLI: `preToolUse` hook blocking secret-file access                                 |
| `.github/hooks/format-on-edit.*`  | Copilot CLI: `postToolUse` hook running eslint/stylelint --fix + prettier --write on edits |
| `.opencode/agent/*.md`            | OpenCode: agent definitions                                                                |
| `.github/workflows/claude.yml`    | `@claude` GitHub Action: system prompt points here                                         |

Directory-scoped conventions live next to the code they describe and take precedence there:

| File                                | Scope                                                                                             |
| ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| `apps/design-system-docs/AGENTS.md` | Docs site: global CSS architecture, token bundles, typography scale, version scoping, StoryCanvas |
| `apps/design-system-docs/CLAUDE.md` | Claude Code pointer to the above                                                                  |

When adding new conventions, update **this file** and let the tool-specific files reference it.

To verify the harness configs haven't drifted, run the cross-harness audit: [`documentation/agent-instructions/HARNESS_AUDIT.md`](./documentation/agent-instructions/HARNESS_AUDIT.md) is the canonical read-only playbook. Harness entry points: `/audit-harnesses` in Claude Code, the `audit-harnesses` prompt in Copilot, the `audit-harnesses` agent in OpenCode.
