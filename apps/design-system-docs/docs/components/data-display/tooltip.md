---
title: Tooltip
sidebar_position: 6
hide_title: true
description: 'Tooltips display brief, supplementary information when users hover over or focus on an element. They are ideal for clarifying the meaning of icons, explaining actions, or showing keyboard shortcuts - without cluttering the interface.'
---

<StoryCanvas of="Tooltip/Introduction" showLink />

## When to Use

Use a tooltip when a symbol or interactive element needs a brief explanation, or when you want to reveal a keyboard shortcut.

**Avoid tooltips for:**

- Text that is already visible on the page - the tooltip would be redundant
- Explanations longer than a short sentence - use **Popover** instead
- Content with links or interactive elements - use **Popover** instead
- Replacing alt text or title attributes - tooltips are supplementary, not a substitute

## Structure

A tooltip consists of:

- **Trigger** (required) - the focusable element that shows the tooltip on hover or focus
- **Label** (required) - the brief text inside the tooltip bubble
- **Arrow** (automatic) - a small tip that points at the trigger

<StoryCanvas of="Tooltip/Overview" showLink />

## Guidelines

### Placement

The placement names the side of the trigger that the tooltip sits on:

| Placement | Use Case                                     |
| --------- | -------------------------------------------- |
| Bottom    | Default position, suitable for most contexts |
| Top       | When space below the trigger is limited      |
| Left      | Useful beside right-aligned elements         |
| Right     | Useful beside left-aligned elements          |

The placement is a preference, not a guarantee. When the preferred side does not fit in the viewport, the tooltip moves to the opposite side, and then to one of the other two sides. It is not shifted sideways along the trigger, so the arrow stays centred on the trigger whenever a side has room.

For triggers near the top or bottom edge, left or right are the placements most likely to be used as given. For triggers in a corner, the component picks whichever side is free.

<StoryCanvas of="Tooltip/Placements" showLink />

### Text Content

The tooltip is as wide as its text and keeps it on one line, so short text works best.

- Keep text to a maximum of one short sentence
- Provide additional help or clarification that is not immediately obvious
- Never put essential task information in a tooltip - use body text or help text for that

### Disabling the Tooltip

A tooltip can be switched off when it has nothing useful to add, for example while the same text is visible elsewhere on the page. The trigger stays as it is and keeps working.

<StoryCanvas of="Tooltip/Disabled" showLink />

### Density

Tooltips follow the density set on a parent element, so their padding, text and arrow change together with the rest of the layout:

- **Compact**: For dense views such as tables, toolbars and dashboards
- **Comfortable**: The default, for ordinary application UI
- **Relaxed**: For touch screens and pages with more space

The [density guidelines](/docs/Next/foundation/design-tokens/spacing#density) explain how to choose between them.

<StoryCanvas of="Tooltip/Density" showLink />

## Accessibility

Tooltip follows the [WAI-ARIA tooltip pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/). Screen readers read its text as a description, after the name of the trigger.

- **Keyboard**: The tooltip appears when the trigger gets focus and disappears when focus moves on, so the trigger must be focusable. Escape also closes it, except in browsers without support for it, such as Safari
- **Hover**: The tooltip stays open while users move the pointer from the trigger to the tooltip, so they have time to read it
- **Icon-only buttons**: A tooltip describes its trigger but does not name it, so an icon-only button still needs its own accessible name
- **Inactive buttons**: Browsers handle hover and focus inconsistently on disabled buttons. When an inactive button needs a tooltip, use `aria-disabled` instead of `disabled`, so users can still reach it
- **Colour contrast**: The text meets WCAG 2.1 AA contrast against the tooltip background, in light and dark mode
- **Forced colours**: In forced colours mode, such as Windows contrast themes, the tooltip and its arrow keep a visible shape

## Figma

### Components

- **Tooltip [EDS Beta]**: The tooltip component in Figma, covering all four placements

### Using the Tooltip in Figma

1. In Figma, go to the **Assets Panel** and search for **Tooltip**
2. Drag the component into your frame
3. Select the component to see its properties in the **Design Panel**

Density is not a property of the component. Set the density with a variable mode on your top-level frame, and every tooltip inside it follows.

### Property Structure

The Tooltip component exposes these properties:

- **Placement** - Bottom, Right, Left, Top. As in code, it names the side of the trigger that the tooltip sits on, and the arrow follows
- **Text** - The label

## Do's and Don'ts

:::info **Do**

- Attach tooltips to focusable, interactive elements
- Use tooltips to clarify icon meanings or actions

:::

:::danger **Don't**

- Place essential information inside tooltips - users may never see it
- Add links, buttons, or other interactive content inside a tooltip
- Attach tooltips to natively disabled elements

:::
