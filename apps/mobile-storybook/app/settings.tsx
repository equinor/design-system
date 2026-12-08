import { useAppStore } from "@/lib/store";
import { useUserScheme } from "@/lib/useUserScheme";
import {
    Density,
    EDSProvider,
    EDSStyleSheet,
    Radio,
    Typography,
    useStyles,
    useToken,
} from "@equinor/eds-mobile-components";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { useEffect } from "react";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
    Easing,
    useAnimatedStyle,
    useReducedMotion,
    useSharedValue,
    withSpring,
    withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

const SCHEMES = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
] as const;

// The provider's density names differ from the token export's: the provider's
// `comfortable` is the export's `compact`, and its `spacious` is the export's
// `comfortable`. See `resolveThemeToken` in the library.
const DENSITIES: { value: Density; label: string }[] = [
    { value: "comfortable", label: "Comfortable" },
    { value: "spacious", label: "Spacious" },
    { value: "relaxed", label: "Relaxed" },
];

// A drag further than this, or a flick faster than this, closes the panel.
const CLOSE_DISTANCE = 80;
const CLOSE_VELOCITY = 800;

// No design tokens exist yet for the grabber size, the blur strength, the slide
// durations or the drag limits below, so they are plain numbers.
// How long the panel takes to slide in and out, in milliseconds.
const OPEN_DURATION = 280;
const CLOSE_DURATION = 220;

const closePanel = () => router.back();

/**
 * The settings panel, opened by the cog in the components header.
 *
 * The screen is a transparent modal: it covers the whole screen with an
 * invisible layer, so nothing behind it can be tapped, and it does not dim
 * what is behind it. The component being viewed stays visible in its true
 * colours and changes as a setting changes. A tap on the invisible layer
 * closes the panel.
 *
 * The panel slides itself in and out, and the screen has no animation of its
 * own. A blurred layer does not survive the system's slide animation: the
 * middle of the panel disappears first and the edges linger. Closing waits for
 * the panel to be fully off the screen, so nothing is left to linger.
 *
 * The panel can be dragged down to close it. The native sheet's swipe is not
 * available on a transparent modal, so it is built here.
 *
 * The panel is a frosted blur of what is behind it, so the page shows through
 * softly while the text stays readable.
 *
 * The panel itself always uses the comfortable density, so its rows do not
 * move or change size while the density is being chosen.
 */
export default function SettingsScreen() {
    const scheme = useUserScheme();

    return (
        <EDSProvider colorScheme={scheme} density="comfortable">
            <SettingsPanel scheme={scheme} />
        </EDSProvider>
    );
}

function SettingsPanel({ scheme }: { scheme: "light" | "dark" }) {
    const styles = useStyles(themeStyles);
    const token = useToken();
    const insets = useSafeAreaInsets();
    const setScheme = useAppStore((state) => state.setScheme);
    const density = useAppStore((state) => state.density);
    const setDensity = useAppStore((state) => state.setDensity);

    const { height: windowHeight } = useWindowDimensions();
    // With iOS Reduce Motion on, the panel appears and closes without sliding.
    const reduceMotion = useReducedMotion();
    // The panel starts below the screen and slides up on mount.
    const translateY = useSharedValue(windowHeight);
    const isClosing = useSharedValue(false);

    useEffect(() => {
        translateY.set(
            withTiming(0, {
                duration: reduceMotion ? 0 : OPEN_DURATION,
                easing: Easing.out(Easing.cubic),
            }),
        );
    }, [translateY, reduceMotion]);

    // Slides the panel off the screen, and only then closes the screen.
    const slideOutAndClose = () => {
        "worklet";
        if (isClosing.get()) return;
        isClosing.set(true);
        translateY.set(
            withTiming(
                windowHeight,
                {
                    duration: reduceMotion ? 0 : CLOSE_DURATION,
                    easing: Easing.in(Easing.cubic),
                },
                (finished) => {
                    if (finished) scheduleOnRN(closePanel);
                },
            ),
        );
    };

    const pan = Gesture.Pan()
        .onUpdate((event) => {
            if (isClosing.get()) return;
            // Follow the finger downwards, and never pull the panel up.
            translateY.set(Math.max(0, event.translationY));
        })
        .onEnd((event) => {
            if (isClosing.get()) return;
            if (
                event.translationY > CLOSE_DISTANCE ||
                event.velocityY > CLOSE_VELOCITY
            ) {
                slideOutAndClose();
            } else {
                translateY.set(reduceMotion ? 0 : withSpring(0));
            }
        });
    const panelMotion = useAnimatedStyle(() => ({
        transform: [{ translateY: translateY.get() }],
    }));

    return (
        <View
            accessibilityViewIsModal
            // The VoiceOver two-finger scrub closes a modal.
            onAccessibilityEscape={slideOutAndClose}
            style={styles.screen}
        >
            {/* Hidden from screen readers: the Done button does the same. */}
            <Pressable
                accessible={false}
                style={styles.backdrop}
                onPress={slideOutAndClose}
            />
            <GestureDetector gesture={pan}>
                <Animated.View
                    style={[
                        styles.panel,
                        panelMotion,
                        {
                            // Keep some room on a phone without a home indicator.
                            paddingBottom: Math.max(
                                insets.bottom,
                                token.spacing.spacing.vertical.xl,
                            ),
                        },
                    ]}
                >
                    <View pointerEvents="none" style={styles.blurClip}>
                        <BlurView
                            intensity={80}
                            tint={
                                scheme === "dark"
                                    ? "systemMaterialDark"
                                    : "systemMaterialLight"
                            }
                            style={StyleSheet.absoluteFill}
                        />
                    </View>
                    <View style={styles.grabber} />
                    <View style={styles.header}>
                        <Typography.Header size="lg" weight="bolder">
                            Settings
                        </Typography.Header>
                        <Pressable
                            accessibilityRole="button"
                            accessibilityLabel="Close settings"
                            hitSlop={8}
                            onPress={slideOutAndClose}
                        >
                            <Typography
                                weight="bolder"
                                style={{
                                    color: token.colors.text.accent.subtle,
                                }}
                            >
                                Done
                            </Typography>
                        </Pressable>
                    </View>

                    <RadioGroup
                        title="Theme"
                        options={SCHEMES}
                        value={scheme}
                        onChange={setScheme}
                    />
                    <RadioGroup
                        title="Density"
                        options={DENSITIES}
                        value={density}
                        onChange={setDensity}
                    />
                </Animated.View>
            </GestureDetector>
        </View>
    );
}

