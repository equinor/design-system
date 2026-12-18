# Setting up EDS in a project

Use this when `eds --version` shows that the EDS packages are missing, or when the CSS or fonts are not loaded. Ask the user before installing packages or changing the app's entry files.

## Install the packages

```sh
npm install @equinor/eds-core-react@beta @equinor/eds-tokens@beta @equinor/eds-icons
npm install --save-dev @equinor/eds-cli
```

With pnpm, use `pnpm add` and `pnpm add -D`. The Latest components are built with styled-components, so a project that uses any of them also needs `styled-components` version 6.

## Load the CSS

Import both files once, in the app's entry file or global stylesheet:

```ts
import '@equinor/eds-core-react/next/index.css'
import '@equinor/eds-tokens/next/css/variables.css'
```

- `@equinor/eds-core-react/next/index.css` styles the Beta components.
- `@equinor/eds-tokens/next/css/variables.css` holds the design tokens. Use the `next/` path: `@equinor/eds-tokens/css/variables` is the older token set, and the Beta components need the new one.

Both files put their CSS in cascade layers, in the order `eds-tokens-legacy, eds-tokens, eds-elements, eds-components`. The import order does not matter.

If the app also uses Latest components, import the older token set into the lowest layer as well, so its values do not win over the new tokens:

```css
@import '@equinor/eds-tokens/css/variables' layer(eds-tokens-legacy);
```

If the app declares its own `@layer` order, list the four EDS layers first, in full, and its own layers after them.

## Load the fonts

Add the EDS font stylesheet to the HTML `<head>`. It loads both Equinor and Inter, which the Beta components need:

```html
<link
  rel="stylesheet"
  href="https://cdn.eds.equinor.com/font/eds-uprights-vf.css"
/>
```

## Colour scheme and density

Set the colour scheme on `<html>`, also when the app is light. Density is comfortable unless you set `data-density`:

```html
<html data-color-scheme="light" data-density="comfortable"></html>
```

Without `data-color-scheme`, the new tokens are light, but the older tokens that some Beta components still use follow the operating system's dark mode. On a machine in dark mode, fields then turn dark while the page stays light.

To change the scheme or density for part of the page, set the same attributes on a parent of that part. The new tokens do not follow the operating system's dark mode on their own. If the app should, set `data-color-scheme` from `window.matchMedia('(prefers-color-scheme: dark)')`, or from a user setting.

## Tell other agents about EDS

Suggest adding this to the project's `AGENTS.md`, `CLAUDE.md` or Copilot instructions, so agents without this skill also use the CLI:

```md
This project uses the Equinor Design System beta. Before writing UI code, run `npx --no-install eds show <Component>...` for the import and props of the components you need, and `npx --no-install eds tokens <words>` for design tokens. Do not guess props or token names.
```
