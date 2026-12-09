import React, { PropsWithChildren, useMemo } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import {
    ColorToken,
    MasterToken,
    SpacingToken,
    comfortableSpacingToken,
    darkColorToken,
    geometryToken,
    lightColorToken,
    resolveThemeToken,
    spaciousSpacingToken,
    timingToken,
    typographyToken,
} from "../../styling/tokens";
import { ColorScheme, Density } from "../../styling/types";
import { Portal, PortalProvider } from "../Portal";
import { EDSContext } from "./EDSContext";

export type EDSProviderProps = {
    /**
     * The color scheme to use for the components. You can fetch the system scheme using the
     * `useColorScheme` hook provided by react native.
     * @see https://reactnative.dev/docs/usecolorscheme
     */
    colorScheme: ColorScheme;
    /**
     * The density to use for the components: `compact`, `comfortable` or `relaxed`. You can configure the conditional for it yourself.
     * `relaxed` is the loosest setting. Components that have not moved to the new tokens yet lay out as `comfortable` in it.
     */
    density: Density;
};

export const EDSProvider = (props: PropsWithChildren<EDSProviderProps>) => {
    const spacingToken: SpacingToken = useMemo(() => {
        // The old spacing keeps its own names until the last component has moved
        // to the theme token: its comfortable set is `compact` here and its
        // spacious set is `comfortable`. It has no relaxed set, so `relaxed` uses
        // the spacious one. The theme token has all three. A test pins this.
        if (props.density === "compact") {
            return comfortableSpacingToken;
        }
        return spaciousSpacingToken;
    }, [props.density]);

    const colorToken: ColorToken = useMemo(() => {
        if (props.colorScheme === "light") {
            return lightColorToken;
        }
        return darkColorToken;
    }, [props.colorScheme]);

    const themeToken = useMemo(
        () => resolveThemeToken(props.colorScheme, props.density),
        [props.colorScheme, props.density]
    );

    const masterToken = useMemo(
        () =>
            ({
                colors: colorToken,
                spacing: spacingToken,
                typography: typographyToken,
                geometry: geometryToken,
                timing: timingToken,
                theme: themeToken,
            }) satisfies MasterToken,
        [colorToken, spacingToken, themeToken]
    );

    return (
        <EDSContext.Provider
            value={{
                colorScheme: props.colorScheme,
                density: props.density,
                token: masterToken,
            }}
        >
            <GestureHandlerRootView style={{ flex: 1 }}>
                <PortalProvider>
                    <Portal.Host style={{ flex: 1 }} name="root">
                        {props.children}
                    </Portal.Host>
                </PortalProvider>
            </GestureHandlerRootView>
        </EDSContext.Provider>
    );
};

EDSProvider.displayName = "EDSProvider";
