import { Section } from "@/components/Section";
import { Surface } from "@/components/Surface";
import {
    EDSStyleSheet,
    Icon,
    Typography,
    useStyles,
    useToken,
} from "@equinor/eds-mobile-components";
import { ScrollView, View } from "react-native";

const sizes = [
    { key: "md", label: "md" },
    { key: "lg", label: "lg" },
    { key: "xl", label: "xl (default)" },
    { key: "twoXl", label: "2xl" },
    { key: "threeXl", label: "3xl" },
] as const;

const tones = ["accent", "info", "success", "warning", "danger"] as const;

export default function IconScreen() {
    const styles = useStyles(themeStyles);
    const { theme } = useToken();

    return (
        <ScrollView contentInsetAdjustmentBehavior="automatic">
            <Section>
                <Typography.Body>
                    Icons come from the Material Community Icons set. EDS sets
                    their size and colour, so they change with the density and
                    the colour scheme you pick in settings.
                </Typography.Body>
            </Section>

            <Section title="Default">
                <Typography.Body>
                    An icon with no size or colour set looks like this. It is
                    24 points in comfortable, 20 in compact and 28 in relaxed.
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.row}>
                    <Icon name="home" />
                    <Icon name="account" />
                    <Icon name="cog" />
                    <Icon name="bell" />
                </View>
            </Surface>

            <Section title="Sizes">
                <Typography.Body>
                    To make an icon smaller or larger, pick another step from
                    the EDS spacing scale. Every step changes with the density,
                    so the icon stays in proportion to the text around it.
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.row}>
                    {sizes.map(({ key, label }) => (
                        <View key={key} style={styles.item}>
                            <Icon name="home" size={theme.spacing[key]} />
                            <Typography size="sm">{label}</Typography>
                        </View>
                    ))}
                </View>
            </Surface>

            <Section title="Colours">
                <Typography.Body>
                    Neutral icons come in three shades. Use primary for most
                    icons and secondary for less important ones. Tertiary is too
                    faint to read easily, so keep it for disabled controls.
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.row}>
                    {(["primary", "secondary", "tertiary"] as const).map(
                        (level) => (
                            <View key={level} style={styles.item}>
                                <Icon
                                    name="check-circle"
                                    color={theme.icon[level]}
                                />
                                <Typography size="sm">{level}</Typography>
                            </View>
                        )
                    )}
                </View>
            </Surface>

            <Section title="Tones">
                <Typography.Body>
                    To show what an icon means, use a tone colour, such as red
                    for danger or green for success.
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.row}>
                    {tones.map((tone) => (
                        <View key={tone} style={styles.item}>
                            <Icon
                                name="information"
                                color={theme.icon.onDefault[tone]}
                            />
                            <Typography size="sm">{tone}</Typography>
                        </View>
                    ))}
                </View>
            </Surface>

            <Section title="Screen readers">
                <Typography.Body>
                    Give an icon that stands alone a label, so VoiceOver can
                    tell people who cannot see it what it means. When an icon
                    sits next to text that says the same thing, tell VoiceOver
                    to skip it, so the meaning is not read twice. The icon
                    still shows on screen.
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.row}>
                    <View style={styles.item}>
                        <Icon
                            name="alert-circle"
                            accessibilityLabel="Warning"
                        />
                        <Typography size="sm">Read as “Warning”</Typography>
                    </View>
                    <View style={styles.item}>
                        <View style={styles.inline}>
                            <Icon
                                name="alert-circle"
                                accessibilityElementsHidden
                            />
                            <Typography>Warning</Typography>
                        </View>
                        <Typography size="sm">Skipped by VoiceOver</Typography>
                    </View>
                </View>
            </Surface>
        </ScrollView>
    );
}

const themeStyles = EDSStyleSheet.create((token) => ({
    row: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-evenly",
        alignItems: "flex-end",
        rowGap: token.theme.spacing.md,
    },
    item: {
        alignItems: "center",
        gap: token.theme.spacing.twoXs,
    },
    inline: {
        flexDirection: "row",
        alignItems: "center",
        gap: token.theme.spacing.xs,
    },
}));
