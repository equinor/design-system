import React from "react";
import { Text } from "react-native";
import { useStyles } from "../../hooks/useStyles";
import { createTypographyStyles } from "./styles";
import { TypographyBaseProps, TypographyHeaderSize } from "./types";

export type TypographyHeaderProps = TypographyBaseProps & {
    /**
     * The size step of the header.
     * @default "xl"
     */
    size?: TypographyHeaderSize;
};

const typographyStyles = createTypographyStyles("header");

/**
 * A header has one weight, medium (500), at every size.
 */
export const TypographyHeader: React.FC<TypographyHeaderProps> = ({
    size = "xl",
    ...rest
}) => {
    const styles = useStyles(typographyStyles, { size, weight: "medium" });
    return <Text {...rest} style={[styles.text, rest.style]} />;
};
