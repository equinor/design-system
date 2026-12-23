## Features

<!-- Three to five short lines on what the component does for you. Do not repeat the props table. -->

- Is the text box on its own, so you can build a custom field that TextField, Search and TextArea do not cover.
- Adds prefix or suffix text, and adornments such as icons, at the start or end.
- Shows error styling and an error icon when invalid, unless the input is disabled or read only.
- Distinguishes disabled, which ignores presses and dims the input, from read only, which stops editing without dimming the input or marking it disabled for screen readers.
- Grows to fit multiple lines of text when `multiline` is set, so use TextArea instead when you need a complete, labelled field for multi-line text.

## Usage

```tsx
const [value, setValue] = useState('')

<Input value={value} onChange={setValue} accessibilityLabel="Description of input" />
```

## Accessibility

- Input wraps a native `TextInput`, so it reports itself to screen readers with its current value and, when disabled, its disabled state.
- The whole field focuses the input when pressed, and its touch area is at least 44 points high in every density. The extra area reaches 8 points above and below the field in compact and 4 in comfortable, so leave room for it between fields. A parent with `overflow: "hidden"` cuts it off.
- Needs an accessible name from `accessibilityLabel`, since Input has no built-in label of its own.
- On iOS, selecting text in a read only input needs `multiline`. Single-line read only inputs are not selectable there.

## Related components

- [`TextField`](?path=/docs/beta-inputs-textfield--docs) wraps Input with a label, description, helper message and validation handled for you.
- [`Search`](?path=/docs/beta-inputs-search--docs) wraps Input with a search icon and a clear button.
- [`TextArea`](?path=/docs/beta-inputs-textarea--docs) is the complete, labelled field for multi-line text, the same relationship TextField has to single-line Input.
