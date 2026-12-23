import {
    EDSStyleSheet,
    Typography,
    useStyles,
} from "@equinor/eds-mobile-components";
import { FC, PropsWithChildren } from "react";
import { StyleProp, View, ViewStyle } from "react-native";

export const Section: FC<PropsWithChildren<{ title?: string; style?: StyleProp<ViewStyle> }>> = ({
    title,
    children,
    style,
}) => {
    const styles = useStyles(tokenStyles);
    return (
        <View style={[styles.container, style]}>
            {title && (
                <Typography size="sm" style={styles.title}>
                    {title.toUpperCase()}
                </Typography>
            )}
            {children}
        </View>
    );
};

const tokenStyles = EDSStyleSheet.create((token) => ({
    container: {
        paddingTop: token.theme.spacing.xl,
        paddingBottom: token.theme.spacing.sm,
        paddingHorizontal: token.theme.spacing.xl,
        gap: token.theme.spacing.lg,
    },
    title: {
        color: token.theme.text.secondary,
    },
}));
