---
applyTo: '**'
---

# Duration tokens

The duration tokens set how long a transition takes. They ship in the beta bundle, `@equinor/eds-tokens/next/css/variables.css`, and in the six TypeScript files `@equinor/eds-tokens/next/ts/{light,dark}-{comfortable,compact,relaxed}`.

| CSS name                | TypeScript path         | Value | Use                                                                                 |
| ----------------------- | ----------------------- | ----- | ----------------------------------------------------------------------------------- |
| `--eds-duration-short`  | `theme.duration.short`  | 150ms | State changes on controls, such as colour on hover and focus                        |
| `--eds-duration-medium` | `theme.duration.medium` | 200ms | Components that expand, collapse or turn an indicator, such as Accordion and Select |

The tokens have no mode. The value is the same in every colour scheme and density, so no `data-color-scheme` or `data-density` attribute changes it, and none is needed.

## CSS

Set the token on a pseudo-private `--_transition-duration` slot at the component root, and use the slot in `transition`. A state or variant that needs the other step overrides only the slot, never the `transition` property, as [AGENTS.md § Pseudo-private custom properties](https://github.com/equinor/design-system/blob/main/AGENTS.md#pseudo-private-custom-properties) describes. Under `prefers-reduced-motion: reduce`, set the slot to `0s`, so people who have asked their operating system to reduce motion get the new state at once.

```css
.toggle {
  --_bg-color: var(--eds-background-interactive-neutral-muted-default);
  --_transition-duration: var(--eds-duration-short);

  background-color: var(--_bg-color);
  transition: background-color var(--_transition-duration) ease-in-out;

  &:hover {
    --_bg-color: var(--eds-background-interactive-neutral-muted-hover);
  }
}

@media (prefers-reduced-motion: reduce) {
  .toggle {
    --_transition-duration: 0s;
  }
}
```

Use `--eds-duration-short` when a control changes colour, border or shadow between states, and `--eds-duration-medium` when a component expands, collapses or turns an indicator such as a chevron.

## TypeScript

In TypeScript a duration is a number of milliseconds: `theme.duration.short` is `150` where the CSS value is `150ms`. All six files hold the same values, so use the file you already import for the colour scheme and density.

```typescript
import { Animated } from 'react-native'
import { theme } from '@equinor/eds-tokens/next/ts/light-comfortable'

Animated.timing(value, {
  toValue: 1,
  duration: theme.duration.short, // 150
  useNativeDriver: false,
}).start()
```

## What to avoid

- **Hard-coded values.** Do not write `150ms` or `200ms` in component CSS. Use the tokens, so a change to a step reaches every component that uses it.
- **Primitive names.** Do not use `--eds-primitives-duration-150` or `--eds-primitives-duration-200`. They are internal and can change without notice ([ADR-0033](https://github.com/equinor/design-system/blob/main/documentation/adr/0033-token-code-output-architecture-tokens-studio-typescript-export.md) point 7).
- **A `long` step.** There is none, and there will be none until a component needs one. Do not add a third duration locally; ask the design system team for a new step.
- **An easing token.** There is none. Write the timing function in the CSS, `ease-in-out` or `ease`, as the `/next` components do.
