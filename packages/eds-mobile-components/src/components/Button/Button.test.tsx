import React from "react";
import { theme } from "@equinor/eds-tokens/next/ts/light-compact";
import { StyleProp, StyleSheet, TextStyle, ViewStyle } from "react-native";
import { getAnimatedStyle } from "react-native-reanimated";
import type { TestInstance } from "test-renderer";
import { fireEvent, render, screen, waitFor } from "test-utils";
import { ButtonBackground } from "./ButtonBackground";
import { Button } from "./index";

// test-utils renders with the `light` scheme and the `compact` density.
const { background, border, cornerRadius, icon, spacing, text, typography } =
    theme;

// The background colours are animated and arrive as rgba strings with a little
// rounding from the LAB blend, so compare them as rounded hex plus alpha.
const parseColor = (value: unknown) => {
    const [r, g, b, a = 1] = String(value).match(/[\d.]+/g)!.map(Number);
    const hex = [r, g, b]
        .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
        .join("");
    return { hex: `#${hex}`, alpha: a };
};

const flattenStyle = (element: TestInstance) =>
    StyleSheet.flatten(element.props.style as StyleProp<ViewStyle & TextStyle>);

describe("Button", () => {
    it("renders the label", async () => {
        await render(<Button label="Save" />);
        expect(screen.getByText("Save")).toBeTruthy();
    });

    it("calls onPress when pressed", async () => {
        const onPress = jest.fn();
        await render(<Button label="Save" onPress={onPress} />);
        await fireEvent.press(screen.getByRole("button"));
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it("does not call onPress when disabled", async () => {
        const onPress = jest.fn();
        await render(<Button label="Save" onPress={onPress} disabled />);
        await fireEvent.press(screen.getByRole("button"));
        expect(onPress).not.toHaveBeenCalled();
    });

    it("exposes disabled state to assistive technology", async () => {
        await render(<Button label="Save" disabled />);
        expect(screen.getByRole("button")).toBeDisabled();
    });

    it("merges a caller-supplied accessibilityState, with the component's own disabled value winning on conflict", async () => {
        await render(
            <Button
                label="Save"
                accessibilityState={{ selected: true, disabled: true }}
            />
        );
        expect(screen.getByRole("button")).toHaveProp("accessibilityState", {
            selected: true,
            disabled: false,
        });
    });

    it("renders a leading and trailing icon when provided", async () => {
        await render(
            <Button
                label="Save"
                leadingIcon="content-save"
                trailingIcon="chevron-right"
            />
        );
        expect(screen.getByTestId("icon-content-save")).toBeTruthy();
        expect(screen.getByTestId("icon-chevron-right")).toBeTruthy();
    });

    it("sets the label in the label.md tokens in the default size and label.sm in the small size", async () => {
        await render(<Button label="Save" />);
        expect(flattenStyle(screen.getByText("Save"))).toMatchObject({
            fontSize: typography.label.md.fontSize,
            lineHeight: typography.label.md.lineHeight,
        });

        await render(<Button label="Cancel" size="small" />);
        expect(flattenStyle(screen.getByText("Cancel"))).toMatchObject({
            fontSize: typography.label.sm.fontSize,
            lineHeight: typography.label.sm.lineHeight,
        });
    });

    it("does not compensate for trimmed text around the label", async () => {
        await render(<Button label="Save" />);
        const label = flattenStyle(screen.getByText("Save"));
        expect(label?.margin).toBeUndefined();
        expect(label?.marginVertical).toBeUndefined();
        expect(label?.paddingVertical).toBeUndefined();
    });

    it("uses the on-emphasis text colour of its tone on the primary variant", async () => {
        await render(<Button label="Save" tone="accent" />);
        expect(flattenStyle(screen.getByText("Save"))?.color).toBe(
            text.onEmphasis.accent
        );

        await render(<Button label="Delete" tone="danger" />);
        expect(flattenStyle(screen.getByText("Delete"))?.color).toBe(
            text.onEmphasis.danger
        );
    });

    it("uses the on-default text colour of its tone on the secondary and ghost variants", async () => {
        await render(<Button label="Save" variant="secondary" />);
        expect(flattenStyle(screen.getByText("Save"))?.color).toBe(
            text.onDefault.accent
        );

        await render(<Button label="Cancel" variant="ghost" tone="neutral" />);
        expect(flattenStyle(screen.getByText("Cancel"))?.color).toBe(
            text.onDefault.neutral
        );
    });

    it("uses the disabled text and icon colours when disabled", async () => {
        await render(
            <Button label="Save" leadingIcon="content-save" disabled />
        );
        expect(flattenStyle(screen.getByText("Save"))?.color).toBe(
            text.interactive.disabled
        );
        expect(screen.getByTestId("icon-content-save")).toHaveProp(
            "color",
            icon.interactive.disabled
        );
    });

    it("sizes the icon with spacing.lg, or spacing.md when small", async () => {
        await render(
            <Button label="Save" size="default" leadingIcon="content-save" />
        );
        expect(screen.getByTestId("icon-content-save")).toHaveProp(
            "size",
            spacing.lg
        );

        await render(
            <Button label="Save" size="small" leadingIcon="content-save" />
        );
        expect(screen.getByTestId("icon-content-save")).toHaveProp(
            "size",
            spacing.md
        );
    });

    it("colours the icon like the label", async () => {
        await render(
            <Button label="Save" variant="ghost" leadingIcon="content-save" />
        );
        expect(screen.getByTestId("icon-content-save")).toHaveProp(
            "color",
            icon.onDefault.accent
        );
    });

    it("rounds the corners with cornerRadius.rounded", async () => {
        await render(<Button label="Save" />);
        expect(flattenStyle(screen.getByRole("button"))?.borderRadius).toBe(
            cornerRadius.rounded
        );
    });

    it("gives the secondary variant a one point border, unlike the other variants", async () => {
        await render(<Button label="Save" />);
        expect(
            flattenStyle(screen.getByTestId("button-background"))?.borderWidth
        ).toBe(0);

        await render(<Button label="Save" variant="secondary" />);
        expect(
            flattenStyle(screen.getByTestId("button-background"))?.borderWidth
        ).toBe(1);
    });

    it("merges a caller-supplied style with the container style rather than replacing it", async () => {
        // The reported repro: a style prop landed in pressableProps and was
        // spread over the explicit style={styles.container}, so the secondary
        // variant's border disappeared the moment any style was passed.
        await render(
            <Button
                label="Save"
                variant="secondary"
                style={{ minWidth: 200 }}
            />
        );

        const style = flattenStyle(screen.getByRole("button"));
        expect(style?.minWidth).toBe(200);
        expect(style?.borderRadius).toBe(cornerRadius.rounded);
        expect(style?.overflow).toBe("hidden");
    });

    it("lets a caller-supplied style win on a property the container also sets", async () => {
        await render(<Button label="Save" style={{ borderRadius: 3 }} />);
        expect(flattenStyle(screen.getByRole("button"))?.borderRadius).toBe(3);
    });

    it("supports the function form of style, which receives press state", async () => {
        await render(
            <Button
                label="Save"
                variant="secondary"
                style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
            />
        );

        const style = flattenStyle(screen.getByRole("button"));
        expect(style?.opacity).toBe(1);
        expect(style?.overflow).toBe("hidden");
    });
});

describe("Button.Icon", () => {
    it("renders the given icon", async () => {
        await render(<Button.Icon name="close" accessibilityLabel="Close" />);
        expect(screen.getByTestId("icon-close")).toBeTruthy();
    });

    it("calls onPress when pressed", async () => {
        const onPress = jest.fn();
        await render(
            <Button.Icon
                name="close"
                accessibilityLabel="Close"
                onPress={onPress}
            />
        );
        await fireEvent.press(screen.getByRole("button"));
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it("does not call onPress when disabled", async () => {
        const onPress = jest.fn();
        await render(
            <Button.Icon
                name="close"
                accessibilityLabel="Close"
                onPress={onPress}
                disabled
            />
        );
        await fireEvent.press(screen.getByRole("button"));
        expect(onPress).not.toHaveBeenCalled();
    });

    it("merges a caller-supplied accessibilityState, with the component's own disabled value winning on conflict", async () => {
        // This is the exact case that caught IconButton's original bug: the
        // explicit accessibilityState prop was placed before {...pressableProps}
        // in JSX, so a caller-supplied accessibilityState (which lands in
        // pressableProps, since it isn't destructured out) silently replaced
        // the whole computed accessibilityState object, disabled key included.
        await render(
            <Button.Icon
                name="close"
                accessibilityLabel="Close"
                accessibilityState={{ selected: true, disabled: true }}
            />
        );
        expect(screen.getByRole("button")).toHaveProp("accessibilityState", {
            selected: true,
            disabled: false,
        });
    });

    it("merges a caller-supplied style with the container style rather than replacing it", async () => {
        await render(
            <Button.Icon
                name="close"
                accessibilityLabel="Close"
                variant="secondary"
                style={{ minWidth: 200 }}
            />
        );

        const style = flattenStyle(screen.getByRole("button"));
        expect(style?.minWidth).toBe(200);
        expect(style?.overflow).toBe("hidden");
    });

    it("supports the function form of style, which receives press state", async () => {
        await render(
            <Button.Icon
                name="close"
                accessibilityLabel="Close"
                variant="secondary"
                style={({ pressed }) => ({ opacity: pressed ? 0.5 : 1 })}
            />
        );

        const style = flattenStyle(screen.getByRole("button"));
        expect(style?.opacity).toBe(1);
        expect(style?.overflow).toBe("hidden");
    });
});

describe("Button.Icon tokens", () => {
    it("is round with cornerRadius.pill when round", async () => {
        await render(
            <Button.Icon name="close" accessibilityLabel="Close" round />
        );
        expect(flattenStyle(screen.getByRole("button"))?.borderRadius).toBe(
            cornerRadius.pill
        );
    });

    it("sizes the icon with spacing.lg, or spacing.md when small", async () => {
        await render(<Button.Icon name="close" accessibilityLabel="Close" />);
        expect(screen.getByTestId("icon-close")).toHaveProp("size", spacing.lg);

        await render(
            <Button.Icon name="close" accessibilityLabel="Close" size="small" />
        );
        expect(screen.getByTestId("icon-close")).toHaveProp("size", spacing.md);
    });
});

describe("Button touch target", () => {
    const layout = (width: number, height: number) => ({
        nativeEvent: { layout: { x: 0, y: 0, width, height } },
    });

    it("adds hit slop up to 44 by 44 once a smaller button has been measured", async () => {
        await render(<Button label="Save" />);
        await fireEvent(screen.getByRole("button"), "layout", layout(60, 36));
        expect(screen.getByRole("button")).toHaveProp("hitSlop", {
            top: 4,
            bottom: 4,
            left: 0,
            right: 0,
        });
    });

    it("adds none to a button that is already large enough", async () => {
        await render(<Button label="Save" />);
        await fireEvent(screen.getByRole("button"), "layout", layout(120, 48));
        expect(screen.getByRole("button")).toHaveProp("hitSlop", {
            top: 0,
            bottom: 0,
            left: 0,
            right: 0,
        });
    });

    it("lets a caller-supplied hitSlop win", async () => {
        await render(<Button label="Save" hitSlop={2} />);
        await fireEvent(screen.getByRole("button"), "layout", layout(60, 24));
        expect(screen.getByRole("button")).toHaveProp("hitSlop", 2);
    });

    it("still calls a caller-supplied onLayout", async () => {
        const onLayout = jest.fn();
        await render(<Button label="Save" onLayout={onLayout} />);
        await fireEvent(screen.getByRole("button"), "layout", layout(60, 36));
        expect(onLayout).toHaveBeenCalledTimes(1);
    });
});

describe("Button background tokens", () => {
    const backgroundStyle = () =>
        flattenStyle(screen.getByTestId("button-background"));

    it.each([
        ["accent", background.interactive.accent.emphasis.default],
        ["neutral", background.interactive.neutral.emphasis.default],
        ["danger", background.interactive.danger.emphasis.default],
    ] as const)("fills a primary %s button with its emphasis fill", async (tone, expected) => {
        await render(<Button label="Save" tone={tone} />);
        expect(parseColor(backgroundStyle()?.backgroundColor)).toEqual({
            hex: expected,
            alpha: 1,
        });
    });

    it("fills a disabled primary button with the disabled fill", async () => {
        await render(<Button label="Save" disabled />);
        expect(parseColor(backgroundStyle()?.backgroundColor).hex).toBe(
            background.interactive.disabled
        );
    });

    it.each(["secondary", "ghost"] as const)(
        "leaves a %s button transparent at rest",
        async (variant) => {
            await render(<Button label="Save" variant={variant} />);
            expect(parseColor(backgroundStyle()?.backgroundColor).alpha).toBe(
                0
            );
        }
    );

    it("draws the secondary border in the emphasis border colour of its tone", async () => {
        await render(<Button label="Save" variant="secondary" tone="neutral" />);
        expect(parseColor(backgroundStyle()?.borderColor).hex).toBe(
            border.interactive.neutral.emphasis.default
        );
    });

    it("draws a disabled secondary border in the disabled border colour", async () => {
        await render(<Button label="Save" variant="secondary" disabled />);
        expect(parseColor(backgroundStyle()?.borderColor).hex).toBe(
            border.interactive.disabled
        );
    });

    // The animated values do not reach the `style` prop in a test, so they are
    // read with Reanimated's own helper.
    const pressedStyle = () =>
        getAnimatedStyle(
            screen.getByTestId("button-background")
        ) as ViewStyle;

    // Rendered on its own, because `isPressed` comes from the Pressable's own
    // state and a test cannot hold a press.
    it.each([
        ["primary", background.interactive.accent.emphasis.pressed],
        ["secondary", background.interactive.accent.muted.pressed],
        ["ghost", background.interactive.accent.muted.pressed],
    ] as const)("fills a pressed %s button with its pressed fill", async (variant, expected) => {
        await render(
            <ButtonBackground
                isPressed
                tone="accent"
                variant={variant}
                disabled={false}
            />
        );
        await waitFor(() =>
            expect(parseColor(pressedStyle().backgroundColor)).toEqual({
                hex: expected,
                alpha: 1,
            })
        );
    });

    it("draws a pressed secondary border in the pressed border colour", async () => {
        await render(
            <ButtonBackground
                isPressed
                tone="accent"
                variant="secondary"
                disabled={false}
            />
        );
        await waitFor(() =>
            expect(parseColor(pressedStyle().borderColor).hex).toBe(
                border.interactive.accent.emphasis.pressed
            )
        );
    });
});
