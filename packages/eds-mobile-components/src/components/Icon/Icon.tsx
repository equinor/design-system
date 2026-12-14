import { MaterialCommunityIcons } from "@expo/vector-icons";
import React, { ComponentProps } from "react";
import { TextProps } from "react-native";
import { useToken } from "../../hooks/useToken";

export type IconName = keyof typeof MaterialCommunityIcons.glyphMap;

type MaterialCommunityIconProps = ComponentProps<typeof MaterialCommunityIcons>;

export type IconProps = MaterialCommunityIconProps & {
    /**
     * The name of the icon, from the Material Community Icons set.
     */
    name: IconName;
    /**
     * The size of the icon, in points. Defaults to `token.theme.spacing.xl`,
     * which follows the density: 20 in compact, 24 in comfortable and 28 in relaxed.
     */
    size?: number;
    /**
     * The colour of the icon. Defaults to `token.theme.icon.primary`, which
     * follows the colour scheme.
     */
    color?: string;
} & TextProps;

export const Icon = ({ name, size, color, ...rest }: IconProps) => {
    const token = useToken();
    return (
        <MaterialCommunityIcons
            name={name}
            size={size ?? token.theme.spacing.xl}
            {...rest}
            color={color ?? token.theme.icon.primary}
        />
    );
};

Icon.displayName = "Icon";
