## Summary

<!-- This summary is shown above both the React and React Native tabs. Write it so it is true on both platforms, and put anything that differs by platform in Features or Usage. -->

Badge labels content with a status, a category or a piece of metadata, so readers can see at a glance what an item is. Badge is non-interactive, so use [Chip](?path=/docs/beta-data-display-chip--docs) instead for labels that users select.

## Features

<!-- Three to five short lines on what the component does for you. Do not repeat the controls. -->

- Short text for indicating status or priority.
- Can go before or after other content, as a prefix or a suffix.
- Uses colour to back up the status, so a label can be read at a glance.
- Takes an icon before or after the text, and sets its size and colour.
- Several can sit together on one item.
- Follows the density of its parent element.

## Usage

```tsx
<Badge tone="success">Approved</Badge>
```

Put an `Icon` before or after the text to add an icon. Badge sizes it to fit the text, so leave out the `size` prop. It also takes the badge's colour, unless you give the `Icon` a `color` of its own.

```tsx
<Badge tone="success" emphasis="high">
  <Icon data={check} />
  Approved
</Badge>
```

## Accessibility

- Badge renders a plain `span` with no role and no `tabindex`, so it is not focusable.
- Tone is applied through colour only and is not announced. Do not rely on colour alone to convey meaning; let the label text carry the status.
- An icon without a `title` is hidden from screen readers. Keep it that way: the text already says what the badge means.

## Related components

- [`Chip`](?path=/docs/beta-data-display-chip--docs) is the selectable counterpart to Badge.
