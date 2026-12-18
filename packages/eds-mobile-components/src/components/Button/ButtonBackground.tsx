import React, { FC, PropsWithChildren, useEffect, useMemo } from "react";
import Animated, {
    cancelAnimation,
    interpolateColor,
    useAnimatedStyle,
    useSharedValue,
    withTiming,
} from "react-native-reanimated";
import { useToken } from "../../hooks/useToken";
import { ButtonTone, ButtonVariant } from "./types";
import { STROKE_WIDTH } from "./utility";

type ButtonBackgroundProps = {
    isPressed: boolean;
    tone: ButtonTone;
    variant: ButtonVariant;
    disabled: boolean;
    /**
     * Whether the corners are fully round. The border is drawn here, so it
     * needs the same radius as the container that clips it.
     */
    round?: boolean;
};

export const ButtonBackground: FC<PropsWithChildren<ButtonBackgroundProps>> = ({
    isPressed,
    tone,
    variant,
    disabled,
    round = false,
    children,
}) => {
    const animationValue = useSharedValue(0);
    useEffect(() => {
        cancelAnimation(animationValue);
        if (isPressed) {
            animationValue.value = 1;
            return;
        }
        // The duration tokens are not in the published tokens yet, so this is
        // the value of `duration.short`.
        animationValue.value = withTiming(0, { duration: 150 });
    }, [isPressed, animationValue]);

    const { theme } = useToken();
    const isFilled = variant === "primary";
    const hasBorder = variant === "secondary";

    const colors = useMemo(() => {
        const fill = theme.background.interactive[tone];
        const border = theme.border.interactive[tone].emphasis;
        const pressedBackground = isFilled
            ? fill.emphasis.pressed
            : fill.muted.pressed;

        if (__DEV__ && !isFilled) {
            console.assert(
                /^#[0-9a-fA-F]{6}$/.test(pressedBackground),
                `ButtonBackground: expected a 6-digit hex color for ghost/secondary transparent animation, got "${pressedBackground}". The "00" alpha suffix trick will produce an invalid color.`
            );
        }

        // Ghost and secondary rest on nothing. Appending "00" gives a
        // transparent version of the pressed colour, so interpolateColor
        // fades in LAB space without a hue shift. It only works when the
        // token is a 6-digit hex string (#rrggbb).
        const restBackground = isFilled
            ? disabled
                ? theme.background.interactive.disabled
                : fill.emphasis.default
            : `${pressedBackground}00`;

        return {
            background: { rest: restBackground, pressed: pressedBackground },
            border: {
                rest: disabled
                    ? theme.border.interactive.disabled
                    : border.default,
                pressed: disabled
                    ? theme.border.interactive.disabled
                    : border.pressed,
            },
        };
    }, [theme, disabled, tone, isFilled]);

    const animatedStyle = useAnimatedStyle(() => ({
        backgroundColor: interpolateColor(
            animationValue.value,
            [0, 1],
            [colors.background.rest, colors.background.pressed],
            "LAB"
        ),
        borderColor: interpolateColor(
            animationValue.value,
            [0, 1],
            [colors.border.rest, colors.border.pressed],
            "LAB"
        ),
    }));

    return (
        <Animated.View
            testID="button-background"
            style={[
                {
                    borderRadius: round
                        ? theme.cornerRadius.pill
                        : theme.cornerRadius.rounded,
                    borderWidth: hasBorder ? STROKE_WIDTH : 0,
                },
                animatedStyle,
            ]}
        >
            {children}
        </Animated.View>
    );
};
