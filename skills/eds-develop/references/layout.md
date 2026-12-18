# Spacing in your own CSS

Use this when you write layout CSS around EDS components, such as the gaps in a form or the padding of a panel. The components space their own insides, so leave those alone. The values follow the [EDS spacing docs](https://eds.equinor.com/docs/Next/foundation/design-tokens/spacing-usage).

## Spacing follows how related two things are

The same relationship gets the same step on every page.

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

Pair a spacing step with the corner radius tokens (`--eds-corner-radius-*`) when you draw a panel. Use logical properties, such as `padding-block`, `padding-inline` and `gap`.

## Mistakes that look right on screen

- A literal `px` because no step fitted exactly. Pick the nearest step.
- `margin` on a component to push it away from its neighbours. Let the parent set the `gap`, so the component works in any layout.
