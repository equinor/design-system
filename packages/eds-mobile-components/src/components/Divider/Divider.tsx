import React from "react";
import { View, ViewProps } from "react-native";
import { useStyles } from "../../hooks/useStyles";
import { EDSStyleSheet } from "../../styling";

export type DividerProps = ViewProps;

/**
 * Height of the line. The new tokens have no stroke width, so the team agreed
 * on a plain 1, as on web.
 */
const STROKE_WIDTH = 1;

export const Divider = ({ style, ...rest }: DividerProps) => {
    const styles = useStyles(themeStyles);
    return (
        <View
            {...rest}
            style={[styles.divider, style]}
            accessible={false}
        />
    );
};

const themeStyles = EDSStyleSheet.create((token) => ({
    divider: {
        height: STROKE_WIDTH,
        backgroundColor: token.theme.border.nonInteractive.neutral.muted,
        alignSelf: "stretch",
    },
}));
