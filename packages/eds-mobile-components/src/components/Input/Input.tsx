import React, {
    ReactNode,
    forwardRef,
    useImperativeHandle,
    useRef,
    useState,
} from "react";
import {
    Platform,
    Pressable,
    TextInput,
    TextInputProps,
    View,
} from "react-native";
import type { TextInputRef } from "../../utils/nativeRefs";
import { useStyles } from "../../hooks/useStyles";
import { useToken } from "../../hooks/useToken";
import { Icon } from "../Icon";
import { Typography } from "../Typography";
import { inputTokenStyles } from "./inputStyle";

export type InputProps = {
    /**
     * A callback method invoked when the input component registers a change of text content.
     * @param contents A string representing the new text in the input field.
     */
    onChange?: (contents: string) => void;
    /**
     * A boolean value indicating whether or not the input component should span across multiple lines of text or wrapped to one line.
     * @default false
     */
    multiline?: boolean;
    /**
     * The text to display when the input component is empty.
     */
    placeholder?: string;
    /**
     * Prefix text displayed at the start of the input (e.g., "https://", "NOK", "€").
     */
    startText?: string;
    /**
     * Suffix text displayed at the end of the input (e.g., "EUR", "kg", ".com").
     */
    endText?: string;
    /**
     * An element displayed at the start of the input (e.g., an icon or button).
     */
    startAdornment?: ReactNode;
    /**
     * An element displayed at the end of the input (e.g., an icon or button).
     */
    endAdornment?: ReactNode;
    /**
     * Whether the input is in an invalid/error state. Not shown while the input is disabled or read only.
     * @default false
     */
    invalid?: boolean;
    /**
     * Whether to hide the built-in error icon shown when invalid is true.
     * @default false
     */
    hideErrorIcon?: boolean;
    /**
     * When true, the value cannot be edited but can be selected and copied.
     * Unlike disabled, the field remains interactive and is not visually dimmed.
     * Note: on iOS, text selection requires multiline mode, since single-line read-only
     * inputs are not selectable due to a platform constraint.
     * @default false
     */
    readOnly?: boolean;
    /**
     * When true, the input is fully non-interactive, with no editing, selection, or focus.
     * @default false
     */
    disabled?: boolean;
} & Omit<TextInputProps, "onChange" | "onChangeText" | "readOnly">;

export const Input: React.ForwardRefExoticComponent<
    React.PropsWithoutRef<InputProps> & React.RefAttributes<TextInputRef>
> = forwardRef<TextInputRef, InputProps>(
    (
        {
            startText,
            endText,
            startAdornment,
            endAdornment,
            placeholder,
            onChange,
            multiline = false,
            invalid = false,
            hideErrorIcon = false,
            readOnly = false,
            disabled = false,
            ...rest
        },
        ref
    ) => {
        const [isSelected, setIsSelected] = useState<boolean>(false);
        const [isPressed, setIsPressed] = useState<boolean>(false);
        const inputRef = useRef<TextInputRef>(null);
        useImperativeHandle(ref, () => inputRef.current!, []);

        const token = useToken();
        const styles = useStyles(inputTokenStyles, {
            isSelected,
            isPressed,
            invalid,
            readOnly,
            disabled,
        });
        const showErrorIcon =
            invalid && !hideErrorIcon && !disabled && !readOnly;

        const onFocus: TextInputProps["onFocus"] = (e) => {
            setIsSelected(true);
            rest.onFocus?.(e);
        };

        const onBlur: TextInputProps["onBlur"] = (e) => {
            setIsSelected(false);
            rest.onBlur?.(e);
        };

        const onPressIn: TextInputProps["onPressIn"] = (e) => {
            setIsPressed(true);
            rest.onPressIn?.(e);
        };

        const onPressOut: TextInputProps["onPressOut"] = (e) => {
            setIsPressed(false);
            rest.onPressOut?.(e);
        };

        return (
            // The whole field focuses the text, not only the line of text. It is
            // not an element of its own to screen readers, the TextInput is.
            <Pressable
                accessible={false}
                focusable={false}
                disabled={disabled}
                hitSlop={styles.hitSlop}
                onPress={() => inputRef.current?.focus()}
                onPressIn={() => setIsPressed(true)}
                onPressOut={() => setIsPressed(false)}
                style={styles.contentContainer}
            >
                {showErrorIcon && (
                    <Icon
                        name="alert-circle"
                        size={token.theme.spacing.md}
                        color={styles.errorIcon.color}
                    />
                )}
                {startText != null && (
                    <Typography size="xs" style={styles.adornmentText}>
                        {startText}
                    </Typography>
                )}
                {startAdornment}
                <View style={styles.textInputWrapper}>
                    <TextInput
                        {...rest}
                        ref={inputRef}
                        multiline={multiline}
                        editable={!disabled && !readOnly}
                        placeholder={placeholder}
                        onChangeText={onChange}
                        textAlignVertical="top"
                        placeholderTextColor={styles.placeholder.color}
                        onFocus={onFocus}
                        onBlur={onBlur}
                        onPressIn={onPressIn}
                        onPressOut={onPressOut}
                        accessibilityState={{
                            ...rest.accessibilityState,
                            disabled,
                        }}
                        style={[
                            styles.textInput,
                            Platform.OS === "web"
                                ? ({ outline: "none" } as Record<string, string>)
                                : {},
                            rest.style,
                        ]}
                    />
                </View>
                {endText != null && (
                    <Typography size="xs" style={styles.adornmentText}>
                        {endText}
                    </Typography>
                )}
                {endAdornment}
            </Pressable>
        );
    }
);

Input.displayName = "Input";
