import { Section } from "@/components/Section";
import { Surface } from "@/components/Surface";
import {
    Button,
    EDSStyleSheet,
    Typography,
    useStyles,
} from "@equinor/eds-mobile-components";
import { ScrollView, View } from "react-native";

export default function ButtonsScreen() {
    const styles = useStyles(themeStyles);

    return (
        <ScrollView contentInsetAdjustmentBehavior="automatic">
            <Section>
                <Typography.Body>
                    Buttons let users take action with a single tap — submitting
                    forms, triggering events, or navigating through your app.
                </Typography.Body>
            </Section>

            <Section title="Tones">
                <Typography.Body>
                    Buttons come in three tones. These can be used to indicate
                    importance.
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.buttonRow}>
                    <Button label="Accent" tone="accent" />
                    <Button label="Neutral" tone="neutral" />
                    <Button label="Danger" tone="danger" />
                </View>
            </Surface>

            <Section title="Variants">
                <Typography.Body>
                    Buttons come in three different variants:
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.buttonRow}>
                    <Button label="Primary" variant="primary" />
                    <Button label="Secondary" variant="secondary" />
                    <Button label="Ghost" variant="ghost" />
                </View>
            </Surface>

            <Section title="Sizes">
                <Typography.Body>Buttons are available in two sizes.</Typography.Body>
            </Section>
            <Surface>
                <View style={styles.buttonRow}>
                    <Button label="Small" size="small" />
                    <Button label="Default" size="default" />
                </View>
            </Surface>

            <Section title="Variations">
                <Typography.Body>
                    Combining tones and variants creates a range of button
                    styles to choose from.
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.buttonRow}>
                    <Button label="Label" tone="accent" variant="primary" />
                    <Button label="Label" tone="accent" variant="secondary" />
                    <Button label="Label" tone="accent" variant="ghost" />
                </View>

                <View style={styles.buttonRow}>
                    <Button label="Label" tone="neutral" variant="primary" />
                    <Button label="Label" tone="neutral" variant="secondary" />
                    <Button label="Label" tone="neutral" variant="ghost" />
                </View>

                <View style={styles.buttonRow}>
                    <Button label="Label" tone="danger" variant="primary" />
                    <Button label="Label" tone="danger" variant="secondary" />
                    <Button label="Label" tone="danger" variant="ghost" />
                </View>
            </Surface>

            <Section title="With icons">
                <Typography.Body>
                    You can add icons to buttons to provide additional context
                    and visual interest.
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.buttonRow}>
                    <Button label="Leading" leadingIcon="home-outline" />
                    <Button label="Trailing" trailingIcon="send-outline" />
                    <Button
                        label="Both"
                        leadingIcon="pan-left"
                        trailingIcon="pan-right"
                    />
                </View>
            </Surface>

            <Section title="Icon buttons">
                <Typography.Body>
                    Icon buttons are a compact variant of the button component,
                    containing only an icon. They are used for actions where
                    space is limited, or where the action can be easily
                    represented by an icon.
                </Typography.Body>
            </Section>
            <Section title="Rounded corners" />
            <Surface>
                <View style={styles.buttonRow}>
                    <Button.Icon name="heart" />
                    <Button.Icon name="star" variant="secondary" />
                    <Button.Icon name="close" variant="ghost" />
                </View>
            </Surface>

            <Section title="Circular" />
            <Surface>
                <View style={styles.buttonRow}>
                    <Button.Icon name="heart" round />
                    <Button.Icon name="star" round variant="secondary" />
                    <Button.Icon name="close" round variant="ghost" />
                </View>
            </Surface>

            <Section title="States">
                <Typography.Body>Buttons can be disabled</Typography.Body>
            </Section>
            <Surface>
                <View style={styles.buttonRow}>
                    <Button label="Disabled" disabled />
                    <Button.Icon name="cancel" disabled />
                    <Button.Icon name="cancel" round disabled />
                </View>
            </Surface>

        </ScrollView>
    );
}

const themeStyles = EDSStyleSheet.create((token) => ({
    buttonRow: {
        flexDirection: "row",
        flexWrap: "wrap",
        justifyContent: "space-evenly",
        alignItems: "center",
        rowGap: token.theme.spacing.md,
    },
}));
