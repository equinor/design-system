import { Section } from "@/components/Section";
import { Surface } from "@/components/Surface";
import {
    Button,
    EDSStyleSheet,
    Icon,
    Input,
    Typography,
    useStyles,
    useToken,
} from "@equinor/eds-mobile-components";
import { useState } from "react";
import { ScrollView, View } from "react-native";

export default function InputScreen() {
    const iconSize = useToken().theme.spacing.md;
    const styles = useStyles(themeStyles);
    const [name, setName] = useState("");
    const [message, setMessage] = useState("");
    const [quantity, setQuantity] = useState("1");

    const changeQuantity = (step: number) =>
        setQuantity(String(Math.max(0, (Number(quantity) || 0) + step)));

    return (
        <ScrollView
            contentInsetAdjustmentBehavior="automatic"
            keyboardShouldPersistTaps="handled"
            style={{ flex: 1 }}
        >
            <Section>
                <Typography.Body>
                    Input is the text box on its own, without a label or a
                    helper message. Use it to build a custom field that the
                    ready-made ones do not cover.
                </Typography.Body>
                <Typography.Body>
                    For a normal form field, use TextField. For search, use
                    Search. Both are built on Input. For longer text, use
                    TextArea.
                </Typography.Body>
            </Section>

            <Section title="Basic">
                <Typography.Body>
                    Input has no visible label, so always give it an
                    accessibilityLabel for screen readers.
                </Typography.Body>
            </Section>
            <Surface>
                <Input
                    accessibilityLabel="Name"
                    placeholder="Name"
                    value={name}
                    onChange={setName}
                />
            </Surface>

            <Section title="Build a custom field">
                <Typography.Body>
                    Put Input together with other components. This quantity
                    field adds a button on each side of it.
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.customField}>
                    <Typography>Quantity</Typography>
                    <View style={styles.quantityRow}>
                        <Button.Icon
                            name="minus"
                            variant="secondary"
                            accessibilityLabel="Decrease quantity"
                            onPress={() => changeQuantity(-1)}
                        />
                        <View style={styles.quantityInput}>
                            <Input
                                accessibilityLabel="Quantity"
                                keyboardType="number-pad"
                                endText="pcs"
                                value={quantity}
                                onChange={setQuantity}
                            />
                        </View>
                        <Button.Icon
                            name="plus"
                            variant="secondary"
                            accessibilityLabel="Increase quantity"
                            onPress={() => changeQuantity(1)}
                        />
                    </View>
                </View>
            </Surface>

            <Section title="Text and icons inside the field">
                <Typography.Body>
                    Use startText and endText for a currency or a unit, and
                    startAdornment and endAdornment for an icon or a button.
                </Typography.Body>
            </Section>
            <Surface>
                <Input
                    accessibilityLabel="Amount"
                    startText="€"
                    endText="EUR"
                    placeholder="Amount"
                />
                <Input
                    accessibilityLabel="Email"
                    startAdornment={
                        <Icon name="email-outline" size={iconSize} />
                    }
                    placeholder="Email"
                />
                <Input
                    accessibilityLabel="Weight"
                    endText="kg"
                    endAdornment={<Icon name="weight" size={iconSize} />}
                    placeholder="Weight"
                />
            </Surface>

            <Section title="Multiline">
                <Typography.Body>
                    With multiline, the field grows with the text.
                </Typography.Body>
            </Section>
            <Surface>
                <Input
                    accessibilityLabel="Message"
                    placeholder="Message"
                    value={message}
                    onChange={setMessage}
                    multiline
                    numberOfLines={4}
                />
            </Surface>

            <Section title="Invalid">
                <Typography.Body>
                    The colour and the icon do not say what is wrong, so show a
                    message next to the field. Use hideErrorIcon when your
                    custom field shows its own icon.
                </Typography.Body>
            </Section>
            <Surface>
                <Input
                    accessibilityLabel="Invalid"
                    placeholder="With the error icon"
                    invalid
                />
                <Input
                    accessibilityLabel="Invalid without icon"
                    placeholder="Without the error icon"
                    invalid
                    hideErrorIcon
                />
            </Surface>

            <Section title="Read only">
                <Typography.Body>
                    The text cannot be edited. On iOS, it can only be selected
                    and copied when multiline is set.
                </Typography.Body>
            </Section>
            <Surface>
                <Input
                    accessibilityLabel="Read only"
                    readOnly
                    multiline
                    value="Press and hold to select and copy this text."
                />
            </Surface>

            <Section title="Disabled">
                <Typography.Body>
                    The field is dimmed and does not react to presses.
                </Typography.Body>
            </Section>
            <Surface>
                <Input
                    accessibilityLabel="Disabled"
                    value="Cannot be edited"
                    disabled
                />
            </Surface>
        </ScrollView>
    );
}

const themeStyles = EDSStyleSheet.create((token) => ({
    customField: {
        gap: token.theme.spacing.twoXs,
    },
    quantityRow: {
        flexDirection: "row",
        alignItems: "center",
        gap: token.theme.spacing.xs,
    },
    quantityInput: {
        flex: 1,
    },
}));
