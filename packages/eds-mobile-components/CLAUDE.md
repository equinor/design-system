# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with the @equinor/eds-mobile-components package.

## Package Overview

This package is the core React Native component library implementing the Equinor Design System. It provides UI components with full support for light/dark theming and the compact, comfortable and relaxed density modes.

## Local Development

From this package directory:

```bash
# Build the component library
pnpm build

# Watch mode for development (auto-rebuilds on changes)
pnpm dev

# Lint
pnpm lint

# Type check
pnpm types

# Clean build artifacts
pnpm clean
```

From the monorepo root, the equivalents are `pnpm build:mobile`, `pnpm watch:mobile`, and `pnpm check-types:mobile` (hand-sequenced to build this package first). There's no root-level lint equivalent — root's `eslint.config.mjs` ignores this package outright (ESLint's flat config doesn't cascade per-directory, so linting it from the root would otherwise apply root's Prettier-style rules — single quotes, no semicolons — to code written in this package's own style). `pnpm lint:all` exits 0 on these files (with an easy-to-miss "File ignored" warning) rather than actually checking them. Use `pnpm --filter @equinor/eds-mobile-components run lint` (or run it from this directory) to get this package's own config.

## Architecture

### Token and Theming System

The library uses a token-based theming system sourced from `@equinor/eds-tokens`:

**Token Sources:**

- `token.colors.*` — color tokens (`ColorToken`)
- `token.spacing.*` — spacing tokens (`SpacingToken`)
- `token.typography.*` — typography tokens (`TypographyToken`)
- `token.theme.*` — the tokens from the Tokens Studio export (`ThemeToken`). They sit next to the parts above while the components move over, and replace them once the last one has
- `token.geometry.*` / `token.timing.*` — static constants (no `@equinor/eds-tokens` equivalent yet)

**Theme Context:**

- `EDSProvider` wraps the app and provides theme context via React Context
- Accepts `colorScheme` ("light" | "dark") and `density` ("compact" | "comfortable" | "relaxed")
- Creates a `MasterToken` that resolves theme values based on current scheme/density
- Internally wraps app in `GestureHandlerRootView`, `PortalProvider`, `ScrimProvider`, and `DialogServiceProvider`

**Creating Theme-Aware Styles:**

```tsx
// Define styles using EDSStyleSheet.create
const themeStyles = EDSStyleSheet.create((token) => ({
    container: {
        backgroundColor: token.colors.bg.neutral.surface,
        padding: token.spacing.spacing.inset.lg.horizontal,
    },
}));

// Resolve styles in component using useStyles hook
const MyComponent = () => {
    const styles = useStyles(themeStyles);
    return <View style={styles.container} />;
};
```

**Conditional Styling with Props:**

```tsx
const themeStyles = EDSStyleSheet.create(
    (token, props: { highlighted?: boolean }) => ({
        container: {
            backgroundColor: props.highlighted
                ? token.colors.bg.accent.fillEmphasis.default
                : token.colors.bg.neutral.surface,
        },
    })
);

const MyComponent = ({ highlighted }: { highlighted?: boolean }) => {
    const styles = useStyles(themeStyles, { highlighted });
    return <View style={styles.container} />;
};
```

**Direct Token Access:**

- Use `useToken()` hook to access token values directly in component logic
- Prefer `EDSStyleSheet` + `useStyles` for styling
- Only use `useToken()` when you need token values for non-style purposes

### Directory Structure

```
src/
├── components/        # All UI components (Button, Paper, TextField, Dialog, etc.)
├── hooks/            # Shared hooks (useEDS, useStyles, useToken, useBreakpoint, etc.)
├── styling/          # Theming system (EDSStyleSheet, token types, color/spacing)
│   └── tokens/       # Token type definitions
├── utils/            # Utility functions and types
└── assets/           # Fonts and static assets
```

Each component typically exports:

- Main component (e.g., `Button`)
- Type definitions (e.g., `ButtonProps`)
- Sub-components if applicable (e.g., `Dialog.Alert`, `Dialog.Confirm`)

### Build System

**Build Configuration:**

- Uses `tsup` for bundling (ESM format, tree-shaking enabled)
- `tsc` generates TypeScript declarations separately
- Entry: the files that `src/index.ts` reaches through its imports, one entry per file. A component that nothing exports is not built, so it is not published. Export a component from `src/index.ts` for it to ship
- Do not switch to a single entry: esbuild would rename colliding imports (`useAnimatedStyle2`) and Reanimated's plugin would no longer recognise them
- Output: `dist/` directory with bundled JS and declaration files
- Font assets (`.otf`) are copied to `dist/assets/fonts/`

**Build Process:**

1. `tsup` bundles source code with splitting and tree-shaking
2. `tsc --emitDeclarationOnly` generates `.d.ts` files
3. In watch mode (`pnpm dev`), both steps run automatically on file changes

### Key Dependencies

**Peer Dependencies** (must be installed by consumers):

- `react`, `react-dom`, `react-native` - Core React Native
- `react-native-gesture-handler` - Touch gestures
- `react-native-reanimated` - Animations
- `react-native-svg` - SVG support
- `expo-font` - Font loading

**Internal Dependencies:**

- `@equinor/eds-tokens` - Design token source
- `@floating-ui/react-native` - Popover positioning
- `react-error-boundary` - Error boundary utilities

### Font Loading

Consumers must call `useEDS()` hook before rendering components to load required fonts:

