# React Native [EDS] (Figma Dev Mode)

A Dev Mode codegen plugin. With **React Native [EDS]** chosen as the language in the Inspect panel, the selected layer is shown as a React Native style object that uses the EDS TypeScript tokens:

```ts
import { theme } from '@equinor/eds-tokens/next/ts/light-comfortable'

const styles = StyleSheet.create({
  button: {
    backgroundColor: theme.background.interactive.accent.emphasis.default,
    borderRadius: theme.cornerRadius.rounded,
    flexDirection: 'row',
    paddingHorizontal: theme.spacing.sm,
    gap: theme.spacing.xs,
    borderWidth: 1, // no variable
  },
})
```

A value bound to a variable is written as its token path. A value without a variable is written as it is, with a `no variable` comment, and a variable that is not one of the published tokens (a legacy variable, for example) is named in a comment. The **Token file** setting in the panel only changes the import line, because all six scheme and density files have the same keys.

## Where the paths come from

Each semantic token in Tokens Studio has its TypeScript path in the iOS code syntax, `$extensions["com.figma"].codeSyntax.iOS`, which Tokens Studio writes onto the Figma variable. Figma has no React Native slot, so the iOS one carries it. The plugin reads that value first. A token added after the plugin was built therefore gets its path without a new build.

For a variable without an iOS value, the plugin looks the token up in a table built from `packages/eds-tokens/src/tokens/ts/light-comfortable.ts` at build time, by its WEB code syntax (`var(--eds-spacing-xs)`) or by its name.

## Build and load

```bash
pnpm --filter @equinor/eds-figma-react-native-codegen-plugin run build   # dist/code.js
pnpm --filter @equinor/eds-figma-react-native-codegen-plugin run test:run
pnpm --filter @equinor/eds-figma-react-native-codegen-plugin run types
```

In the Figma desktop app: **Plugins → Development → Import plugin from manifest…** and choose `manifest.json`. Open a file in Dev Mode, select a layer, and choose **React Native [EDS]** in the language menu of the Code section.

The plugin ID in `manifest.json` (`1710304598985165245`) was created with **Plugins → Development → New plugin…** and is the one to publish privately to Equinor.

## What is converted

Fills, strokes and border widths, corner radius, auto layout (direction, padding, gap, alignment, wrap), fixed and fill sizing, min and max sizes, opacity, and on text layers the font family, size, weight, line height, letter spacing, colour, alignment, case and decoration, read from the text style when one is applied. Gradients, images, effects, grid layout and absolute offsets are listed as comments instead.
