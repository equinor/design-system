---
aria: https://www.w3.org/WAI/ARIA/apg/patterns/alert/
---

## Summary

Banner shows a short, important message to the user, with optional actions to respond to it or to close it.

## Features

- Sets its colours and icon from `tone`, so the message reads as information, a warning, an error or a success.
- Comes in parts, `Banner.Message` and `Banner.Actions`, so you include only the ones you need.
- Puts the actions beside the message, or under it with `layout="stacked"`.
- Shows a close button when you pass `onDismiss`, with any actions and layout.
- Takes `dismissLabel`, so the close button can be named in another language.
- Announces its message to screen readers as a status by default, or as an alert when you set the `role`.

## Usage

```tsx
<Banner>
  <Banner.Message>Your changes have been saved.</Banner.Message>
</Banner>
```

## Accessibility

- A banner has the `status` role by default, so a screen reader announces the message politely without interrupting. Set `role="alert"` for an urgent message that needs attention at once.
- The tone is shown by colour and an icon. The icon is hidden from screen readers, so the message itself should say what it means.
- The close button is named "Dismiss". Set `dismissLabel` for any other language. Banner only calls `onDismiss`, so your code has to remove the banner and decide where focus goes next.
- A banner is not focusable. The buttons and links in its actions keep their own keyboard behaviour.