type RadioGroupProps<TValue extends string> = {
    title: string;
    options: readonly { value: TValue; label: string }[];
    value: TValue;
    onChange: (value: TValue) => void;
};

/** A titled row of radio buttons where exactly one option is chosen. */
function RadioGroup<TValue extends string>({
    title,
    options,
    value,
    onChange,
}: RadioGroupProps<TValue>) {
    const styles = useStyles(themeStyles);

    return (
        <View style={styles.group}>
            <Typography size="sm" style={styles.groupTitle}>
                {title}
            </Typography>
            <View
                accessibilityRole="radiogroup"
                accessibilityLabel={title}
                style={styles.radios}
            >
                {options.map((option) => (
                    <View key={option.value} style={styles.radio}>
                        <Radio
                            label={option.label}
                            checked={value === option.value}
                            onPress={() => onChange(option.value)}
                        />
                    </View>
                ))}
            </View>
        </View>
    );
}

// A Radio has an invisible padding that adds touch area. A negative margin of
// the same size cancels it in the layout, so the radios sit close enough to
// share a row, the first one lines up with the title, and the rows are not
// spaced further apart than the design needs. The touch area keeps its size.
// The padding comes from the same token the Radio reads.
const themeStyles = EDSStyleSheet.create((token) => {
    const radioPadding = token.spacing.spacingProportions.squished.lg;

    return {
        screen: {
            flex: 1,
            justifyContent: "flex-end",
        },
        backdrop: {
            ...StyleSheet.absoluteFill,
        },
        panel: {
            borderTopLeftRadius: token.geometry.border.containerBorderRadius,
            borderTopRightRadius: token.geometry.border.containerBorderRadius,
            // A thin edge, so the panel stands out from a page of the same colour,
            // which a shadow alone does not do in dark mode.
            borderColor: token.colors.border.neutral.subtle,
            borderTopWidth: StyleSheet.hairlineWidth,
            borderLeftWidth: StyleSheet.hairlineWidth,
            borderRightWidth: StyleSheet.hairlineWidth,
            // The high level is for drawers and modals, as on web.
            boxShadow: token.theme.elevation.high.boxShadow,
        },
        blurClip: {
            ...StyleSheet.absoluteFill,
            borderTopLeftRadius: token.geometry.border.containerBorderRadius,
            borderTopRightRadius: token.geometry.border.containerBorderRadius,
            overflow: "hidden",
        },
        grabber: {
            alignSelf: "center",
            width: 36,
            height: 5,
            borderRadius: 3,
            marginTop: token.spacing.spacing.vertical.md,
            backgroundColor: token.colors.border.neutral.medium,
        },
        header: {
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            paddingTop: token.spacing.spacing.vertical.md,
            paddingHorizontal: token.spacing.spacing.inset.xl.horizontal,
        },
        group: {
            paddingTop: token.spacing.spacing.vertical.md,
            paddingHorizontal: token.spacing.spacing.inset.xl.horizontal,
            gap: token.spacing.spacing.vertical.md,
        },
        groupTitle: {
            // Written as "Theme" so VoiceOver reads a word, drawn in capitals.
            textTransform: "uppercase",
            color: token.colors.text.neutral.subtle,
        },
        radios: {
            flexDirection: "row",
            flexWrap: "wrap",
            // The two paddings that were cancelled, so the touch areas just meet.
            // The same idea vertically, for a radio that wraps on a narrow screen.
            columnGap: radioPadding.horizontal * 2,
            rowGap: radioPadding.vertical * 2,
        },
        radio: {
            marginHorizontal: -radioPadding.horizontal,
            marginVertical: -radioPadding.vertical,
        },
    };
});

