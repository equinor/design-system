---
title: Accordion
sidebar_position: 1
hide_title: true
description: 'Accordion lets readers reveal and collapse sections of content on demand. It helps manage information density on long pages while keeping the layout scannable, so people can focus on what matters to them without losing the rest of the structure.'
---

<StoryCanvas of="Accordion/Introduction" showLink />

## When to Use

Use an accordion when a page would otherwise overwhelm readers with long-form content that not everyone needs at once. It works well for grouped supporting detail – FAQs, settings panels, reference material, documentation sections – where the headings give readers a clear map and the panels hold optional depth.

**Avoid Accordion for:**

- Critical information the reader must see – keep it visible in the main flow instead
- Short content that fits without scrolling – the extra click costs more than it saves
- Navigating between pages – use **Link** instead
- Sequential, step-by-step flows – reach for a dedicated stepper pattern

## Structure

Accordion is a compound component built from a small set of parts that compose together:

- **Accordion**: The root wrapper that groups items and controls how they behave together
- **Accordion.Item**: A single collapsible section that holds a header and a panel
- **Accordion.Header**: The clickable summary row with a chevron and a title
- **Accordion.Panel**: The revealed content area shown when the item is open

All Accordion items support:

- **Independent open state** by default – any combination of items can be open at once
- **Exclusive grouping** on the root – opening one item closes the others
- **Controlled and uncontrolled modes** at the item level – let consumers manage open state externally or let the component handle it
- **Chevron position** on the root – the chevron sits on the same side in every item
- **Density** set on a parent element, keeping spacing and type sizes in step with the rest of the layout

An accordion fills the width of its container, and a thin line above each item separates it from the one before.

<StoryCanvas of="Accordion/Overview" showLink />

## Guidelines

### Independent and Exclusive

By default, accordion items open and close independently of one another. This is the right behaviour when sections cover unrelated topics and a reader might reasonably want to compare or hold two open at the same time.

Switch to an exclusive group when the content is mutually exclusive, when keeping multiple panels open would confuse the layout, or when the surrounding container is short on vertical space.

<StoryCanvas of="Accordion/Exclusive" showLink />

### Controlled and Uncontrolled

Accordion items work uncontrolled out of the box – the component remembers its own open state and you only need to set the initial value. Reach for a controlled item when the open state is part of broader UI logic: syncing with a URL parameter, restoring layout from saved preferences, or co-ordinating with another panel on the page.

<StoryCanvas of="Accordion/Controlled" showLink />

### Chevron Position

The chevron sits before the title by default. This keeps it close to the text, so it is easy to see which title it belongs to even when the accordion is wide.

Place it after the title when you want the titles to come first and the chevrons to line up along the opposite edge. The panel text lines up with the title in both positions. Use the same position for accordions that appear together.

<StoryCanvas of="Accordion/ChevronPosition" showLink />

### Density

Accordions follow the density set on a parent element, so their padding and text change together with the rest of the layout:

- **Compact**: For dense views such as tools, settings panes and side panels
- **Comfortable**: The default, for ordinary application UI
- **Relaxed**: For touch screens and pages with more space

The [density guidelines](/docs/Next/foundation/design-tokens/spacing#density) explain how to choose between them.

<StoryCanvas of="Accordion/Density" showLink />

## Accessibility

Accordion is built on the native `<details>` and `<summary>` elements, so disclosure semantics, keyboard support, and screen reader announcements come from the browser without bespoke ARIA wiring.

**Keyboard support:**

- **Tab**: Move focus to and from the accordion header
- **Enter / Space**: Toggle the focused section open or closed

**Good to know:**

- The title is the name of the control, so it needs to make sense when a screen reader reads it on its own
- The chevron is decorative and hidden from screen readers, which announce whether the item is open or closed instead
- The focus ring goes around the whole item, including the panel when it is open
- Opening and closing is not animated for users who have asked for reduced motion
- The text and chevron colours meet WCAG 2.1 AA contrast in every state, in light and dark mode

## Figma

### Components

- **Accordion [EDS Beta]**: A single accordion item with the chevron, title and panel, covering all states

### Using the Accordion in Figma

1. In Figma, go to the **Assets Panel** and search for **Accordion**
2. Drag the component into your frame, and stack one instance for each item – the line at the top of each one separates it from the item above
3. Select an instance to see its properties in the **Design Panel**, and use the same **Chevron Position** for every item in the group

Density is not a property of the component. Set the density with a variable mode on your top-level frame, and every accordion inside it follows.

### Property Structure

The Accordion component exposes these properties:

- **Title** – The text in the header
- **Content** – The text in the panel
- **Open** – Off, On
- **State** – Default, Hover, Focus
- **Chevron Position** – Left (before the title), Right (after the title). In code the same positions are called start and end, and they are set once for the whole accordion

Figma has no property for exclusive groups, because each instance is a single item. Tell the developers whether more than one item can be open at a time.

## Do's and Don'ts

:::info **Do**

- Write headers that clearly describe what is inside, so readers can decide whether to open a section
- Use accordions to support a primary layout, not to replace it
- Keep panel content focused – one topic per item makes the structure scannable

:::

:::danger **Don't**

- Nest accordions inside accordions – the layering quickly becomes hard to follow
- Stack a single accordion item on its own – a plain disclosure or section is clearer
- Bury deeply nested headings inside a panel – flatten the content or split it across items

:::
