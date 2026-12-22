---
title: Link
sidebar_position: 4
hide_title: true
description: 'Links are clickable text elements that take users to other pages, documents, or locations within a page. They are essential for navigation and help users discover and move between content. Links should always have clear, descriptive text so users understand where they will be taken.'
---

<StoryCanvas of="Link/Introduction" showLink />

## When to Use

Use a link when the user needs to:

- Navigate to a new page, internally or externally
- Jump to another location on the same page
- Download a file

**Avoid links for:**

- Performing actions like "Save" or "Log in" - use **Button** instead
- Changing application state such as opening dialogs, starting processes, or saving data - use **Button** instead

## Structure

Link is one component with two variants:

- **Inline**: Text only, placed inside a sentence. It takes the font and size of the text around it.
- **Standalone**: Placed on its own, outside running text. It has its own font and size.

Both variants are always underlined. An external link is a standalone link with an external-link icon after the text, signalling that the user will leave the current application.

<StoryCanvas of="Link/Overview" showLink />

## Guidelines

### Variants

#### Inline

Inline links sit within body text and take on the surrounding typography, so they read as part of the sentence. Use them when linking to related content or references within a sentence.

<StoryCanvas of="Link/Inline" showLink />

#### Standalone

Standalone links are used outside of body text, such as in navigation areas, card footers, or call-to-action sections. They use the UI font family and the same text size as other labels in the interface.

<StoryCanvas of="Link/Standalone" showLink />

### External Links

When a link takes the user outside the current application, add the external-link icon after the text, so it is clear that the destination is outside the app. The link sizes and colours the icon, so it always matches the text.

<StoryCanvas of="Link/ExternalLink" showLink />

### Density

A standalone link follows the density of the area it is placed in: compact, comfortable or relaxed. Comfortable is the default. An inline link always takes the size of the text around it.

<StoryCanvas of="Link/Density" showLink />

### States

- **Hover**: The text, the underline and any icon change colour when the pointer is over the link.
- **Focus**: A focus outline appears around the link when users reach it with the keyboard. The text keeps its colour, and the underline takes the hover colour.
- **Visited**: The text, the underline and any icon change colour once the user has visited the destination, which helps them keep track of where they have been.

The colour changes animate briefly. When users have asked their system to reduce motion, they happen instantly.

### Link Text

Good link text is self-explanatory and meaningful when read independently - this is especially important for users relying on assistive technologies.

- Place important trigger words early in the text
- Include verbs to clarify the action (e.g., "Read the accessibility guidelines")
- Ensure link text is unique within the page
- Never use generic text like "Click here", "Read more", or "Link to"

### Opening in New Tabs

Both internal and external links should open in the current tab for a predictable user experience. Exceptions include:

- Systems that require logout during navigation
- Users mid-process who risk losing content
- Links to supportive content during task completion

In these cases, add "(opens in a new tab)" to the link text so users know what to expect. The external link example in Storybook shows how to open a link in a new tab safely.

## Accessibility

Link follows the [WAI-ARIA link pattern](https://www.w3.org/WAI/ARIA/apg/patterns/link/) and renders as a native link, so browsers and assistive technologies recognise it without extra work.

- **Keyboard**: Links are reached with Tab and followed with Enter
- **Focus indicator**: A visible focus outline appears when users navigate with the keyboard
- **Descriptive text**: The link text is what screen readers announce, so it must describe the destination
- **External links**: When opening in a new tab, include "(opens in a new tab)" in the link text or as visually hidden text for screen readers
- **Not colour alone**: Links are always underlined, so users can tell them apart from the text around them without relying on colour
- **Colour contrast**: The link colours meet WCAG 2.1 AA contrast requirements against the surface background, in light and dark mode
- **Reduced motion**: Colour transitions are switched off when users ask their system to reduce motion

## Figma

### Components

- **Link [EDS Beta]**: A link with or without the external-link icon. It has no inline variant yet.

### Using the Link in Figma

1. In Figma, go to the **Assets Panel** and search for **Link**
2. Drag the component into your frame
3. Select the component to see its properties in the **Design Panel**
4. Change the link text in the **Text** property
5. Turn on **External Link** to show the external-link icon after the text
6. Use **State** to show the link as **Default**, **Hover**, **Focus** or **Visited**

## Do's and Don'ts

:::info **Do**

- Use inline links within running text for contextual navigation
- Use standalone links outside of body text for prominent navigation
- Write descriptive link text that makes sense out of context
- Indicate when a link opens in a new tab
- Add the external-link icon when navigating outside the application

:::

:::danger **Don't**

- Use links for actions that change application state - use **Button** instead
- Use generic link text like "Click here", "Read more", or "Link"
- Open links in new tabs without informing the user
- Use the external-link icon for internal navigation
- Rely on colour alone to distinguish links from surrounding text

:::
