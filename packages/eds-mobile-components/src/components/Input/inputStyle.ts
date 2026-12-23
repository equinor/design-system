import { EDSStyleSheet } from "../../styling";
import { MIN_TOUCH_TARGET } from "../../utils/touchTarget";
import { InputProps } from "./Input";

type InputStyleProps = Pick<InputProps, "readOnly" | "invalid" | "disabled"> & {
    isSelected: boolean;
    isPressed?: boolean;
};

/**
 * Width of the border and of the focus ring. The new tokens have no stroke
 * width, so the team agreed on a plain 1, as on web.
 */
const STROKE_WIDTH = 1;

export const inputTokenStyles = EDSStyleSheet.create(
    (token, props: InputStyleProps) => {
        const { isSelected, isPressed, invalid, readOnly, disabled } = props;
        const { theme } = token;

        // A field that cannot be edited has no error styling, as on web.
        const isDanger = invalid && !disabled && !readOnly;
        const border =
            theme.border.interactive[isDanger ? "danger" : "neutral"].muted;

        const borderColor = (() => {
            if (disabled || readOnly) return "transparent";
            if (isPressed) return border.pressed;
            return isSelected ? border.hover : border.default;
        })();

        const secondaryTextColor = disabled
            ? theme.text.interactive.disabled
            : theme.text.secondary;

        const label = theme.typography.label.md;
        const height = label.lineHeight + 2 * theme.spacing.xs;
        const verticalHitSlop = Math.max(0, (MIN_TOUCH_TARGET - height) / 2);

        return {
            contentContainer: {
                backgroundColor: isDanger
                    ? theme.background.nonInteractive.danger.muted
                    : theme.background.input,
                flexDirection: "row",
                alignItems: "center",
                borderWidth: STROKE_WIDTH,
                borderColor,
                borderRadius: theme.cornerRadius.rounded,
                // The border sits inside the field, so the padding gives up
                // its width.
                padding: theme.spacing.xs - STROKE_WIDTH,
                gap: theme.spacing.threeXs,
                // The focus ring, with a gap of the same width inside it
                ...(isSelected &&
                    !disabled && {
                        outlineColor: theme.border.interactive.focus,
                        outlineOffset: STROKE_WIDTH,
                        outlineStyle: "solid" as const,
                        outlineWidth: STROKE_WIDTH,
                    }),
            },
            hitSlop: {
                top: verticalHitSlop,
                bottom: verticalHitSlop,
            },
            textInput: {
                flex: 1,
                color: disabled
                    ? theme.text.interactive.disabled
                    : theme.text.primary,
                fontFamily: theme.fontFamily.ui,
                fontSize: label.fontSize,
                fontWeight: theme.fontWeight.normal,
                // lineHeight intentionally omitted — explicit lineHeight on RN TextInput causes cursor offset issues
                padding: 0,
            },
            placeholder: {
                color: secondaryTextColor,
            },
            adornmentText: {
                color: secondaryTextColor,
            },
            errorIcon: {
                color: theme.icon.onDefault.danger,
            },
            textInputWrapper: {
                flex: 1,
                // The TextInput has no line height of its own, so the wrapper
                // holds the height of one line.
                minHeight: label.lineHeight,
                justifyContent: "center",
                pointerEvents: disabled ? "none" : "auto",
            },
        };
    }
);
