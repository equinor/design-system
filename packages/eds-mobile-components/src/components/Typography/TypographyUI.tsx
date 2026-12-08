import React from "react";
import { Text } from "react-native";
import { useStyles } from "../../hooks/useStyles";
import { createTypographyStyles } from "./styles";
import {
    TypographyBaseProps,
    TypographyLabelSize,
    TypographyWeight,
} from "./types";

export type TypographyUIProps = TypographyBaseProps & {
    /**
     * The size step of the text.
     * @default "lg"
     */
    size?: TypographyLabelSize;
    /**
     * The weight of the text: normal (400), medium (500) or bold (700).
     * @default "normal"
     */
    weight?: TypographyWeight;
};

const typographyStyles = createTypographyStyles("label");

/**
 * Short text that stays on one line, such as the label of a button or a field.
 * Use `Typography.Body` for text that wraps over several lines.
 */

export const TypographyUI: React.FC<TypographyUIProps> = ({
    size = "lg",
    weight = "normal",
    ...rest
}) => {
    const styles = useStyles(typographyStyles, { size, weight });
    return <Text {...rest} style={[styles.text, rest.style]} />;
};
