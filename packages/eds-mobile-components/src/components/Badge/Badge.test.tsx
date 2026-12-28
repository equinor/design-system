import React from "react";
import { theme } from "@equinor/eds-tokens/next/ts/light-compact";
import { StyleProp, StyleSheet, TextStyle, ViewStyle } from "react-native";
import type { TestInstance } from "test-renderer";
import { render, screen } from "test-utils";
import { geometryToken } from "../../styling/tokens/geometryToken";
import { Badge } from "./index";

// test-utils renders with the `compact` density.
const { background, border, text, spacing, cornerRadius, typography } = theme;
const borderWidth = geometryToken.border.borderWidth;

const flattenStyle = (element: TestInstance) =>
    StyleSheet.flatten(element.props.style as StyleProp<ViewStyle>);

const flattenTextStyle = (element: TestInstance) =>
    StyleSheet.flatten(element.props.style as StyleProp<TextStyle>);

describe("Badge", () => {
    describe("Rendering", () => {
        it("renders string children", async () => {
            await render(<Badge>New</Badge>);
            expect(screen.getByText("New")).toBeTruthy();
        });

        it("renders numeric children", async () => {
            await render(<Badge>{3}</Badge>);
            expect(screen.getByText("3")).toBeTruthy();
        });

        it("truncates to a single line", async () => {
            await render(<Badge>99+</Badge>);
            expect(screen.getByText("99+")).toHaveProp("numberOfLines", 1);
        });

        it("uses the spacing, corner radius and label tokens", async () => {
            await render(<Badge testID="badge">Label</Badge>);
            expect(flattenStyle(screen.getByTestId("badge"))).toMatchObject({
                paddingHorizontal: spacing.twoXs,
                paddingVertical: spacing.fourXs - borderWidth,
                borderRadius: cornerRadius.rounded,
                borderWidth,
            });
            expect(flattenTextStyle(screen.getByText("Label"))).toMatchObject({
                fontSize: typography.label.sm.fontSize,
                lineHeight: typography.label.sm.lineHeight,
            });
        });

        it("has no minimum width", async () => {
            await render(<Badge testID="badge">1</Badge>);
            expect(flattenStyle(screen.getByTestId("badge"))?.minWidth).toBeUndefined();
        });
    });

    describe("Variants", () => {
        it.each([
            ["solid", "low", background.nonInteractive.danger.muted, border.nonInteractive.danger.muted, text.onMuted.danger],
            ["solid", "medium", background.nonInteractive.danger.default, "transparent", text.onDefault.danger],
            ["solid", "high", background.nonInteractive.danger.emphasis, "transparent", text.onEmphasis.danger],
            ["outlined", "low", "transparent", border.nonInteractive.danger.muted, text.onDefault.danger],
            ["outlined", "medium", background.nonInteractive.danger.muted, border.nonInteractive.danger.default, text.onMuted.danger],
            ["outlined", "high", background.nonInteractive.danger.default, border.nonInteractive.danger.emphasis, text.onDefault.danger],
        ] as const)(
            "%s %s uses the fill, border and text tokens from Figma",
            async (variant, emphasis, backgroundColor, borderColor, color) => {
                await render(
                    <Badge tone="danger" variant={variant} emphasis={emphasis} testID="badge">
                        Label
                    </Badge>
                );
                expect(flattenStyle(screen.getByTestId("badge"))).toMatchObject({
                    backgroundColor,
                    borderColor,
                });
                expect(flattenTextStyle(screen.getByText("Label"))?.color).toBe(color);
            }
        );

        it.each(["neutral", "accent", "success", "info", "warning", "danger"] as const)(
            "reads the %s tone",
            async (tone) => {
                await render(<Badge tone={tone} emphasis="medium" testID="badge">Label</Badge>);
                expect(flattenStyle(screen.getByTestId("badge"))?.backgroundColor).toBe(
                    background.nonInteractive[tone].default
                );
                expect(flattenTextStyle(screen.getByText("Label"))?.color).toBe(
                    text.onDefault[tone]
                );
            }
        );

        it("defaults to neutral, solid and low", async () => {
            await render(<Badge testID="badge">Label</Badge>);
            expect(flattenStyle(screen.getByTestId("badge"))?.backgroundColor).toBe(
                background.nonInteractive.neutral.muted
            );
        });
    });

    describe("Icons", () => {
        it("renders no icon by default", async () => {
            await render(<Badge>Label</Badge>);
            expect(screen.queryByTestId("icon-check", { includeHiddenElements: true })).toBeNull();
        });

        it("renders an icon before and after the label", async () => {
            await render(
                <Badge testID="badge" leadingIcon="check" trailingIcon="close">
                    Label
                </Badge>
            );
            const children = screen.getByTestId("badge").children as TestInstance[];
            expect(children.map((child) => (child.props.testID as string | undefined) ?? "label")).toEqual([
                "icon-check",
                "label",
                "icon-close",
            ]);
        });

        it("sets the gap between the icon and the label", async () => {
            await render(<Badge testID="badge" leadingIcon="check">Label</Badge>);
            expect(flattenStyle(screen.getByTestId("badge"))?.gap).toBe(spacing.threeXs);
        });

        it.each([
            ["solid", "low", theme.icon.onMuted.success],
            ["solid", "medium", theme.icon.onDefault.success],
            ["solid", "high", theme.icon.onEmphasis.success],
            ["outlined", "low", theme.icon.onDefault.success],
            ["outlined", "medium", theme.icon.onMuted.success],
            ["outlined", "high", theme.icon.onDefault.success],
        ] as const)(
            "%s %s sizes and colours the icon from the tokens in Figma",
            async (variant, emphasis, color) => {
                await render(
                    <Badge tone="success" variant={variant} emphasis={emphasis} leadingIcon="check">
                        Label
                    </Badge>
                );
                const icon = screen.getByTestId("icon-check", { includeHiddenElements: true });
                expect(icon).toHaveProp("size", spacing.sm);
                expect(icon).toHaveProp("color", color);
            }
        );

        it("hides the icon from screen readers", async () => {
            await render(<Badge leadingIcon="check">Label</Badge>);
            expect(screen.queryByTestId("icon-check")).toBeNull();
            const icon = screen.getByTestId("icon-check", { includeHiddenElements: true });
            expect(icon).toHaveProp("accessibilityElementsHidden", true);
            expect(icon).toHaveProp("importantForAccessibility", "no");
        });
    });

    describe("Style", () => {
        it("merges a caller-supplied style with the container style rather than replacing it", async () => {
            await render(
                <Badge variant="outlined" testID="badge" style={{ marginTop: 10 }}>
                    Label
                </Badge>
            );
            expect(flattenStyle(screen.getByTestId("badge"))).toMatchObject({
                marginTop: 10,
                borderColor: border.nonInteractive.neutral.muted,
                borderWidth,
            });
        });
    });

    describe("Accessibility", () => {
        it("passes an accessibilityLabel through to the container", async () => {
            await render(
                <Badge tone="success" accessibilityLabel="Status: Approved" testID="badge">
                    Approved
                </Badge>
            );
            expect(screen.getByLabelText("Status: Approved")).toBeTruthy();
        });
    });
});
