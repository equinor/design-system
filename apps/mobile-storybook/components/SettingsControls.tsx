import { useUserScheme } from "@/lib/useUserScheme";
import { Icon, useToken } from "@equinor/eds-mobile-components";
import { router, usePathname } from "expo-router";
import { useEffect, useRef } from "react";
import { Pressable } from "react-native";

const ICON_SIZE = 24;
const HIT_PADDING = 6;

/**
 * The cog in the components header. It opens the settings panel, where the
 * theme and the density are chosen. The panel covers the screen with an
 * invisible layer, so the cog cannot be tapped while it is open.
 */
export const SettingsControls = () => {
    const token = useToken();
    const scheme = useUserScheme();
    const pathname = usePathname();
    const isOpening = useRef(false);

    // The path changes when the panel has opened and again when it has closed.
    useEffect(() => {
        isOpening.current = false;
    }, [pathname]);

    const onPress = () => {
        // Ignore taps while the panel is still sliding in, so only one opens.
        if (isOpening.current) return;
        isOpening.current = true;
        router.push("/settings");
    };

    const iconColor =
        scheme === "dark"
            ? token.colors.text.neutral.strong
            : token.colors.bg.accent.fillEmphasis.default;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open settings"
            hitSlop={2}
            style={({ pressed }) => ({
                padding: HIT_PADDING,
                opacity: pressed ? 0.5 : 1,
            })}
            onPress={onPress}
        >
            <Icon name="cog" size={ICON_SIZE} color={iconColor} />
        </Pressable>
    );
};
