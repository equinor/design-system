import React from "react";
import { theme } from "@equinor/eds-tokens/next/ts/light-compact";
import { StyleProp, StyleSheet, Text, TextStyle, ViewStyle } from "react-native";
import type { TestInstance } from "test-renderer";
import { fireEvent, render, screen } from "test-utils";
import type { TextInputRef } from "../../utils/nativeRefs";
import { Input, type InputProps } from "./index";

// test-utils renders with the `light` scheme and the `compact` density.
const { background, border, cornerRadius, icon, spacing, text, typography } =
    theme;

const flattenStyle = (element: TestInstance) =>
    StyleSheet.flatten(element.props.style as StyleProp<ViewStyle & TextStyle>);

const getInput = () => screen.getByPlaceholderText("Type here");
const getField = () => getInput().parent!.parent!;

describe("Input", () => {
    it("calls onChange with the new text", async () => {
        const onChange = jest.fn();
        await render(<Input onChange={onChange} placeholder="Type here" />);
        await fireEvent.changeText(screen.getByPlaceholderText("Type here"), "hi");
        expect(onChange).toHaveBeenCalledWith("hi");
    });

    it("renders start and end text", async () => {
        await render(<Input startText="https://" endText=".com" />);
        expect(screen.getByText("https://")).toBeTruthy();
        expect(screen.getByText(".com")).toBeTruthy();
    });

    it("renders start and end adornments", async () => {
        await render(
            <Input
                startAdornment={<Text>start-adornment</Text>}
                endAdornment={<Text>end-adornment</Text>}
            />
        );
        expect(screen.getByText("start-adornment")).toBeTruthy();
        expect(screen.getByText("end-adornment")).toBeTruthy();
    });

    it("shows an error icon when invalid", async () => {
        await render(<Input invalid placeholder="Type here" />);
        expect(
            screen.getByTestId("icon-alert-circle")
        ).toBeTruthy();
    });

    it("hides the error icon when hideErrorIcon is true", async () => {
        await render(<Input invalid hideErrorIcon placeholder="Type here" />);
        expect(
            screen.queryByTestId("icon-alert-circle")
        ).toBeFalsy();
    });

    it("hides the error icon when disabled", async () => {
        await render(<Input invalid disabled placeholder="Type here" />);
        expect(
            screen.queryByTestId("icon-alert-circle")
        ).toBeFalsy();
    });

    it("disables editing and exposes disabled to assistive technology", async () => {
        await render(<Input disabled placeholder="Type here" />);
        const input = screen.getByPlaceholderText("Type here");
        expect(input).toHaveProp("editable", false);
        expect(input).toHaveProp("accessibilityState", { disabled: true });
    });

    it("disables editing but does not expose disabled when readOnly", async () => {
        // RNTL's toBeDisabled() treats any non-editable TextInput as disabled
        // regardless of accessibilityState, so it can't be used to assert this
        // distinction — check the actual prop the component controls instead.
        await render(<Input readOnly placeholder="Type here" />);
        const input = screen.getByPlaceholderText("Type here");
        expect(input).toHaveProp("editable", false);
        expect(input).toHaveProp("accessibilityState", { disabled: false });
    });

    it("merges a caller-supplied accessibilityState, with the component's own disabled value winning on conflict", async () => {
        await render(
            <Input
                accessibilityState={{ selected: true, disabled: true }}
                placeholder="Type here"
            />
        );
        expect(screen.getByPlaceholderText("Type here")).toHaveProp(
            "accessibilityState",
            { selected: true, disabled: false }
        );
    });

    it("calls the user-provided onFocus and onBlur handlers", async () => {
        const onFocus = jest.fn();
        const onBlur = jest.fn();
        await render(
            <Input
                onFocus={onFocus}
                onBlur={onBlur}
                placeholder="Type here"
            />
        );
        const input = screen.getByPlaceholderText("Type here");
        await fireEvent(input, "focus");
        expect(onFocus).toHaveBeenCalledTimes(1);
        await fireEvent(input, "blur");
        expect(onBlur).toHaveBeenCalledTimes(1);
    });

    it("hides the error icon when readOnly", async () => {
        await render(<Input invalid readOnly placeholder="Type here" />);
        expect(screen.queryByTestId("icon-alert-circle")).toBeFalsy();
    });

    it("forwards the ref to the TextInput", async () => {
        const ref = React.createRef<TextInputRef>();
        await render(<Input ref={ref} placeholder="Type here" />);
        expect(typeof ref.current?.focus).toBe("function");
    });

    describe("Pressing the field", () => {
        // React Native's TextInput mock shares one `focus` between tests, so
        // its earlier calls are cleared.
        const renderWithFocusSpy = async (props?: InputProps) => {
            const ref = React.createRef<TextInputRef>();
            await render(
                <Input
                    ref={ref}
                    endAdornment={<Text>icon</Text>}
                    placeholder="Type here"
                    {...props}
                />
            );
            return jest.spyOn(ref.current!, "focus").mockClear();
        };

        it("focuses the input when an adornment is pressed", async () => {
            const focus = await renderWithFocusSpy();
            await fireEvent.press(screen.getByText("icon"));
            expect(focus).toHaveBeenCalledTimes(1);
        });

        it("does not focus a disabled input", async () => {
            const focus = await renderWithFocusSpy({ disabled: true });
            await fireEvent.press(screen.getByText("icon"));
            expect(focus).not.toHaveBeenCalled();
        });

        it("leaves a press on a button inside the field to the button", async () => {
            const onPress = jest.fn();
            const focus = await renderWithFocusSpy({
                endAdornment: <Text onPress={onPress}>clear</Text>,
            });
            await fireEvent.press(screen.getByText("clear"));
            expect(onPress).toHaveBeenCalledTimes(1);
            expect(focus).not.toHaveBeenCalled();
        });

        it("is not a separate element for screen readers", async () => {
            await render(<Input placeholder="Type here" />);
            expect(getField()).toHaveProp("accessible", false);
        });
    });

    describe("Styling", () => {
        it("uses the token values at rest", async () => {
            await render(<Input placeholder="Type here" />);
            expect(flattenStyle(getField())).toMatchObject({
                backgroundColor: background.input,
                borderColor: border.interactive.neutral.muted.default,
                borderRadius: cornerRadius.rounded,
                gap: spacing.threeXs,
            });
            expect(flattenStyle(getInput())).toMatchObject({
                color: text.primary,
                fontSize: typography.label.md.fontSize,
            });
            expect(getInput()).toHaveProp(
                "placeholderTextColor",
                text.secondary
            );
        });

        it("keeps the border inside the padding", async () => {
            await render(<Input placeholder="Type here" />);
            const { padding, borderWidth } = flattenStyle(getField());
            expect(Number(padding) + Number(borderWidth)).toBe(spacing.xs);
        });

        it("shows the focus ring only while focused", async () => {
            await render(<Input placeholder="Type here" />);
            expect(flattenStyle(getField()).outlineWidth).toBeUndefined();
            await fireEvent(getInput(), "focus");
            expect(flattenStyle(getField())).toMatchObject({
                outlineColor: border.interactive.focus,
                borderColor: border.interactive.neutral.muted.hover,
            });
            await fireEvent(getInput(), "blur");
            expect(flattenStyle(getField()).outlineWidth).toBeUndefined();
        });

        it("uses the pressed border while pressed and calls the caller's handlers", async () => {
            const onPressIn = jest.fn();
            const onPressOut = jest.fn();
            await render(
                <Input
                    onPressIn={onPressIn}
                    onPressOut={onPressOut}
                    placeholder="Type here"
                />
            );
            await fireEvent(getInput(), "pressIn");
            expect(flattenStyle(getField()).borderColor).toBe(
                border.interactive.neutral.muted.pressed
            );
            await fireEvent(getInput(), "pressOut");
            expect(flattenStyle(getField()).borderColor).toBe(
                border.interactive.neutral.muted.default
            );
            expect(onPressIn).toHaveBeenCalledTimes(1);
            expect(onPressOut).toHaveBeenCalledTimes(1);
        });

        it("uses the danger colours when invalid", async () => {
            await render(<Input invalid placeholder="Type here" />);
            expect(flattenStyle(getField())).toMatchObject({
                backgroundColor: background.nonInteractive.danger.muted,
                borderColor: border.interactive.danger.muted.default,
            });
            const errorIcon = screen.getByTestId("icon-alert-circle");
            expect(errorIcon).toHaveProp("color", icon.onDefault.danger);
            expect(errorIcon).toHaveProp("size", spacing.md);
        });

        it.each([{ readOnly: true }, { disabled: true }])(
            "has no border and no error styling with %p",
            async (props) => {
                await render(
                    <Input invalid placeholder="Type here" {...props} />
                );
                expect(flattenStyle(getField())).toMatchObject({
                    backgroundColor: background.input,
                    borderColor: "transparent",
                });
            }
        );

        it("merges the caller's style with its own", async () => {
            await render(
                <Input placeholder="Type here" style={{ letterSpacing: 2 }} />
            );
            expect(flattenStyle(getInput())).toMatchObject({
                color: text.primary,
                letterSpacing: 2,
            });
        });

        it("uses the disabled text colour", async () => {
            await render(
                <Input disabled endText="kg" placeholder="Type here" />
            );
            expect(flattenStyle(getInput()).color).toBe(
                text.interactive.disabled
            );
            expect(flattenStyle(screen.getByText("kg")).color).toBe(
                text.interactive.disabled
            );
        });
    });

    describe("Touch area", () => {
        it("is 44 points high", async () => {
            await render(<Input placeholder="Type here" />);
            const height = typography.label.md.lineHeight + 2 * spacing.xs;
            const { top, bottom } = getField().props.hitSlop as {
                top: number;
                bottom: number;
            };
            expect(height + top + bottom).toBe(44);
        });
    });
});
