# Building EDS Mobile Components

This is the canonical reference for building a component in `packages/eds-mobile-components`. The `/new-component` command in Claude Code, the `new-component` prompt in Copilot and the `eds-component` agent in OpenCode read it when the platform is mobile. The web equivalent is [`BUILDING_EDS_2_COMPONENTS.md`](./BUILDING_EDS_2_COMPONENTS.md).

A component in the first set (the 13 components in the first batch of [#5912](https://github.com/equinor/design-system/issues/5912)) only has to move to the new tokens, so it is changed in place: see [`MIGRATING_MOBILE_TO_BETA_TOKENS.md`](./MIGRATING_MOBILE_TO_BETA_TOKENS.md). The rules in this doc apply to it as well.

`Badge` is the reference for the structure of a component: its props, the `ref`, merging `style` and the test shape. It lives in `packages/eds-mobile-components/src/components/Badge/`. For how a component reads `token.theme`, see `Typography/styles.ts` in the same folder. Package setup, theming and the build are in the package's [`CLAUDE.md`](../../packages/eds-mobile-components/CLAUDE.md).

## Before you start

1. **Look up the design in Figma.** A component has one design for both platforms. Run the Figma MCP tools per [`AGENTS.md`](../../AGENTS.md) § Figma MCP workflow, with the variable definitions for each state. If the component exists on web, its `.figma.tsx` holds the Figma URL.
2. **Check the web API.** If the component exists on web, read its props and sub-components in [`AI-COMPONENT-INDEX.md`](../AI-COMPONENT-INDEX.md) or the web Storybook, and mirror them where it makes sense for React Native. Mobile APIs follow the newest web generation, see [ADR-0021](../adr/0021-align-mobile-apis-with-eds-2-next.md).
3. **Check [`MOBILE_COMPONENT_SCOPE.md`](../MOBILE_COMPONENT_SCOPE.md).** The component may already be excluded or renamed.
4. **Check what exists** in `packages/eds-mobile-components/src/components/`. Build from existing components such as `Typography`, `Icon` and `Button` instead of recreating them. If a component of the same name already exists, as with the components still excluded from `tsconfig.json`, use its code as a reference for behaviour only and rebuild it from the Figma design. Check what uses it, for example `Cell` uses `Switch`, so those components keep working.

## Files

```
YourComponent/
  index.ts
  YourComponent.tsx
  YourComponent.types.ts      # props and value types
  YourComponent.test.tsx
  YourComponent.stories.tsx   # example code for the docs, never rendered
  YourComponent.docs.md       # hand-written part of the docs page
```

Each new component gets its own folder, named after the component. Export the component and its props type from `index.ts`.

## Styling

Use tokens for every colour, size, space and text style, usually through the `Typography` component for text. Define styles with `EDSStyleSheet.create` at module level and resolve them with `useStyles` inside the component, so the component follows the colour scheme and the density with no extra code. Use `useToken()` only when you need a raw token value that is not a style, such as an icon colour or an animation value. Never hardcode a hex value or a number that a token covers.

```tsx
const styles = useStyles(badgeThemeStyles, { tone, emphasis, variant })

return (
  <View {...rest} style={[styles.container, rest.style]}>
    <Typography size="sm" numberOfLines={1} style={styles.label}>
      {children}
    </Typography>
  </View>
)

const badgeThemeStyles = EDSStyleSheet.create(
  (token, { tone }: { tone: BadgeTone }) => ({
    // Every value comes from `token.theme`. See Typography/styles.ts for real names.
    container: { backgroundColor: token.theme.group.name },
    label: { color: token.theme.group.name },
  }),
)
```

- **Merge the caller's `style`** after the component's own, as above, so it never replaces them.
- **A press is the Figma hover state.** Mobile has no hover, so use the hover background as the pressed state.
- **Use `Pressable`, not `PressableHighlight`.** The design shows no grey overlay on press.
- **Keep touch targets at least 44 by 44 points.** This is set in code and is not a token.
- **Pass `ref` as a prop**, typed as `ref?: Ref<View>` or the element it targets.

## Tokens

A new or rebuilt component reads `token.theme` only. It is the Tokens Studio export, and it carries colour, spacing, corner radii, type and elevation. The old `token.colors`, `token.spacing` and `token.typography` stay in place for the components that have not moved yet ([#5912](https://github.com/equinor/design-system/issues/5912)), and are deleted after the last one moves. `geometry` stays, because the new tokens do not cover everything in it. `timing` stays for the components that still read it, and goes when the last one moves to `duration`.

- **The groups** are `background`, `border`, `icon`, `text`, `spacing`, `cornerRadius`, `typography` (`header`, `label` and `body`), `fontFamily`, `fontWeight`, `elevation`, `overlay`, `duration` (`short` is 150 and `medium` is 200, in milliseconds) and `dataVisualization`. Use `duration` for animation lengths in a new or migrated component.
- **`EDSProvider` picks the theme** by colour scheme and density, so a component writes nothing per scheme or per density.
- **Find the name in Figma, for each state.** Use `get_variable_defs`. The export key is the Figma variable path in camelCase: `text/primary` is `theme.text.primary`. Never guess a name from an old one.
- **To look names up**, use autocomplete on `token.theme`, or read an export file such as `src/tokens/ts/light-comfortable.ts` in the installed `@equinor/eds-tokens`. All six files have the same shape.

Set text with `Typography`. `Typography` is the `label` role for short text on one line, `Typography.Header` is the `header` role, and `Typography.Body` is the `body` role for text that wraps. `Typography` has the weights `normal`, `medium` and `bold`, and `Typography.Body` has `normal` and `bold`. `Typography.Header` has no weight, because a header is always medium.

## Text-box trim

No Figma text style is trimmed, and React Native never trimmed text. Do not add compensation for trimmed text: no negative margins, no baseline offsets, and no gaps or paddings tuned by hand next to text. When you rebuild or migrate a component that has such compensation, remove it and do not port it. Compare the height and the alignment with Figma. [ADR-0027](../adr/0027-token-variable-architecture-typography-roles.md) records the decision that no text style is trimmed. [ADR-0029](../adr/0029-typography-approach-for-eds-2-web.md) covers the web only.

## Density

The densities are `compact`, `comfortable` and `relaxed`. A component that reads `token.theme` follows them with no code of its own. Check it in all three. `test-utils` renders with `compact`. A component that still has parts on the old tokens gets the old comfortable spacing in `compact`, and the old spacious spacing in `comfortable` and `relaxed`.

## When a token is missing

Record the gap on #5912 and do not use a raw value in its place. If Figma lacks the value, ask design. Props and sizes that the new tokens left out on purpose, such as `tracking`, are not gaps. Figma left them out.

## Props

Give every prop a JSDoc description, and a `@default` tag where it has a default. The docs generator fails on a prop without a description. See [`STORYBOOK_DOC_STYLE.md`](./STORYBOOK_DOC_STYLE.md).

## Tests

Put the test next to the component and render through `test-utils`, which wraps the component in `EDSProvider`. `Badge.test.tsx` shows the shape: it checks that the component renders, that each variant changes the style it should, and that a caller-supplied `style` is merged and not replaced. Compare against the token values and not against literal numbers: import the theme from `@equinor/eds-tokens/next/ts/light-compact` and read the expected value from it, as `Typography.test.tsx` does. Cover accessibility basics such as roles, labels and states.

## Wiring

1. If the component was excluded as unmigrated, remove it from the exclusion lists in `tsconfig.json`, `eslint.config.js` and `jest.config.cjs`.
2. Export the component from `packages/eds-mobile-components/src/index.ts`.
3. Add a demo screen at `apps/mobile-storybook/app/(tabs)/components/yourcomponent.tsx`, named after the lowercased folder, and one entry in `componentRegistry` in `apps/mobile-storybook/lib/registry.ts`. CI runs `pnpm run check-screens:mobile` and fails if an exported component has neither.
4. Write the docs: the stories file and `YourComponent.docs.md` (Features, Usage and Accessibility are hand-written), then run `pnpm run generate:component-docs YourComponent`. The generator builds a mobile page only for a component that also has a web sidecar, and the Summary is written in the web file. If there is none yet, or the component has no web counterpart, skip the generator and list the missing docs under TODOs in the status report. Mobile-only support is tracked in [#5626](https://github.com/equinor/design-system/issues/5626). The rules are in [`STORYBOOK_DOC_STYLE.md`](./STORYBOOK_DOC_STYLE.md).

## Log what you find

Gaps that are out of scope for the change, such as a state the Figma design omits or a missing web parity, go on the findings tracking issue. See the package's [`CLAUDE.md`](../../packages/eds-mobile-components/CLAUDE.md) § Logging Migration Findings.

## Checks before you finish

```bash
pnpm --filter @equinor/eds-mobile-components run lint
pnpm --filter @equinor/eds-mobile-components run types
pnpm --filter @equinor/eds-mobile-components run test
pnpm run check-screens:mobile
pnpm run generate:component-docs --check
pnpm run check-types:mobile
pnpm --filter @equinor/mobile-storybook run lint
```

`check-types:mobile` builds the package before it checks the demo app.

## Definition of done

- [ ] Reads `token.theme` only, and no raw number that a token covers
- [ ] Matches the new-token Figma in every state, in light and dark
- [ ] No compensation for trimmed text
- [ ] Checked in the iOS simulator in light and dark and in all three densities
- [ ] Touch targets are at least 44 by 44 points
- [ ] Tests check token values and accessibility roles, labels and states, and pass
- [ ] The checks above pass
- [ ] The Storybook docs match: `Name.docs.md`, the stories and the regenerated page
- [ ] A missing token is logged on #5912, with no raw value in its place

## Anti-patterns checklist

- Hardcoded colours, sizes or spacing where a token exists
- A component that only looks right in one colour scheme or density
- `PressableHighlight`, or a touch target under 44 by 44 points
- Replacing the caller's `style` instead of merging it
- Editing an old component that is excluded from type-checking in place instead of rebuilding it from the Figma design, which leaves old hardcoded values behind. A component in the first set is the exception, see the migration guide
- Reading `token.colors`, `token.spacing` or `token.typography` in a new or rebuilt component
- Compensation for trimmed text, such as a negative margin or a baseline offset
- A new export with no demo screen or registry entry
- A hand-written `docs/YourComponent.mdx`, which the generator would overwrite

## Implementation Status Report

After creating the files, output a short `## Implementation notes` section as described in [`BUILDING_EDS_2_COMPONENTS.md`](./BUILDING_EDS_2_COMPONENTS.md#implementation-status-report).
