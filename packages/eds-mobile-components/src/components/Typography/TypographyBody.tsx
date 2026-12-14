import React from "react";
import { Text } from "react-native";
import { useStyles } from "../../hooks/useStyles";
import { createTypographyStyles } from "./styles";
import {
    TypographyBaseProps,
    TypographyBodySize,
    TypographyBodyWeight,
} from "./types";

export type TypographyBodyProps = TypographyBaseProps & {
    /**
     * The size step of the text.
     * @default "md"
     */
    size?: TypographyBodySize;
    /**
     * The weight of the text: normal (400) or bold (700).
     * @default "normal"
     */
    weight?: TypographyBodyWeight;
};

const typographyStyles = createTypographyStyles("body");

/**
 * Text that wraps over several lines. Its lines are taller than the ones of
 * `Typography`, which is for single-line text such as labels.
 */
export const TypographyBody: React.FC<TypographyBodyProps> = ({
    size = "md",
    weight = "normal",
    ...rest
}) => {
    const styles = useStyles(typographyStyles, { size, weight });
    return <Text {...rest} style={[styles.text, rest.style]} />;
};
