import { useState } from "react";
import { View } from "react-native";
import { Button } from "../Button";
import { Input } from "./Input";
import { Icon } from "../Icon";
import { useToken } from "../../hooks/useToken";

// Example source for the generated docs page (docs/Input.mdx). These are
// never rendered in a browser. scripts/generate-component-docs.js copies the JSX
// of each export into a code block, so the snippets are type-checked here. The
// `description.story` text becomes the caption above each example. The values
// below stand in for state that a real screen keeps with useState.

export const States = () => {
    const [value, setValue] = useState("Default value");

    return (
        <>
            <Input
                accessibilityLabel="Default"
                value={value}
                onChange={setValue}
            />
            <Input
                accessibilityLabel="Disabled"
                value="Disabled value"
                disabled
            />
            <Input
                accessibilityLabel="Read only"
                value="Read only value"
                readOnly
            />
        </>
    );
};

States.parameters = {
    docs: {
        description: {
            story: "An input is either at its default, disabled, or read only. Both disabled and read only stop editing, but only disabled dims the input and marks it disabled for screen readers. `value` and `setValue` are a `useState` pair kept in the parent screen.",
        },
    },
};

export const ValidationStates = () => (
    <>
        <Input accessibilityLabel="Default" placeholder="Default" />
        <Input accessibilityLabel="Invalid" placeholder="Invalid" invalid />
    </>
);

ValidationStates.parameters = {
    docs: {
        description: {
            story: "Set `invalid` to show error styling and an error icon. To say what needs fixing, use TextField, whose `helperMessage` is read with the field.",
        },
    },
};

export const WithAdornments = () => {
    const token = useToken();

    return (
        <>
            <Input
                accessibilityLabel="With text prefix and suffix"
                placeholder="Amount"
                startText="€"
                endText="EUR"
            />
            <Input
                accessibilityLabel="With icon"
                placeholder="Website"
                endAdornment={<Icon name="link-variant" size={token.theme.spacing.md} />}
            />
        </>
    );
};

WithAdornments.parameters = {
    docs: {
        description: {
            story: "Use `startText` and `endText` for prefix or suffix text, such as a currency symbol or unit. Use `startAdornment` and `endAdornment` for elements such as icons. Give an icon the size `token.theme.spacing.md`, where `token` comes from `useToken()`, so it follows the density like the text does.",
        },
    },
};

export const CustomField = () => {
    const token = useToken();
    const [quantity, setQuantity] = useState("1");
    const changeQuantity = (step: number) =>
        setQuantity(String(Math.max(0, (Number(quantity) || 0) + step)));

    return (
        <View
            style={{
                flexDirection: "row",
                alignItems: "center",
                gap: token.theme.spacing.xs,
            }}
        >
            <Button.Icon
                name="minus"
                variant="secondary"
                accessibilityLabel="Decrease quantity"
                onPress={() => changeQuantity(-1)}
            />
            <View style={{ flex: 1 }}>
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
    );
};

CustomField.parameters = {
    docs: {
        description: {
            story: "Put Input together with other components to build your own field, such as this quantity field with a button on each side. `quantity` and `setQuantity` are a `useState` pair, `changeQuantity` adds the step to the current value, and `token` comes from `useToken()`.",
        },
    },
};

export const Multiline = () => (
    <Input
        accessibilityLabel="Message"
        placeholder="Write a message"
        multiline
    />
);

Multiline.parameters = {
    docs: {
        description: {
            story: "Set `multiline` to let the input grow to fit several lines of text, such as a comment or a note.",
        },
    },
};
