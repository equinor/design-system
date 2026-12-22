---
title: Badge
hide_title: true
description: 'Badges are small, non-interactive labels that show a status, a category or a piece of metadata, so readers can see at a glance what an item is. With tones for meaning, emphasis levels for visual weight and an optional icon, badges help people scan lists, tables and headings without slowing them down.'
---

<StoryCanvas of="Badge/Introduction" showLink />

## When to Use

Use a badge to label content with a status, a category or a piece of metadata. Badges work well next to a heading, in a table column, or in a list where each item carries a few short properties.

**Avoid badges for:**

- Labels that users select, filter or remove - use **Chip** instead

## Structure

A badge is a short text label on a rounded shape. It is not interactive, so it never takes focus and has no hover or pressed states.

All badges support:

- **Tone**: the meaning behind the label, from neutral to danger
- **Emphasis**: how strongly the badge stands out, low, medium or high
- **Variant**: a solid fill, or an outline with a lighter fill
- **Icons**: an optional icon before or after the text, sized and coloured by the badge

<StoryCanvas of="Badge/Overview" showLink />

## Guidelines

### Tones

Tones communicate the meaning behind a badge. Pick the tone that matches what the label says.

- **Neutral**: The default, for labels with no particular meaning
- **Accent**: Brand colour, for categories
- **Success**: Positive or completed states
- **Info**: Informational labels
- **Warning**: States that need attention
- **Danger**: Critical or error states

<StoryCanvas of="Badge/Tones" showLink />

### Emphasis

Emphasis controls how much attention a badge draws. Most badges sit next to other content, so start low and go higher only when the badge has to stand out on its own.

| Emphasis | Use Case                                                  |
| -------- | --------------------------------------------------------- |
| Low      | The default, with a light tinted fill for most inline use |
| Medium   | A stronger fill, for a badge that should be noticed first |
| High     | The strongest fill, for a badge that has to stand out     |

<StoryCanvas of="Badge/Emphasis" showLink />

### Variants

Solid is the default and suits most places. Outlined adds a border and uses a lighter fill than solid at the same emphasis, which helps when the background is already coloured or when the badge should feel lighter.

<StoryCanvas of="Badge/Variants" showLink />

### Icons

An icon before or after the text can make a status quicker to recognise. The badge sizes the icon to its text and gives it the badge colour, so icons look the same in every badge. The text carries the meaning, so the icon stays decorative.

<StoryCanvas of="Badge/WithIcons" showLink />

### Badges in Context

Badges sit inline with headings and body text, so readers see the status right next to what it belongs to.

<StoryCanvas of="Badge/InlineWithText" showLink />

In a table, a column of badges lets people scan status and priority at a glance. A medium emphasis can set a more important column apart.

<StoryCanvas of="Badge/InTable" showLink />

Several badges on one item can show separate properties without cluttering the layout, for example the location type, the operational status and a technical classification.

<StoryCanvas of="Badge/MultipleLabels" showLink />

### Density

Badges follow the density set on a parent element, so their padding, text size and icon size change together with the rest of the layout:

- **Compact**: For dense views such as tables, toolbars and dashboards
- **Comfortable**: The default, for ordinary application UI
- **Relaxed**: For touch screens and pages with more space

The [density guidelines](/docs/Next/foundation/design-tokens/spacing#density) explain how to choose between them.

<StoryCanvas of="Badge/Density" showLink />

### Tone, Emphasis and Variant

Every tone works with every emphasis and variant. Here's the full range for picking the right combination.

<StoryCanvas of="Badge/AllCombinations" showLink />

### Badge Text

- Keep labels short - one or two words is ideal, as a badge stays on one line
- Use sentence case (capitalise only the first word)
- Use the same word for the same status everywhere, so readers learn what it means

## Accessibility

- A badge is plain text with no role, and it is not focusable, so there is no keyboard interaction
- The tone is shown through colour only and is not announced to screen readers
- An icon without a title is hidden from screen readers, since the text already says what the badge means
- The text and icon colours meet WCAG 2.1 AA contrast in every tone, emphasis and variant, in light and dark mode
- In forced colours mode, every badge gets a visible outline so its shape stays clear

## Figma

### Components

- **Badge [EDS Beta]**: The badge component in Figma, covering all tones, emphasis levels, variants and the icon composition

### Using the Badge in Figma

1. In Figma, go to the **Assets Panel** and search for **Badge**
2. Drag the component into your frame
3. Select the component to see its properties in the **Design Panel**

Density is not a property of the component. Set the density with a variable mode on your top-level frame, and every badge inside it follows.

### Property Structure

The Badge component exposes these properties:

- **Tone** - Neutral, Accent, Info, Success, Warning, Error
- **Variant** - Solid, Outlined
- **Emphasis** - Low, Medium, High
- **Composition** - Default, 💠 Custom
- **Text** - The label

The **Error** tone in Figma is the **Danger** tone on this page and in code. Switch **Composition** to _💠 Custom_ to add icons: turn on **Has Left icon** or **Has Right Icon**, and swap the icon with **↳ Left Icon** or **↳ Right Icon**.

## Do's and Don'ts

:::info **Do**

- Use the same tone for the same status across your application
- Use separate badges for separate properties, such as location and status

:::

:::danger **Don't**

- Rely on tone alone to communicate meaning - the label should say the same thing
- Use a badge as a button or a link - it is not interactive

:::