```tsx
export default function App() {
    const [hasLoadedEds, edsLoadError] = useEDS();
    if (!hasLoadedEds) return null;

    return (
        <SafeAreaProvider>
            <EDSProvider colorScheme="light" density="comfortable">
                <YourApp />
            </EDSProvider>
        </SafeAreaProvider>
    );
}
```

## Development Workflow

### When Working on Components

1. Make changes in `src/`
2. Run `pnpm dev` for watch mode (auto-rebuilds)
3. Test changes in storybook app: `cd ../../ && pnpm dev:mobile` (requires macOS/Xcode — use `pnpm start:mobile` for the cross-platform Metro bundler instead)
4. **Always use tokens** for new work: `token.colors`, `token.spacing` and `token.typography`, or `token.theme` for a component that has moved to the Tokens Studio tokens
5. All components must support light/dark mode and every density (compact, comfortable and relaxed)

### Logging Migration Findings

While working on a component (migration, docs, bug fix, or review), you may notice gaps that aren't in scope for the current PR — things the Figma design doesn't account for, patterns missing from the EDS web Storybook, accessibility gaps, or API inconsistencies across components. Do not silently drop these.

Append them as a checklist item to the tracking issue: **[Tracking: Findings from component migration (#5442)](https://github.com/equinor/design-system/issues/5442)**. Each item should include:

- **What** — one-line description of the gap
- **Rationale** — why it matters (a11y, parity with web, dev ergonomics, etc.)
- **Where it surfaced** — the component or task that revealed it

If the finding needs real work, open a dedicated issue and link it next to the checkbox. The tracking issue is for _discovery_, not _completion_.

### When Adding New Components

Follow [`BUILDING_EDS_MOBILE_COMPONENTS.md`](../../documentation/agent-instructions/BUILDING_EDS_MOBILE_COMPONENTS.md), or run `/new-component <Name> mobile`. It covers the Figma lookup, the scope check, the files, styling with tokens, tests, wiring (export, demo screen and registry entry) and the docs step.

**Generated docs:** `docs/YourComponent.mdx` is generated for every component that has a `YourComponent.docs.md`, and `--check` fails in CI if it is stale. The hand-written files in `docs/` stay as they are until their component moves to the generator.

**MDX handoff to EDS Storybook:** Files in `docs/` are consumed by `packages/eds-core-react` via a `workspace:^` link in this monorepo, which wraps each one with source/npm `<Links>` inside `<PlatformTabs>` — changes appear as soon as both packages are built, no release needed. Mobile MDX should not import `<Links>` or `<PlatformTabs>` itself — write component-focused content only. The consumer-side wrapping pattern (in `packages/eds-core-react/src/components/<Component>/<Component>.docs.mdx` — most under `next/`, but `EdsProvider` and `Typography.new` sit outside it) is:

```tsx
<PlatformTabs
    mobile={
        <>
            <Links
                sourceUrl="https://github.com/equinor/design-system/blob/main/packages/eds-mobile-components/src/components/SelectionControls/Switch.tsx"
                npmUrl="https://www.npmjs.com/package/@equinor/eds-mobile-components"
            />
            <MobileDocs />
        </>
    }
/>
```

**`docs/` is not published.** It is left out of `files` in `package.json` on purpose, because every consumer reads it through the workspace symlink. Do not add it back (equinor/design-system#5452).

### Component Development Checklist

The checks to run before finishing, and the anti-patterns to avoid, are in [`BUILDING_EDS_MOBILE_COMPONENTS.md`](../../documentation/agent-instructions/BUILDING_EDS_MOBILE_COMPONENTS.md#checks-before-you-finish).

## Important Patterns

### Portal System

- Components can render content in portals using `<Portal>` and `<Portal.Host>`
- Root portal host is automatically provided by `EDSProvider`
- Used by Dialog, Menu, and other overlay components
- Allows components to render outside their parent hierarchy (useful for modals, tooltips)

### Dialog Service

- Imperative dialogs available via `Dialog.alert()`, `Dialog.confirm()`, etc.
- Service provider is automatically included in `EDSProvider`
- Returns promises for user actions
- Example: `const result = await Dialog.confirm({ title: "Confirm?", message: "Are you sure?" });`

### Scrim Provider

- Manages backdrop/overlay layers
- Automatically provided by `EDSProvider`
- Used by dialogs and modals
- Provides consistent dimming/backdrop behavior

### Animation

- Use `react-native-reanimated` for animations
- Animation values defined in `styling/animations.ts`
- Common easing curves and durations available via token
- Prefer token-based animation values for consistency

## Component Migration (Figma → Mobile)

All components are being redesigned to match the EDS Figma design. The design is shared with web, and the principles for matching it on mobile (tokens, pressed state, touch targets, scale) are in [`BUILDING_EDS_MOBILE_COMPONENTS.md`](../../documentation/agent-instructions/BUILDING_EDS_MOBILE_COMPONENTS.md). Run `/new-component <Name> mobile` to follow the flow.

## Migration Notes

A core goal of the component migration is integrating the colour, spacing, and typography foundations into the React Native component library. Every migrated or newly created component **must** use the EDS token system exclusively.

**When migrating or creating components:**

- **Replace hardcoded values** (hex colors, spacing numbers, font sizes) with semantic tokens where an equivalent exists
- **Use `token.colors.*`, `token.spacing.*` and `token.typography.*`**, or `token.theme.*` for a component that has moved to the Tokens Studio tokens (tracked in #5912). These are the only token paths
- Check recent commits for migration patterns

**Unmigrated components (Slice 2–4):** these are excluded from `tsconfig.json` type-checking during the migration period. Removing a component directory from the `exclude` list in `tsconfig.json` is the signal that it has been migrated.
