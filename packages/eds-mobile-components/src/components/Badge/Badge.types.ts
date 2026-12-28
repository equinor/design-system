import { ViewProps } from "react-native";
import { IconName } from "../Icon";

/**
 * Semantic colour tone.
 * - `neutral`: Neutral grey tones (default)
 * - `accent`: Brand or action colour
 * - `success`: Positive or confirmation
 * - `info`: Informational
 * - `warning`: Caution or alerts
 * - `danger`: Destructive or error
 */
export type BadgeTone =
    | "neutral"
    | "accent"
    | "success"
    | "info"
    | "warning"
    | "danger";

/**
 * Visual weight.
 * - `low`: Light fill, or a light border (default)
 * - `medium`: Stronger fill, or a stronger border
 * - `high`: Strongest fill, or the strongest border
 */
export type BadgeEmphasis = "low" | "medium" | "high";

/**
 * Visual style.
 * - `solid`: Filled background (default)
 * - `outlined`: Border, with a lighter fill than solid at the same emphasis
 */
export type BadgeVariant = "solid" | "outlined";

export type BadgeProps = {
    /** The label text or number displayed inside the badge. */
    children: string | number;
    /**
     * Semantic colour tone.
     * @default 'neutral'
     */
    tone?: BadgeTone;
    /**
     * Visual weight of the badge.
     * @default 'low'
     */
    emphasis?: BadgeEmphasis;
    /**
     * Solid fill or outlined border.
     * @default 'solid'
     */
    variant?: BadgeVariant;
    /**
     * Name of an icon to show before the label. The icon is decorative and
     * hidden from screen readers, so the label has to carry the meaning.
     */
    leadingIcon?: IconName;
    /**
     * Name of an icon to show after the label. The icon is decorative and
     * hidden from screen readers, so the label has to carry the meaning.
     */
    trailingIcon?: IconName;
} & ViewProps;
