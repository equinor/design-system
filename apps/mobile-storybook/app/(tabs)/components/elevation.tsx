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
    const { theme } = useToken();

    return (
        <View style={styles.sampleWrap}>
            <View
                style={[
                    styles.sample,
                    { backgroundColor: theme.background.surface },
                    style,
                ]}
            />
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
                    Elevation is a design token, not a component, so there is
                    nothing to import. It lifts a surface above the page with
                    a shadow. There are two levels, low and high. Read the
                    boxShadow string from token.theme.elevation and set it in
                    a View&apos;s style, and React Native draws it as it is.
                </Typography>
                <Typography>
                    Use it for UI that floats above the page. Low is for
                    tooltips, menus, popovers and snackbars, and high is for
                    dialogs, modals and drawers. For cards and banners on the
                    canvas, use a border instead.
                </Typography>
            </Section>

            <Section title="Levels" />
            {/* The new background tokens, so the shadows sit on the canvas and
                the surface colour they are designed for. */}
            <View
                style={[
                    styles.stage,
                    { backgroundColor: theme.background.canvas },
                ]}
            >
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
                    In dark mode the surface is darker than the canvas, so a
                    floating element stands out mainly by its fill. The shadow
                    adds only a faint halo.
                </Typography>
            </Section>
        </ScrollView>
    );
}

const themeStyles = EDSStyleSheet.create((token) => ({
    stage: {
        flexDirection: "row",
        justifyContent: "space-between",
        paddingHorizontal: token.spacing.spacing.inset.xl.horizontal,
        paddingVertical: token.spacing.spacing.vertical.xl,
    },
    sampleWrap: {
        alignItems: "center",
        gap: token.spacing.spacing.vertical.md,
    },
    sample: {
        width: 96,
        height: 96,
        borderRadius: token.geometry.border.elementBorderRadius,
    },
    note: {
        color: token.colors.text.neutral.subtle,
    },
}));
