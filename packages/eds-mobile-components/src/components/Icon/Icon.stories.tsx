import { useToken } from "../../hooks/useToken";
import { Icon } from "./Icon";

// Example source for the generated docs page (docs/Icon.mdx). These are never
// rendered in a browser. scripts/generate-component-docs.js copies the JSX of
// each export into a code block, so the snippets are type-checked here. The
// `description.story` text becomes the caption above each example.

export const Sizes = () => {
    const { theme } = useToken();

    return (
        <>
            <Icon name="home" size={theme.spacing.md} />
            <Icon name="home" />
            <Icon name="home" size={theme.spacing.threeXl} />
        </>
    );
};

Sizes.parameters = {
    docs: {
        description: {
            story: "Without `size`, the icon is `theme.spacing.xl`, which follows the density. Set `size` from the same spacing scale, read with `useToken()`, so it follows the density too.",
        },
    },
};

export const Colors = () => {
    const { theme } = useToken();

    return (
        <>
            <Icon name="check-circle" />
            <Icon name="check-circle" color={theme.icon.secondary} />
            <Icon name="check-circle" color={theme.icon.onDefault.success} />
        </>
    );
};

Colors.parameters = {
    docs: {
        description: {
            story: "Without `color`, the icon uses `theme.icon.primary`, which follows the colour scheme. Set `color` from the other `theme.icon` tokens, read with `useToken()`, and check its contrast against the background in both colour schemes.",
        },
    },
};

export const WithLabel = () => (
    <>
        <Icon name="alert-circle" accessibilityLabel="Warning" />
        <Icon name="alert-circle" accessibilityElementsHidden />
    </>
);

WithLabel.parameters = {
    docs: {
        description: {
            story: "Give an icon that carries meaning on its own an `accessibilityLabel`. Hide a decorative icon, which only repeats the text beside it, with `accessibilityElementsHidden`.",
        },
    },
};
