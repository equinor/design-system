---
title: Banner
sidebar_position: 1
hide_title: true
description: 'Banners display important, brief messages and provide optional actions for users to respond to. They are designed to inform, warn, or alert users about something relevant to their current context - such as a system change, an error, or a required action. Banners are interruptive by nature, so their level of interruption should match the significance of the information they carry.'
---

<StoryCanvas of="Banner/Introduction" showLink />

## When to Use

Use a banner when you need to communicate a change, error, or important notification within an application.

**Avoid banners for:**

- Temporary success confirmations - use **Snackbar** instead
- Blocking the user from interacting with the page - use **Dialog** instead
- Inline form validation messages - use field-level feedback instead

## Structure

Banner is a compound component made up of the following parts:

- **`Banner`** - the root container that sets the tone and role
- **`Banner.Message`** (required) - the text content communicating the notification
- **`Banner.Actions`** (optional) - buttons or links that let the user respond to the banner

The banner shows the icon that belongs to its tone, so you never add one yourself. When users can dismiss the banner, it also has a close button in the top-right corner.

<StoryCanvas of="Banner/Overview" showLink />

## Guidelines

### Tones

Tones communicate the intent or severity of the banner message. Each tone has its own icon, border and background colour, so users can tell the level of urgency at a glance. Info is the default.

| Tone    | Use Case                                                      |
| ------- | ------------------------------------------------------------- |
| Info    | General information, status updates, or helpful tips          |
| Warning | Caution about potential issues or actions that need attention |
| Danger  | Errors, critical alerts, or destructive consequences          |
| Success | Positive confirmations or successful completions              |

<StoryCanvas of="Banner/AllVariants" showLink />

### Actions

Actions allow users to respond directly to the banner message. They can contain buttons or links.

- Action buttons should directly relate to the banner's message and clearly represent the intended action
- Actions can be placed **inline** (beside the text) when space allows, or **stacked** (below the text) when the message is longer
- On a narrow banner, inline actions move below the text on their own

<StoryCanvas of="Banner/WithActions" showLink />

**Stacked actions**

Use `layout="stacked"` on `Banner.Actions` when the message is long and action buttons need more room.

<StoryCanvas of="Banner/ActionsStacked" showLink />

**Links as actions**

Use a link instead of a button when the action takes the user to more information. Links can be inline or stacked, just like buttons.

<StoryCanvas of="Banner/WithLink" showLink />

### Dismissible

Add a close button when the user should be able to acknowledge and remove the banner. It always sits in the top-right corner.

<StoryCanvas of="Banner/Dismissible" showLink />

The close button can be combined with buttons or links in either layout, and the message and actions keep clear of it.

<StoryCanvas of="Banner/DismissibleWithActions" showLink />

### Density

Banners follow the density set on a parent element, so their padding, gaps, text, icon and close button change together with the rest of the layout:

- **Compact**: For dense views such as tables, toolbars and dashboards
- **Comfortable**: The default, for ordinary application UI
- **Relaxed**: For touch screens and pages with more space

The [density guidelines](/docs/Next/foundation/design-tokens/spacing#density) explain how to choose between them.

<StoryCanvas of="Banner/Density" showLink />

## Accessibility

- Screen readers announce a banner politely by default, without interrupting the user. A message that needs attention at once can be announced as an alert instead
- The tone is shown through colour and an icon, and neither is announced to screen readers, so the message itself must say what it means
- Buttons and links in a banner need descriptive labels that explain what will happen when they are activated
- The close button has an accessible name, which can be translated
- A banner is not focusable, but its buttons, links and close button are reached with Tab
- When a banner is dismissed, move focus to a sensible place so keyboard users do not lose their position
- The text and icon colours meet WCAG 2.1 AA contrast in every tone, in light and dark mode

## Figma

### Components

- **Banner [EDS Beta]**: The banner component in Figma, covering all tones, with or without actions, in both layouts

### Using the Banner in Figma

1. In Figma, go to the **Assets Panel** and search for **Banner**
2. Drag the component into your frame
3. Select the component to see its properties in the **Design Panel**

Density is not a property of the component. Set the density with a variable mode on your top-level frame, and every banner inside it follows.

### Property Structure

The Banner component exposes these properties:

- **Tone** - Info, Success, Warning, Danger
- **Actions** - None, Buttons, Link
- **Layout** - Inline (actions beside the text), Stacked (actions below the text)
- **Slot** - The message

The icon follows the tone, so there is no property for it. There is no property for the close button either: Figma shows it only when **Actions** is **None**, while in code it is optional and works with any actions. Tell the developers whether users should be able to dismiss the banner.

## Do's and Don'ts

:::info **Do**

- Keep banner messages brief and actionable
- Use tones consistently to communicate the right level of urgency
- Show only one banner at a time per context
- Remove the banner when the situation has been resolved

:::

:::danger **Don't**

- Use banners for messages that don't require user awareness or action
- Rely on the tone alone to communicate meaning - the message should say the same thing
- Use icon-only action buttons inside banners - always use text labels

:::
