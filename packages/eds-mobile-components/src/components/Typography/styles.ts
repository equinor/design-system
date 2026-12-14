import { EDSStyleSheet } from "../../styling";

type TypographyRole = "header" | "label" | "body";

type TypographyStyleProps = {
    size: string;
    weight: "normal" | "medium" | "bold";
};

type SizeToken = { fontSize: number; lineHeight: number };

/**
 * Header text is set in the header family, the other two roles in the UI family.
 */
const fontFamilyKey = {
    header: "header",
    label: "ui",
    body: "ui",
} as const satisfies Record<TypographyRole, "header" | "ui">;

export function createTypographyStyles(role: TypographyRole) {
    return EDSStyleSheet.create(
        (token, { size, weight }: TypographyStyleProps) => {
            const sizeToken = (
                token.theme.typography[role] as Record<string, SizeToken>
            )[size];

            return {
                text: {
                    fontFamily: token.theme.fontFamily[fontFamilyKey[role]],
                    fontSize: sizeToken.fontSize,
                    fontWeight: token.theme.fontWeight[weight],
                    lineHeight: sizeToken.lineHeight,
                    color: token.theme.text.primary,
                },
            };
        }
    );
}
