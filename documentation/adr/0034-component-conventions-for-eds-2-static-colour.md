# Component conventions for EDS 2.0 with static colour

- **Status:** Accepted
- **Date:** 2026-12-16
- **Decision makers:** EDS Core Team
- **Scope:** Web

## Context

This record supersedes [ADR-0004](./0004-component-conventions-for-eds-2.md), which set the conventions for the `/next` components in March 2026: how components use colour, data attributes against props, flat props against compound components, and distribution through the `/next` entry point. One of its four decisions no longer describes the code:

| ADR-0004                                                                                                       | Current                                                                                                                   | Decided in                                                                                                                                                                               |
| -------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Decision 1: components reference generic colour roles, and the `data-color-appearance` attribute sets the tone | Static colour: a component reads the semantic token of each tone by name and maps its tones to `--_` slots in its own CSS | [ADR-0016](./0016-colour-approach-for-eds-2.md) D1, which dropped dynamic colour on 23 June 2026, and [#5711](https://github.com/equinor/design-system/issues/5711) for the tone mapping |

`AGENTS.md` lists ADR-0004 among the records to read before building a `/next` component, so a reader who follows its decision 1 writes colour code that the beta token migration ([#5119](https://github.com/equinor/design-system/issues/5119)) removes again. Someone who reads ADR-0004 would make a different choice, which [ADR-0001](./0001-use-adr-for-architecture-decisions.md#changing-an-accepted-adr) treats as a changed decision, so this record replaces ADR-0004 in full. It records the colour decision as ADR-0016 and #5711 made it, and restates decisions 2 to 4, which still describe the code, with the attribute names of the beta tokens.

This record makes no new decision. ADR-0016 decides the colour system itself, the scale and the semantic layer. This record covers how a component uses it.

## Decision Drivers

- Components are easy to use correctly and hard to use incorrectly
- Colour scheme and density work globally, with no configuration per component
- The API follows the Figma component properties where possible
- Consumers do not need to know the data attributes a component uses inside
- A component's colours can be compared with its Figma bindings by reading its CSS
- The patterns scale across 50 or more components without becoming inconsistent

## Decisions

### 1. Static colour, with each component mapping its own tones

#### Options Considered

**Dynamic colour (ADR-0004's decision).** Components reference generic colour roles, such as `--eds-color-bg-fill-emphasis-default`, and the values resolve from a `data-color-appearance` attribute.

**Pros:**

- Short component CSS, because the tone comes from an attribute

**Cons:**

- ADR-0016 D1 dropped dynamic colour, so the beta token bundle has no appearance layer and the attribute has no effect on the semantic tokens
- The token a component uses cannot be read from its CSS, so a review cannot compare it with the Figma binding
- The tone inherits into nested components, which then change colour with their parent

**Static colour with a shared tone layer in the token bundle.** The bundle would switch a set of shared slot tokens from a `data-tone` attribute.

**Pros:**

- The tone mapping is written once, not once per component

**Cons:**

- CSS cannot build a variable name from an attribute value, so the layer has to list every tone and slot for every component's needs in one place
- The tone inherits into nested components, as with dynamic colour
- A component cannot follow a Figma binding that departs from the shared pattern, such as Chip's neutral label on `--eds-text-primary`

**Static colour mapped in each component (chosen).** Each component reads the semantic token for each tone and state by name, such as `--eds-background-interactive-accent-emphasis-default`.

**Pros:**

- The token in the CSS is the token in Figma, so a review can compare the two directly
- No runtime layer, and no tone inherits into a nested component
- A component offers exactly the tones Figma designs for it

**Cons:**

- Each component writes out its tone mapping, so a renamed token means editing every component that uses it

#### Decision

Use **static colour, mapped in each component**, as #5711 decided. A component defines the tokens of its default tone as `--_` slots at its root, and each other tone, set with `data-tone`, overrides the slots, never the CSS properties that read them. Components use the same slot names, so a shared layer can be extracted later without changing what each component renders. A component does not use `data-color-appearance`. The roles and the token for each are listed in [`MIGRATING_TO_BETA_TOKENS.md`](../agent-instructions/MIGRATING_TO_BETA_TOKENS.md) § 4, and the colour scale and the semantic layer are decided in ADR-0016.

```css
.eds-button {
  --_bg-emphasis: var(--eds-background-interactive-accent-emphasis-default);
  --_text-emphasis: var(--eds-text-on-emphasis-accent);

  background-color: var(--_bg-emphasis);
  color: var(--_text-emphasis);

  &[data-tone='danger'] {
    --_bg-emphasis: var(--eds-background-interactive-danger-emphasis-default);
    --_text-emphasis: var(--eds-text-on-emphasis-danger);
  }
}
```

### 2. Data attributes inside, typed props for consumers

#### Options Considered

**Expose the data attributes.** Consumers set the `data-*` attributes on a component themselves.

**Pros:**

- Simple implementation, with no mapping from props to attributes
- Consumers have full control

**Cons:**

- Exposes how the component is built
- Consumers have to know the exact attribute names and values, which is easy to get wrong
- No type safety and no autocomplete

**Props that map to data attributes.** Components accept typed props and set the matching data attributes themselves.

**Pros:**

- A typed API with autocomplete
- How the component is built stays hidden from consumers
- The component validates the values and sets the defaults

**Cons:**

- A little more code in each component

#### Decision

Components use **data attributes inside** for their CSS and expose **typed props** to consumers. The component maps each prop to its data attribute. A variant, size or state is a data attribute, not a modifier class. CSS writes the attribute together with the component class, because several components share names such as `data-tone` and `data-size`, and a component never reuses the name of a global attribute, as Button once did with `data-color-appearance` (#5711).

```tsx
// Consumer uses props
<Button tone="danger" size="small">Delete</Button>

// Component maps them to data attributes
<button className="eds-button" data-tone="danger" data-size="small">
  Delete
</button>
```

**Exception: global attributes.** Two attributes are set once on an ancestor, usually the root element, and every component inside inherits them. They are not props:

- `data-color-scheme`: `light`, `dark` or `auto`, which follows the operating system ([ADR-0010](./0010-single-bundled-css-entry-for-eds-tokens-3.md))
- `data-density`: `compact`, `comfortable` (the default) or `relaxed` ([ADR-0027](./0027-token-variable-architecture-typography-roles.md) point 4)

```tsx
<html data-color-scheme="dark" data-density="comfortable">
```

The token bundle declares the semantic tokens again on every element with one of these attributes, so a section can also set its own scheme or density ([ADR-0013](./0013-attribute-scoped-custom-properties-not-light-dark.md), [ADR-0033](./0033-token-code-output-architecture-tokens-studio-typescript-export.md) point 6).

### 3. Flat props by default, compound components only for variable content

#### Options Considered

**Always compound components.** Every component exposes sub-components, such as `Card.Header`, `Card.Content` and `Card.Actions`.

**Pros:**

- Consumers can compose freely
- The structure is visible in the JSX

**Cons:**

- More API to learn and maintain
- Easy to use incorrectly, with parts nested wrongly or left out
- Accessibility is harder to enforce, because labels and descriptions have to be connected by hand

**Always flat props.** All configuration goes through props on a single component.

**Pros:**

- A simple API that is hard to misuse
- The component handles its own structure and accessibility

**Cons:**

- Does not work when the children are dynamic or defined by the consumer
- Complex components collect a long list of props

**Flat by default, compound when needed.** Flat props for components with a predictable structure, and the compound pattern for containers with content the consumer defines.

**Pros:**

- A simple API where possible, and flexibility where the content varies
- Matches how consumers think about the components

**Cons:**

- Needs a judgement about which pattern applies, which the guideline below makes repeatable

#### Decision

Use **flat props by default**. Use compound components only when the component is a **container for content the consumer defines**.

**Guideline:** a component with a **predictable structure**, the same parts every time with different values, uses flat props. A **container** where consumers decide the number, order or type of the children uses compound components.

```tsx
// Flat props: predictable structure
<TextField label="Name" helperMessage="Required" />
<Checkbox label="Accept terms" />

// Compound: a container for variable content
<Accordion>
  <Accordion.Item label="Section 1">
    <p>Any content here</p>
  </Accordion.Item>
  <Accordion.Item label="Section 2">
    <CustomComponent />
  </Accordion.Item>
</Accordion>
```

A component with flat props may use compound building blocks inside, as TextField composes Field, Field.Label and Input, but it does not expose them unless an advanced use needs them. [ADR-0026](./0026-open-state-and-trigger-pattern-for-eds-2-overlays.md) builds on this decision for the overlay components.

### 4. Distribution through the `/next` entry point during the beta

During the beta, components are imported from `@equinor/eds-core-react/next`, and their CSS is imported separately from `@equinor/eds-core-react/next/index.css`. [ADR-0025](./0025-batch-graduation-with-release-candidate.md) decides how they leave `/next`: in the release candidate the components move out of `/next` and the EDS 1 components are removed, and the last release candidate is released as `3.0.0`. The [EDS 2.0 Storybook documentation](../../packages/eds-core-react/stories/docs/EDS2.mdx) describes the steps for consumers.

### Consequences

- Good, because a component's colours can be compared with its Figma bindings by reading its CSS, with no appearance layer in between.
- Good, because colour scheme and density are set once on an ancestor and every component follows them.
- Good, because typed props hide the data attributes and give autocomplete and validation.
- Good, because flat props keep most components simple to use and hard to misuse, and compound components remain available for containers.
- Bad, because each component writes out its tone mapping, so a renamed token means editing every component that offers the tone.
- Bad, because the `/next` components that are not yet migrated under #5119 still use `data-color-appearance` and the 2.x colour roles, and follow this record only once they are migrated.
- Bad, because developers need to judge which pattern, flat or compound, applies to each component.

### Confirmation

- The inventory step in `MIGRATING_TO_BETA_TOKENS.md` § 2 maps every `--eds-*` reference in a component, and § 7 replaces `data-color-appearance` with `data-tone`. Code review checks that a migrated component has no 2.x colour names and no `data-color-appearance`, and that each tone overrides the `--_` slots, not the CSS properties.
- Flat props are the default, and the compound pattern needs a reason in the PR.

## Related

- Supersedes [ADR-0004](./0004-component-conventions-for-eds-2.md)
- [ADR-0016](./0016-colour-approach-for-eds-2.md) D1: static colour only, dynamic colour dropped
- [ADR-0010](./0010-single-bundled-css-entry-for-eds-tokens-3.md): the colour scheme, including `auto`
- [ADR-0027](./0027-token-variable-architecture-typography-roles.md) point 4: the density modes
- [ADR-0013](./0013-attribute-scoped-custom-properties-not-light-dark.md) and [ADR-0033](./0033-token-code-output-architecture-tokens-studio-typescript-export.md) point 6: the semantic tokens declared again on each attribute
- [ADR-0032](./0032-spacing-approach-for-eds-2-web.md): spacing, and `data-size` for size variants
- [ADR-0025](./0025-batch-graduation-with-release-candidate.md): leaving `/next` through a release candidate
- [ADR-0026](./0026-open-state-and-trigger-pattern-for-eds-2-overlays.md): the compound pattern for overlays
- [ADR-0002](./0002-use-vanilla-css-with-design-tokens-for-eds-2.md): vanilla CSS with design tokens
- [ADR-0005](./0005-use-aschild-slot-for-polymorphism.md): `asChild` and `Slot` for polymorphism
- [#5711](https://github.com/equinor/design-system/issues/5711): tones mapped per component, and local attributes that never reuse a global name; [#5119](https://github.com/equinor/design-system/issues/5119): the component migration
- [`MIGRATING_TO_BETA_TOKENS.md`](../agent-instructions/MIGRATING_TO_BETA_TOKENS.md) § 4 and § 7
