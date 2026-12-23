import { EDSStyleSheet, Icon, Typography, useStyles, useToken } from "@equinor/eds-mobile-components";
import edsPkg from "@equinor/eds-mobile-components/package.json";
import Constants from "expo-constants";
import { Linking, Pressable, ScrollView, StyleSheet, View } from "react-native";

const appVersion = Constants.expoConfig?.version ?? "—";
const libraryVersion = edsPkg.version;

const LINKS = [
    {
        label: "EDS documentation",
        url: "https://eds.equinor.com/",
    },
    {
        label: "EDS Storybook",
        url: "https://storybook.eds.equinor.com",
    },
    {
        label: "npm package",
        url: "https://www.npmjs.com/package/@equinor/eds-mobile-components",
    },
    {
        label: "GitHub repository",
        url: "https://github.com/equinor/design-system",
    },
];

export default function AboutScreen() {
    const styles = useStyles(themeStyles);
    const { theme } = useToken();

    return (
        <ScrollView
            style={styles.container}
            contentInsetAdjustmentBehavior="automatic"
        >
            <View style={styles.header}>
                <Typography.Header size="twoXl">
                    EDS Mobile
                </Typography.Header>
                <Typography.Header size="lg">
                    Equinor Design System for React Native
                </Typography.Header>
                <Typography.Body>
                    EDS Mobile brings the Equinor Design System to native iOS.
                    It gives teams a set of React Native components for building
                    consistent, accessible Equinor applications.
                </Typography.Body>
                <Typography.Body>
                    Explore the Components tab to see what&apos;s available,
                    switch themes using the controls at the top, and tap any
                    component to view its usage.
                </Typography.Body>
            </View>

            <View style={styles.groupLabel}>
                <Typography style={styles.subtleText}>Versions</Typography>
            </View>
            <View style={styles.group}>
                <View style={styles.rowInner}>
                    <Typography>App</Typography>
                    <Typography>{appVersion}</Typography>
                </View>
                <View style={styles.rowDivider} />
                <View style={styles.rowInner}>
                    <Typography>Library</Typography>
                    <Typography>v{libraryVersion}</Typography>
                </View>
            </View>

            <View style={styles.groupLabel}>
                <Typography style={styles.subtleText}>Resources</Typography>
            </View>
            <View style={styles.group}>
                {LINKS.map(({ label, url }, index) => (
                    <View key={url}>
                        {index > 0 && <View style={styles.rowDivider} />}
                        <Pressable
                            style={styles.rowInner}
                            onPress={() => Linking.openURL(url).catch(() => {})}
                        >
                            <Typography>{label}</Typography>
                            <Icon
                                name="chevron-right"
                                size={20}
                                color={theme.icon.secondary}
                            />
                        </Pressable>
                    </View>
                ))}
            </View>

            <View style={styles.footer}>
                <Typography style={styles.subtleText}>
                    @equinor/eds-mobile-components v{libraryVersion}
                </Typography>
            </View>
        </ScrollView>
    );
}

const themeStyles = EDSStyleSheet.create((token) => ({
    container: {
        flex: 1,
    },
    header: {
        paddingHorizontal: token.theme.spacing.xl,
        paddingVertical: token.theme.spacing.xl,
        gap: token.theme.spacing.md,
    },
    groupLabel: {
        paddingHorizontal: token.theme.spacing.xl,
        paddingTop: token.theme.spacing.lg,
        paddingBottom: token.theme.spacing.xs,
    },
    group: {
        marginHorizontal: token.theme.spacing.xl,
        borderRadius: token.theme.cornerRadius.rounded,
        overflow: "hidden",
        backgroundColor: token.theme.background.surface,
    },
    rowInner: {
        paddingHorizontal: token.theme.spacing.lg,
        paddingVertical: token.theme.spacing.md,
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
    },
    rowDivider: {
        height: StyleSheet.hairlineWidth,
        backgroundColor: token.theme.border.nonInteractive.neutral.muted,
        marginLeft: token.theme.spacing.lg,
    },
    footer: {
        paddingVertical: token.theme.spacing.xl,
        alignItems: "center",
    },
    subtleText: {
        color: token.theme.text.secondary,
    },
}));
