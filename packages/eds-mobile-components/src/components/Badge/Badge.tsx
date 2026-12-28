import React from "react";
import { View } from "react-native";
import { useStyles } from "../../hooks/useStyles";
import { EDSStyleSheet } from "../../styling";
import { Icon, IconName } from "../Icon";
import { Typography } from "../Typography";

import {
    BadgeEmphasis,
    BadgeProps,
    BadgeTone,
    BadgeVariant,
} from "./Badge.types";

type BadgeStyleProps = {
    tone: BadgeTone;
    emphasis: BadgeEmphasis;
    variant: BadgeVariant;
};

export const Badge = ({
    children,
    tone = "neutral",
    emphasis = "low",
    variant = "solid",
    leadingIcon,
    trailingIcon,
    ...rest
}: BadgeProps) => {
    const styles = useStyles(badgeThemeStyles, { tone, emphasis, variant });

    return (
        <View {...rest} style={[styles.container, rest.style]}>
            {leadingIcon && <BadgeIcon name={leadingIcon} size={styles.icon.fontSize} color={styles.icon.color} />}
            <Typography size="sm" weight="medium" numberOfLines={1} style={styles.label}>
                {children}
            </Typography>
            {trailingIcon && <BadgeIcon name={trailingIcon} size={styles.icon.fontSize} color={styles.icon.color} />}
        </View>
    );
};

// The icon is decorative: the label says what the badge means, so screen
// readers skip the icon glyph.
const BadgeIcon = ({ name, size, color }: { name: IconName; size: number; color: string }) => (
    <Icon
        name={name}
        size={size}
        color={color}
        accessible={false}
        importantForAccessibility="no"
        accessibilityElementsHidden
    />
);

const badgeThemeStyles = EDSStyleSheet.create(
    (token, { tone, emphasis, variant }: BadgeStyleProps) => {
        const { background, border, text, icon, spacing, cornerRadius } = token.theme;
        const fill = background.nonInteractive[tone];
        const stroke = border.nonInteractive[tone];

        // The fill, border, text and icon colour for each variant and emphasis, as
        // bound in Figma.
        const colours = {
            solid: {
                low: { backgroundColor: fill.muted, borderColor: stroke.muted, color: text.onMuted[tone], iconColor: icon.onMuted[tone] },
                medium: { backgroundColor: fill.default, borderColor: "transparent", color: text.onDefault[tone], iconColor: icon.onDefault[tone] },
                high: { backgroundColor: fill.emphasis, borderColor: "transparent", color: text.onEmphasis[tone], iconColor: icon.onEmphasis[tone] },
            },
            outlined: {
                low: { backgroundColor: "transparent", borderColor: stroke.muted, color: text.onDefault[tone], iconColor: icon.onDefault[tone] },
                medium: { backgroundColor: fill.muted, borderColor: stroke.default, color: text.onMuted[tone], iconColor: icon.onMuted[tone] },
                high: { backgroundColor: fill.default, borderColor: stroke.emphasis, color: text.onDefault[tone], iconColor: icon.onDefault[tone] },
            },
        }[variant][emphasis];

        // Figma draws the border inside the badge, so it adds no height. React
        // Native adds it to the size, so it comes off the vertical padding.
        // Every badge has a border, transparent where Figma has none, so all
        // variants are the same size.
        const borderWidth = token.geometry.border.borderWidth;

        return {
            container: {
                alignSelf: "flex-start",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: spacing.threeXs,
                borderRadius: cornerRadius.rounded,
                paddingHorizontal: spacing.twoXs,
                paddingVertical: spacing.fourXs - borderWidth,
                borderWidth,
                backgroundColor: colours.backgroundColor,
                borderColor: colours.borderColor,
            },
            label: {
                color: colours.color,
            },
            icon: {
                fontSize: spacing.sm,
                color: colours.iconColor,
            },
        };
    }
);
