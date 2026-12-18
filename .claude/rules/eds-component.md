---
paths:
  - 'packages/eds-core-react/src/components/next/**/*.tsx'
  - 'packages/eds-core-react/src/components/next/**/*.ts'
  - 'packages/eds-core-react/src/components/next/**/*.css'
---

# `/next` Component Guidelines (path-scoped delta)

> The full component conventions live in [`AGENTS.md`](../../AGENTS.md): file structure, `forwardRef` pattern, named exports, JSDoc'd types, `eds-`-prefixed CSS with `@layer eds-components`, `--_` pseudo-private vars, `data-*` for variants, density via ancestor, testing with Jest + Testing Library + jest-axe.

This file is intentionally short. It only highlights what's easy to forget when working in `/next`:

- **Check [`documentation/AI-COMPONENT-INDEX.md`](../../documentation/AI-COMPONENT-INDEX.md) before creating a component** — a generated, CI-verified list of every `/next` component with props and sub-components; it may already exist
- **No default exports** (except `.stories.tsx`)
- **WCAG 2.1 AA** is non-negotiable — `jest-axe` test in every component
- **Use `--eds-*` design tokens** — never hardcode hex values
- **Variants and states via `data-*` attributes**, not modifier classes
- **Flat inner class names** — one `eds-`-prefixed root class; inner elements use simple flat names (`.label`, `.icon-wrapper`) scoped by CSS nesting. No BEM `__` element or `--` modifier syntax.
- **Components inside `.eds-elements`**: the `eds-` root class stops the element defaults (never start it with `eds-typography-`, the prefix of the text style classes, which the defaults do not stop at), so style everything the component renders, including consumer content. A margin on the root, even `margin: 0`, replaces the flow space above it, so decide it per component. Never read `--_elements-*` or use `!important`. See [`BUILDING_EDS_2_COMPONENTS.md`](../../documentation/agent-instructions/BUILDING_EDS_2_COMPONENTS.md#components-inside-eds-elements)
- **Test queries**: `getByRole` > `getByLabelText` > `getByText` > `getByTestId`
