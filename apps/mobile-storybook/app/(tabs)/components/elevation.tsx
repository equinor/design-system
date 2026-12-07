import { Section } from "@/components/Section";
import {
    EDSStyleSheet,
    Typography,
    useStyles,
    useToken,
} from "@equinor/eds-mobile-components";
import { ScrollView, View } from "react-native";
import type { StyleProp, ViewStyle } from "react-native";

type SampleProps = {
    label: string;
    style?: StyleProp<ViewStyle>;
};

function Sample({ label, style }: SampleProps) {
    const styles = useStyles(themeStyles);

    return (
        <View style={styles.sampleWrap}>
            <View style={[styles.sample, style]} />
            <Typography size="sm">{label}</Typography>
        </View>
    );
}

export default function ElevationScreen() {
    const styles = useStyles(themeStyles);
    const { theme } = useToken();

    return (
        <ScrollView contentInsetAdjustmentBehavior="automatic">
            <Section>
                <Typography>
                    Elevation lifts a surface above the page with a shadow.
                    There are two levels, low and high. Each is a boxShadow
                    string in the theme tokens (token.theme.elevation), and
                    React Native draws it as it is.
                </Typography>
            </Section>

            <Section title="Levels" />
            <View style={styles.row}>
                <Sample label="None" />
                <Sample
                    label="Low"
                    style={{ boxShadow: theme.elevation.low.boxShadow }}
                />
                <Sample
                    label="High"
                    style={{ boxShadow: theme.elevation.high.boxShadow }}
                />
            </View>

            <Section>
                <Typography size="sm" style={styles.note}>
                    The shadows are black with a low opacity, so they are hard
                    to see on a dark background.
                </Typography>
            </Section>
        </ScrollView>
    );
}

const themeStyles = EDSStyleSheet.create((token) => ({
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingHorizontal: token.spacing.spacing.inset.xl.horizontal,
    },
    sampleWrap: {
        alignItems: "center",
        gap: token.spacing.spacing.vertical.md,
    },
    sample: {
        width: 96,
        height: 96,
        borderRadius: token.geometry.border.elementBorderRadius,
        backgroundColor: token.colors.bg.neutral.surface,
    },
    note: {
        color: token.colors.text.neutral.subtle,
    },
}));
