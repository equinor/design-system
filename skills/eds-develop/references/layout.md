# Spacing and headings in your own CSS

Use this when you write layout CSS around EDS components, such as the gaps in a form, the padding of a panel or the size of a heading. The components space and size their own insides, so leave those alone. The values follow the EDS docs on [spacing](https://eds.equinor.com/docs/Next/foundation/design-tokens/spacing-usage) and [typography](https://eds.equinor.com/docs/Next/foundation/design-tokens/typography-usage).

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

## Heading levels

| Element | Size and line height            | Element | Size and line height           |
| ------- | ------------------------------- | ------- | ------------------------------ |
| `h1`    | `--eds-typography-header-4xl-*` | `h4`    | `--eds-typography-header-xl-*` |
| `h2`    | `--eds-typography-header-3xl-*` | `h5`    | `--eds-typography-header-lg-*` |
| `h3`    | `--eds-typography-header-2xl-*` | `h6`    | `--eds-typography-header-md-*` |

Headings use `--eds-font-family-header` and `--eds-font-weight-medium`. Choose the element by the structure of the page and keep the levels in order, then pick the size by how it should look.

## Mistakes that look right on screen

- A literal `px` because no step fitted exactly. Pick the nearest step.
- `margin` on a component to push it away from its neighbours. Let the parent set the `gap`, so the component works in any layout.
- Setting a font size without its line height. Always set both from the same step.
- A literal `font-weight` such as `600`. Use `--eds-font-weight-normal`, `-medium` or `-bold`.
- A `label` size for a paragraph because the size matched. Text that wraps is `body`.
- A second `h1` to get large text. Keep one `h1` and set the size separately.
