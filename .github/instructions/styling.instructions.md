---
applyTo: 'packages/eds-core-react/src/components/next/**/*.css'
---

# Styling Guidelines

> See [`AGENTS.md`](../../AGENTS.md) for the canonical conventions — vanilla CSS, one `.css` per component, `eds-`-prefixed root class with nesting, `data-*` attributes for variants, `@layer eds-components`, `--_` pseudo-private custom properties, `data-density` ancestor pattern, dynamic tokens, the modular type scale, and `@supports` progressive enhancement.

## Reminders

- Use `--eds-*` CSS custom properties from `@equinor/eds-tokens`; never hardcode colors or sizes
- Avoid inline `style={{}}` on production components (Story files may use it for layout demos)
- **Components inside `.eds-elements`**: the `eds-` root class stops the element defaults (never start it with `eds-typography-`, the prefix of the text style classes, which the defaults do not stop at), so style everything the component renders, including consumer content. A margin on the root, even `margin: 0`, replaces the flow space above it, so decide it per component. Never read `--_elements-*` or use `!important`. See [`BUILDING_EDS_2_COMPONENTS.md`](../../documentation/agent-instructions/BUILDING_EDS_2_COMPONENTS.md#components-inside-eds-elements)
