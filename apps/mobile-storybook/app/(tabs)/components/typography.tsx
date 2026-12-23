import { Section } from "@/components/Section";
import { Surface } from "@/components/Surface";
import {
    EDSStyleSheet,
    Typography,
    type TypographyBodyProps,
    type TypographyHeaderProps,
    type TypographyUIProps,
    useStyles,
    useToken,
} from "@equinor/eds-mobile-components";
import React from "react";
import { ScrollView, View } from "react-native";

// The new tokens have no stroke width, so the divider uses a plain 1.
const STROKE_WIDTH = 1;

type LabelSize = NonNullable<TypographyUIProps["size"]>;
type HeaderSize = NonNullable<TypographyHeaderProps["size"]>;
type BodySize = NonNullable<TypographyBodyProps["size"]>;

// The tokens list their sizes alphabetically, so the order is written out.
const labelSizes: LabelSize[] = [
    "xs",
    "sm",
    "md",
    "lg",
    "xl",
    "twoXl",
    "threeXl",
    "fourXl",
    "fiveXl",
];
const headerSizes: HeaderSize[] = [
    "xs",
    "sm",
    "md",
    "lg",
    "xl",
    "twoXl",
    "threeXl",
    "fourXl",
];
const bodySizes: BodySize[] = ["sm", "md", "lg", "xl", "twoXl", "threeXl"];

// A component name inside a sentence, in bold so it stands out.
const Name = ({ children }: { children: string }) => (
    <Typography.Body weight="bold">{children}</Typography.Body>
);

