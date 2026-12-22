import { componentSections, type ComponentEntry } from "@/lib/registry";
import {
    EDSStyleSheet,
    Icon,
    Typography,
    useStyles,
} from "@equinor/eds-mobile-components";
import { useRouter } from "expo-router";
import { Pressable, SectionList, View } from "react-native";

// The new tokens have no stroke width, so the dividers use a plain 1, as the
// team agreed for web and for Button.
const STROKE_WIDTH = 1;

export default function ComponentsIndex() {
    const router = useRouter();
    const styles = useStyles(tokenStyles);

    const navigateTo = (route: string) => {
        router.push(`/(tabs)/components/${route}` as any);
    };

    const renderItem = ({ item }: { item: ComponentEntry }) => (
        <Pressable onPress={() => navigateTo(item.route)} style={styles.row}>
            <Typography>{item.name}</Typography>
            <Icon name="chevron-right" size={20} color={styles.chevron.color} />
        </Pressable>
    );

    const renderSectionHeader = ({
        section,
    }: {
        section: { title: string };
    }) => (
        <Typography size="sm" style={styles.sectionTitle}>
            {section.title.toUpperCase()}
        </Typography>
    );

    return (
        <SectionList
            contentContainerStyle={styles.contentContainer}
            sections={componentSections}
            keyExtractor={(item) => item.route}
            renderItem={renderItem}
            renderSectionHeader={renderSectionHeader}
            stickySectionHeadersEnabled={true}
            ItemSeparatorComponent={() => <View style={styles.cellDivider} />}
            SectionSeparatorComponent={() => (
                <View style={styles.sectionSeparator} />
            )}
            contentInsetAdjustmentBehavior="automatic"
        />
    );
}

const tokenStyles = EDSStyleSheet.create((token) => ({
    contentContainer: {
        backgroundColor: token.theme.background.surface,
    },
    row: {
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "center",
        paddingVertical: token.theme.spacing.sm,
        paddingHorizontal: token.theme.spacing.xl,
        backgroundColor: token.theme.background.surface,
    },
    chevron: {
        color: token.theme.icon.secondary,
    },
    cellDivider: {
        height: STROKE_WIDTH,
        backgroundColor: token.theme.border.nonInteractive.neutral.default,
        marginHorizontal: token.theme.spacing.xl,
    },
    sectionSeparator: {
        height: STROKE_WIDTH,
        backgroundColor: token.theme.border.nonInteractive.neutral.default,
    },
    sectionTitle: {
        paddingVertical: token.theme.spacing.sm,
        paddingHorizontal: token.theme.spacing.xl,
        backgroundColor: token.theme.background.canvas,
        color: token.theme.text.secondary,
    },
}));
