import { TextProps } from "react-native";
import { ThemeToken } from "../../styling/tokens";

type TypographyTokens = ThemeToken["typography"];

/**
 * The size steps of `Typography.Header`.
 */
export type TypographyHeaderSize = keyof TypographyTokens["header"];

/**
 * The size steps of `Typography` and `Typography.Body`.
 */
export type TypographyLabelSize = keyof TypographyTokens["label"];

/**
 * The size steps of `Typography.Body`.
 */
export type TypographyBodySize = keyof TypographyTokens["body"];

/**
 * The weights of `Typography`: normal (400), medium (500) and bold (700).
 */
export type TypographyWeight = "normal" | "medium" | "bold";

/**
 * The weights of `Typography.Body`: normal (400) and bold (700).
 */
export type TypographyBodyWeight = "normal" | "bold";

export type TypographyBaseProps = TextProps;
