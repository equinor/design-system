import { EDSStyleSheet, useStyles } from "@equinor/eds-mobile-components";
import { FC, PropsWithChildren } from "react";
import { StyleProp, View, ViewStyle } from "react-native";

export const Surface: FC<PropsWithChildren<{ style?: StyleProp<ViewStyle> }>> = ({ children, style }) => {
    const styles = useStyles(tokenStyles);
    return <View style={[styles.container, style]}>{children}</View>;
};

const tokenStyles = EDSStyleSheet.create((token) => ({
    container: {
        backgroundColor: token.theme.background.surface,
        marginHorizontal: token.theme.spacing.xl,
        padding: token.theme.spacing.lg,
        gap: token.theme.spacing.md,
        borderRadius: token.theme.cornerRadius.rounded,
    },
}));
