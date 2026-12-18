import React, { FC } from "react";
import { useToken } from "../../hooks/useToken";
import { Icon, IconName } from "../Icon";
import { ButtonSize, ButtonTone, ButtonVariant } from "./types";
import { getForegroundColor } from "./utility";

type ButtonIconProps = {
    name: IconName;
    tone: ButtonTone;
    variant: ButtonVariant;
    size: ButtonSize;
    disabled: boolean;
};

export const ButtonIcon: FC<ButtonIconProps> = ({
    name,
    tone,
    variant,
    size,
    disabled,
}) => {
    const { theme } = useToken();

    return (
        <Icon
            name={name}
            size={size === "small" ? theme.spacing.md : theme.spacing.lg}
            color={getForegroundColor(
                theme,
                { tone, variant, disabled },
                "icon"
            )}
        />
    );
};
