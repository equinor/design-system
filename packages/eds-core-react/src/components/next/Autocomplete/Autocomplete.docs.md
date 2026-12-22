## Summary

Autocomplete is a text input that filters a list of options as the user types, so they can pick one from a long list. It can also let them add a value that is not in the list. Use [Select](?path=/docs/beta-inputs-select--docs) instead for a short list that needs no search.

## Features

- Lets the user add a value that is not in the list. With `allowCustomValue`, an "Add" option appears while they type, and `onCustomValueConfirm` receives the typed text.
- Filters the options as you type, with a case-insensitive substring match that `optionsFilter` can replace.
- Accepts plain strings or objects as options, with `getOptionLabel` for objects and `renderOption` for custom rows.
- Supports server-side search. `loading` shows a spinner, and `optionsFilter` can return true for every option when the server has already filtered.
- Clears the selection when the user deletes all the text. `onValueChange` is then called with `undefined`.
- Takes a `label`, `description` and `helperMessage` and links them to the input for you.

## Usage

```tsx
<Autocomplete label="Element" options={['Copper', 'Iron', 'Zinc']} />
```

## Accessibility

- The input has the `combobox` role with `aria-expanded`, `aria-controls`, `aria-autocomplete="list"` and `aria-haspopup="listbox"`. The list is a `listbox` of `option` items.
- Arrow Down and Arrow Up move the highlight through the options. Enter picks the highlighted option, and Escape closes the list without picking one. Focus stays in the input, and `aria-activedescendant` points at the highlighted option.
- A hidden status region announces "No results" or the number of results as the user types.
- `label` renders a `<label>` tied to the input. Without a `label`, pass `aria-label` so the input has a name.
- `description` and `helperMessage` are linked with `aria-describedby`. With `invalid`, the helper message is announced as an alert when it appears.
- The arrow opens and closes the list with a pointer. It is hidden from assistive technology and is not a tab stop, because the input already opens the list on focus and with the arrow keys.
- With `readOnly`, "Read-only" is shown next to the label and is part of the input's name. Use `readOnlyLabel` to translate it.
- The loading spinner is named by `loadingText`, which is also the loading announcement and the text in the list. The spinner stands still when the user prefers reduced motion.

## Related components

- [`Select`](?path=/docs/beta-inputs-select--docs) is a native select for a short list without search.
