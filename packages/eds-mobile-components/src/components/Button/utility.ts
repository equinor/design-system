import type { Insets } from "react-native";
import type { useToken } from "../../hooks/useToken";
import { ButtonTone, ButtonVariant } from "./types";

type Theme = ReturnType<typeof useToken>["theme"];

/**
 * Width of the secondary variant's border. The new tokens have no stroke
 * width, so the team agreed on a plain 1, as on web.
 */
export const STROKE_WIDTH = 1;

/**
 * The smallest touch target, in points. It is set in code and is not a token,
 * so it stays the same in every density.
 */
export const MIN_TOUCH_TARGET = 44;

/**
 * Colour of a label (`text`) or an icon (`icon`) on the button's own fill.
 * Primary sits on the emphasis fill, the others on the surface behind them.
 */
export const getForegroundColor = (
    theme: Theme,
    {
        tone,
        variant,
        disabled,
    }: { tone: ButtonTone; variant: ButtonVariant; disabled: boolean },
    kind: "text" | "icon"
): string => {
    if (disabled) {
        return theme[kind].interactive.disabled;
    }
    return variant === "primary"
        ? theme[kind].onEmphasis[tone]
        : theme[kind].onDefault[tone];
};

/**
 * Extra touch area that brings a button of the given size up to
 * `MIN_TOUCH_TARGET` on each axis. A button that is already large enough gets
 * none.
 */
export const getHitSlop = ({
    width,
    height,
}: {
    width: number;
    height: number;
}): Insets => {
    const horizontal = Math.max(0, (MIN_TOUCH_TARGET - width) / 2);
    const vertical = Math.max(0, (MIN_TOUCH_TARGET - height) / 2);
    return {
        top: vertical,
        bottom: vertical,
        left: horizontal,
        right: horizontal,
    };
};
