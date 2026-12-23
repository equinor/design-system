import { Section } from "@/components/Section";
import { Surface } from "@/components/Surface";
import {
    Divider,
    EDSStyleSheet,
    Typography,
    useStyles,
} from "@equinor/eds-mobile-components";
import { ScrollView } from "react-native";

export default function DividerScreen() {
    const styles = useStyles(themeStyles);

    return (
        <ScrollView contentInsetAdjustmentBehavior="automatic">
            <Section>
                <Typography.Body>
                    Divider is a thin horizontal line that separates related
                    content, such as the rows of a list or the sections of a
                    screen. Use it when space or headings alone do not make the
                    break clear enough.
                </Typography.Body>
            </Section>

            <Section title="Default">
                <Typography.Body>
                    Divider fills the width of its container and has no margin
                    of its own.
                </Typography.Body>
            </Section>
            <Surface>
                <Typography>Above the divider</Typography>
                <Divider />
                <Typography>Below the divider</Typography>
            </Surface>

            <Section title="With spacing">
                <Typography.Body>
                    Use the style prop to add vertical margin.
                </Typography.Body>
            </Section>
            <Surface>
                <Typography.Body size="md">
                    The Equinor Design System provides a consistent visual
                    language across all digital products.
                </Typography.Body>
                <Divider style={styles.dividerSpacing} />
                <Typography.Header size="md">
                    Themes and Density
                </Typography.Header>
                <Typography.Body size="md">
                    Components are built to support both light and dark themes
                    and adapt to the compact, comfortable and relaxed density
                    modes.
                </Typography.Body>
            </Surface>
        </ScrollView>
    );
}

const themeStyles = EDSStyleSheet.create((token) => ({
    dividerSpacing: {
        marginVertical: token.theme.spacing.sm,
    },
}));
