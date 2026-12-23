import { Icon, IconProps, useToken } from "@equinor/eds-mobile-components";
import { Tabs } from "expo-router";

export default function TabLayout() {
    const { theme } = useToken();

    return (
        <Tabs
            screenOptions={{
                tabBarActiveTintColor: theme.text.onDefault.accent,
                tabBarInactiveTintColor: theme.text.secondary,
                // The tab bar is the app's own navigation, not a component on
                // show, so its label stays the same in every density. A token
                // would follow the density, so this is a plain number.
                tabBarLabelStyle: { fontSize: 12 },
                headerShown: false,
            }}
        >
            <Tabs.Screen
                name="index"
                options={{
                    title: "Home",
                    tabBarIcon: ({ color, size }) => (
                        <Icon
                            name="home-variant"
                            size={size}
                            color={color as IconProps["color"]}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="components"
                options={{
                    title: "Components",
                    tabBarIcon: ({ color, size }) => (
                        <Icon
                            name="puzzle"
                            size={size}
                            color={color as IconProps["color"]}
                        />
                    ),
                }}
            />
            <Tabs.Screen
                name="about"
                options={{
                    title: "About",
                    tabBarIcon: ({ color, size }) => (
                        <Icon
                            name="information"
                            size={size}
                            color={color as IconProps["color"]}
                        />
                    ),
                }}
            />
        </Tabs>
    );
}
