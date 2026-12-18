import React, { FC } from "react";
import { Pressable, View } from "react-native";
import { useStyles } from "../../hooks/useStyles";
import { EDSStyleSheet, mergePressableStyle } from "../../styling";
import { IconName } from "../Icon";
import { ButtonBackground } from "./ButtonBackground";
import { ButtonIcon } from "./ButtonIcon";
import { useMinimumHitSlop } from "./useMinimumHitSlop";
import { STROKE_WIDTH } from "./utility";
import {
    BaseButtonProps,
    ButtonSize,
    ButtonVariant,
} from "./types";

export type IconButtonProps = BaseButtonProps & {
    /**
     * Name of the icon.
     */
    name: IconName;
    /**
     * Boolean value indicating whether the button should be fully circular.
     * When false, the button is square with rounded corners.
     * @default false
     */
    round?: boolean;
};

export const IconButton: FC<IconButtonProps> = ({
    name,
    tone = "accent",
    size = "default",
    variant = "primary",
    round = false,
    disabled,
    ref,
    style,
    hitSlop,
    onLayout,
    ...pressableProps
}) => {
    const styles = useStyles(tokenStyles, { variant, size, round });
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
                    round={round}
                >
                    <View style={styles.iconContainer}>
                        <ButtonIcon
                            name={name}
                            tone={tone}
                            variant={variant}
                            size={size}
                            disabled={disabled ?? false}
                        />
                    </View>
                </ButtonBackground>
            )}
        </Pressable>
    );
};

IconButton.displayName = "Button.Icon";

type IconButtonStyleProps = {
    variant: ButtonVariant;
    size: ButtonSize;
    round: boolean;
};

const tokenStyles = EDSStyleSheet.create(
    (token, { variant, size, round }: IconButtonStyleProps) => {
        const { theme } = token;

        // The same padding on every side makes the button square, and as tall
        // as a button with a label. The secondary variant's border sits inside
        // the button, so the padding gives up its width.
        const border = variant === "secondary" ? STROKE_WIDTH : 0;
        const padding =
            (size === "small" ? theme.spacing.threeXs : theme.spacing.xs) -
            border;

        return {
            container: {
                borderRadius: round
                    ? theme.cornerRadius.pill
                    : theme.cornerRadius.rounded,
                overflow: "hidden",
            },
            iconContainer: {
                padding,
                justifyContent: "center",
                alignItems: "center",
            },
        };
    }
);