export default function TypographyScreen() {
    const styles = useStyles(themeStyles);
    const { theme } = useToken();
    const { fontFamily, fontWeight, typography } = theme;

    return (
        <ScrollView contentInsetAdjustmentBehavior="automatic">
            <Section>
                <Typography.Body>
                    Typography has three roles. <Name>Typography</Name> is for
                    short text that stays on one line, such as labels.{" "}
                    <Name>Typography.Header</Name> is for titles and headings.{" "}
                    <Name>Typography.Body</Name> is for text that wraps over
                    several lines. Each takes a size, and{" "}
                    <Name>Typography</Name> and <Name>Typography.Body</Name>{" "}
                    also take a weight.
                </Typography.Body>
            </Section>

            {/* ── Typography ─────────────────────────────────────────── */}

            <Section style={styles.groupHeader}>
                <Typography.Header size="lg">Typography</Typography.Header>
                <Typography.Body>
                    For short text that stays on one line, such as the label of
                    a button or a field. Uses the {fontFamily.ui} typeface. The
                    default size is lg ({typography.label.lg.fontSize}px).
                </Typography.Body>
            </Section>

            <Section title="Sizes" />
            <Surface>
                {labelSizes.map((size, i) => (
                    <React.Fragment key={size}>
                        <View style={styles.row}>
                            <Typography size={size}>Sample Text</Typography>
                            <Typography size="xs">
                                {size} · {typography.label[size].fontSize}px ·{" "}
                                {fontFamily.ui}
                            </Typography>
                        </View>
                        {i < labelSizes.length - 1 && (
                            <View style={styles.divider} />
                        )}
                    </React.Fragment>
                ))}
            </Surface>

            <Section title="Weight">
                <Typography.Body>
                    Three weights: normal ({fontWeight.normal}), medium (
                    {fontWeight.medium}) and bold ({fontWeight.bold}).
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.row}>
                    <Typography size="twoXl" weight="normal">
                        Normal
                    </Typography>
                    <Typography size="xs">normal · {fontWeight.normal}</Typography>
                </View>
                <View style={styles.divider} />
                <View style={styles.row}>
                    <Typography size="twoXl" weight="medium">
                        Medium
                    </Typography>
                    <Typography size="xs">medium · {fontWeight.medium}</Typography>
                </View>
                <View style={styles.divider} />
                <View style={styles.row}>
                    <Typography size="twoXl" weight="bold">
                        Bold
                    </Typography>
                    <Typography size="xs">bold · {fontWeight.bold}</Typography>
                </View>
            </Surface>

            {/* ── Typography.Header ──────────────────────────────────── */}

            <Section style={styles.groupHeader}>
                <Typography.Header size="lg">Typography.Header</Typography.Header>
                <Typography.Body>
                    Uses the {fontFamily.header} typeface. The default size is
                    xl ({typography.header.xl.fontSize}px). A header has one
                    weight, medium ({fontWeight.medium}), at every size.
                </Typography.Body>
            </Section>

            <Section title="Sizes" />
            <Surface>
                {headerSizes.map((size, i) => (
                    <React.Fragment key={size}>
                        <View style={styles.row}>
                            <Typography.Header size={size}>
                                Sample Text
                            </Typography.Header>
                            <Typography size="xs">
                                {size} · {typography.header[size].fontSize}px ·{" "}
                                {fontFamily.header}
                            </Typography>
                        </View>
                        {i < headerSizes.length - 1 && (
                            <View style={styles.divider} />
                        )}
                    </React.Fragment>
                ))}
            </Surface>

            {/* ── Typography.Body ────────────────────────────────────── */}

            <Section style={styles.groupHeader}>
                <Typography.Header size="lg">Typography.Body</Typography.Header>
                <Typography.Body>
                    For text that wraps over several lines, such as a paragraph
                    or a description. Uses the {fontFamily.ui} typeface. The
                    default size is md ({typography.body.md.fontSize}px). Its
                    lines are taller than the ones of Typography, so text that
                    wraps stays easy to read.
                </Typography.Body>
            </Section>

            <Section title="Sizes" />
            <Surface>
                {bodySizes.map((size, i) => (
                    <React.Fragment key={size}>
                        <View style={styles.row}>
                            <Typography.Body size={size}>
                                {
                                    "The quick brown fox jumps over the lazy dog, and then it jumps back again."
                                }
                            </Typography.Body>
                            <Typography size="xs">
                                {size} · {typography.body[size].fontSize}px ·
                                line {typography.body[size].lineHeight}px
                            </Typography>
                        </View>
                        {i < bodySizes.length - 1 && (
                            <View style={styles.divider} />
                        )}
                    </React.Fragment>
                ))}
            </Surface>

            <Section title="Weight">
                <Typography.Body>
                    Two weights: normal ({fontWeight.normal}) and bold (
                    {fontWeight.bold}).
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.row}>
                    <Typography.Body size="twoXl" weight="normal">
                        Normal
                    </Typography.Body>
                    <Typography size="xs">normal · {fontWeight.normal}</Typography>
                </View>
                <View style={styles.divider} />
                <View style={styles.row}>
                    <Typography.Body size="twoXl" weight="bold">
                        Bold
                    </Typography.Body>
                    <Typography size="xs">bold · {fontWeight.bold}</Typography>
                </View>
            </Surface>

            <Section title="Choosing between them">
                <Typography.Body>
                    <Name>Typography</Name> has a line height of{" "}
                    {typography.label.md.lineHeight}px at size md and{" "}
                    <Name>Typography.Body</Name> one of{" "}
                    {typography.body.md.lineHeight}px. Use{" "}
                    <Name>Typography</Name> for a short label, and{" "}
                    <Name>Typography.Body</Name> for text that wraps.
                </Typography.Body>
            </Section>
            <Surface>
                <View style={styles.row}>
                    <Typography size="md">Delivery address</Typography>
                    <Typography size="xs">
                        Typography · md, a label on one line
                    </Typography>
                </View>
                <View style={styles.divider} />
                <View style={styles.row}>
                    <Typography.Body size="md">
                        {
                            "The quick brown fox jumps over the lazy dog, and then it jumps back again."
                        }
                    </Typography.Body>
                    <Typography size="xs">
                        Typography.Body · md, text that wraps
                    </Typography>
                </View>
            </Surface>
        </ScrollView>
    );
}

const themeStyles = EDSStyleSheet.create((token) => ({
    groupHeader: {
        paddingTop: token.theme.spacing.threeXl,
    },
    row: {
        gap: token.theme.spacing.twoXs,
    },
    divider: {
        height: STROKE_WIDTH,
        backgroundColor: token.theme.border.nonInteractive.neutral.muted,
    },
}));
