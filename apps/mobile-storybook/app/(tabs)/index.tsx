import { Typography, useToken } from "@equinor/eds-mobile-components";
import { Image, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function HomeScreen() {
    const { theme } = useToken();
    const { bottom: bottomInset } = useSafeAreaInsets();

    const styles = StyleSheet.create({
        container: {
            flex: 1,
            justifyContent: "center",
            alignItems: "center",
            paddingHorizontal: theme.spacing.threeXl,
            paddingTop: theme.spacing.threeXl,
            paddingBottom: bottomInset,
            gap: theme.spacing.lg,
        },
        logo: {
            width: 240,
            height: 240,
            resizeMode: "contain",
        },
    });

    return (
        <View style={styles.container}>
            <Typography.Header size="fourXl">
                EDS Mobile
            </Typography.Header>
            <Image
                source={require("../../assets/images/puzzle_illu.png")}
                style={styles.logo}
            />
            <Typography
                style={{
                    textAlign: "center",
                    color: theme.text.secondary,
                }}
            >
                Equinor Design System for React Native
            </Typography>
        </View>
    );
}
