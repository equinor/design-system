import { Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import "react-native-gesture-handler";

import { useAppStore } from "@/lib/store";
import { useUserScheme } from "@/lib/useUserScheme";
import { EDSProvider, useEDS, useToken } from "@equinor/eds-mobile-components";
import { useEffect } from "react";

SplashScreen.preventAutoHideAsync();

function AppContent() {
    const token = useToken();
    return (
        <ThemeProvider
            value={{
                fonts: {
                    // Only bold is bold. The other three are Medium, as they
                    // were when the files were loaded under their own names.
                    bold: {
                        fontFamily: "Equinor",
                        fontWeight: "700",
                    },
                    heavy: {
                        fontFamily: "Equinor",
                        fontWeight: "500",
                    },
                    medium: {
                        fontFamily: "Equinor",
                        fontWeight: "500",
                    },
                    regular: {
                        fontFamily: "Equinor",
                        fontWeight: "500",
                    },
                },
                dark: false,
                colors: {
                    background: token.theme.background.canvas,
                    primary: token.theme.background.interactive.accent.emphasis.default,
                    text: token.theme.text.primary,
                    border: token.theme.border.nonInteractive.neutral.default,
                    notification: token.theme.background.interactive.accent.emphasis.pressed,
                    card: token.theme.background.surface,
                },
            }}
        >
            <Stack screenOptions={{ headerShown: false }}>
                <Stack.Screen name="(tabs)" />
                <Stack.Screen name="+not-found" />
                {/* A transparent modal: it blocks every tap behind it but does not dim, so the component stays visible in its true colours while a setting changes. */}
                <Stack.Screen
                    name="settings"
                    options={{
                        presentation: "transparentModal",
                        // The panel slides itself, see app/settings.tsx.
                        animation: "none",
                        contentStyle: { backgroundColor: "transparent" },
                    }}
                />
            </Stack>
            <StatusBar style="auto" />
        </ThemeProvider>
    );
}

export default function RootLayout() {
    const [loaded] = useEDS();
    const resolvedScheme = useUserScheme();
    const density = useAppStore((state) => state.density);

    useEffect(() => {
        if (!loaded) return;

        SplashScreen.hideAsync();
    }, [loaded]);

    if (!loaded) return null;

    return (
        <EDSProvider
            density={density}
            colorScheme={resolvedScheme}
        >
            <AppContent />
        </EDSProvider>
    );
}
