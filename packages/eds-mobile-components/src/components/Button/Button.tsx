import React, { FC } from "react";
import { Pressable, View } from "react-native";
import { useStyles } from "../../hooks/useStyles";
import { EDSStyleSheet, mergePressableStyle } from "../../styling";
import { IconName } from "../Icon";
import { Typography } from "../Typography";
import { ButtonBackground } from "./ButtonBackground";
import { ButtonIcon } from "./ButtonIcon";
import {
    BaseButtonProps,
    ButtonSize,
    ButtonTone,
    ButtonVariant,
} from "./types";
import { useMinimumHitSlop } from "./useMinimumHitSlop";
import { getForegroundColor, STROKE_WIDTH } from "./utility";

export type ButtonProps = BaseButtonProps & {
    /**
     * Label text of the button.
     */
    label: string;
    /**
     * Name of the leading icon to display alongside the button label.
     */
    leadingIcon?: IconName;
    /**
     * Name of the trailing icon to display alongside the button label.
     */
    trailingIcon?: IconName;
};

export const Button: FC<ButtonProps> = ({
    label,
    tone = "accent",
    size = "default",
    variant = "primary",
    leadingIcon,
    trailingIcon,
    ref,
    disabled = false,
    style,
    hitSlop,
    onLayout,
    ...pressableProps
}) => {
    const styles = useStyles(tokenStyles, {
        variant,
        tone,
        size,
        disabled: disabled ?? false,
    });
    const minimum = useMinimumHitSlop(onLayout);

    return (
        <Pressable
            ref={ref}
            accessibilityRole={"button"}
            disabled={disabled}
            hitSlop={hitSlop ?? minimum.hitSlop}
            onLayout={minimum.handleLayout}
            {...pressableProps}
            style={mergePressableStyle(styles.container, style)}
            accessibilityState={{
                ...pressableProps.accessibilityState,
                disabled: disabled ?? false,
            }}
        >
            {(pressedEvent) => (
                <ButtonBackground
                    isPressed={pressedEvent.pressed}
                    tone={tone}
                    variant={variant}
                    disabled={disabled ?? false}
                >
                    <View style={styles.content}>
                        {leadingIcon && (
                            <ButtonIcon
                                name={leadingIcon}
                                tone={tone}
                                variant={variant}
                                size={size}
                                disabled={disabled ?? false}
                            />
                        )}
                        <Typography
                            weight="medium"
                            size={size === "small" ? "sm" : "md"}
                            style={styles.text}
                        >
                            {label}
                        </Typography>
                        {trailingIcon && (
                            <ButtonIcon
                                name={trailingIcon}
                                tone={tone}
                                variant={variant}
                                size={size}
                                disabled={disabled ?? false}
                            />
                        )}
                    </View>
                </ButtonBackground>
            )}
        </Pressable>
    );
};

type ButtonStylesProps = {
    tone: ButtonTone;
    variant: ButtonVariant;
    size: ButtonSize;
    disabled: boolean;
};

const tokenStyles = EDSStyleSheet.create(
    (token, { variant, tone, size, disabled }: ButtonStylesProps) => {
        const { theme } = token;
        const isSmall = size === "small";

        // The secondary variant's border sits inside the button, so the
        // padding gives up the width of the border and the height stays the
        // same as the other variants.
        const border = variant === "secondary" ? STROKE_WIDTH : 0;
        const paddingBlock = isSmall
            ? theme.spacing.threeXs
            : theme.spacing.xs;
        const paddingInline = isSmall ? theme.spacing.xs : theme.spacing.sm;

        return {
            container: {
                borderRadius: theme.cornerRadius.rounded,
                overflow: "hidden",
            },
            content: {
                paddingVertical: paddingBlock - border,
                paddingHorizontal: paddingInline - border,
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: theme.spacing.xs,
            },
            text: {
                color: getForegroundColor(
                    theme,
                    { tone, variant, disabled },
                    "text"
                ),
            },
        };
    }
);
