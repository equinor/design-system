---
title: Duration
hide_title: true
description: 'Duration tokens set how long a transition takes, such as a colour change when a control is hovered or a panel that expands. There are two steps, short and medium.'
---

## Steps

| Step       | Token                   | Value | Use case                                                                            |
| ---------- | ----------------------- | ----- | ----------------------------------------------------------------------------------- |
| **Short**  | `--eds-duration-short`  | 150ms | State changes on controls, such as colour on hover and focus                        |
| **Medium** | `--eds-duration-medium` | 200ms | Components that expand, collapse or turn an indicator, such as Accordion and Select |

The values are the same in every colour scheme and density, so neither `data-color-scheme` nor `data-density` changes them.

## In CSS

Set the token on a custom property that only the component reads, here `--_transition-duration`, and use that property in `transition`. Inside `@media (prefers-reduced-motion: reduce)`, set the same property to `0s`. People who have asked their operating system to reduce motion then get the new colour at once, without the transition.

```css
.control {
  --_bg-color: var(--eds-background-interactive-neutral-muted-default);
  --_transition-duration: var(--eds-duration-short);

  background-color: var(--_bg-color);
  transition: background-color var(--_transition-duration) ease-in-out;

  &:hover {
    --_bg-color: var(--eds-background-interactive-neutral-muted-hover);
  }
}

@media (prefers-reduced-motion: reduce) {
  .control {
    --_transition-duration: 0s;
  }
}
```

The tokens set only how long the transition takes, and there is no easing token, so write the timing function, such as `ease-in-out`, in the CSS.

## In TypeScript

In the TypeScript objects, `theme.duration.short` is a number of milliseconds, `150`, and `theme.duration.medium` is `200`. The six files for the colour schemes and densities hold the same values, so the file you already import gives the right duration. In React Native, pass the value to `Animated.timing`:

```ts
import { Animated } from 'react-native'
import { theme } from '@equinor/eds-tokens/next/ts/light-comfortable'

const pressed = new Animated.Value(0)

Animated.timing(pressed, {
  toValue: 1,
  duration: theme.duration.short, // 150
  useNativeDriver: false,
}).start()
```

## Do's and Don'ts

:::info **Do**

- Use `--eds-duration-short` for state changes on a control, such as a colour change on hover, focus or press
- Use `--eds-duration-medium` when a component expands, collapses or turns an indicator
- Set the duration to `0s` under `prefers-reduced-motion: reduce`
  :::

:::danger **Don't**

- Write millisecond values such as `150ms` in the CSS. Use the duration tokens
- Use `--eds-primitives-duration-*`. They are internal names and can change without notice
- Add a third duration locally. Ask the design system team for a new step instead
  :::
