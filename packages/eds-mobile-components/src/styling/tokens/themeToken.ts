import { theme as darkComfortableTheme } from "@equinor/eds-tokens/next/ts/dark-comfortable";
import { theme as darkCompactTheme } from "@equinor/eds-tokens/next/ts/dark-compact";
import { theme as darkRelaxedTheme } from "@equinor/eds-tokens/next/ts/dark-relaxed";
import { theme as lightComfortableTheme } from "@equinor/eds-tokens/next/ts/light-comfortable";
import { theme as lightCompactTheme } from "@equinor/eds-tokens/next/ts/light-compact";
import { theme as lightRelaxedTheme } from "@equinor/eds-tokens/next/ts/light-relaxed";
import type { ColorScheme, Density } from "../types";

/**
 * The tokens from the Tokens Studio TypeScript export, one file per colour scheme and density.
 * Components read them as `token.theme` while the old `colors`, `spacing` and `typography`
 * parts are still in place.
 */
const themeTokens = {
    light: {
        compact: lightCompactTheme,
        comfortable: lightComfortableTheme,
        relaxed: lightRelaxedTheme,
    },
    dark: {
        compact: darkCompactTheme,
        comfortable: darkComfortableTheme,
        relaxed: darkRelaxedTheme,
    },
} as const;

export type ThemeToken =
    | typeof lightCompactTheme
    | typeof lightComfortableTheme
    | typeof lightRelaxedTheme
    | typeof darkCompactTheme
    | typeof darkComfortableTheme
    | typeof darkRelaxedTheme;

/**
 * The provider's `spacious` density is the export's `comfortable`,
 * the provider's `comfortable` density is the export's `compact`,
 * and `relaxed` has the same name in both.
 */
const themeDensity = {
    comfortable: "compact",
    spacious: "comfortable",
    relaxed: "relaxed",
} as const satisfies Record<Density, "compact" | "comfortable" | "relaxed">;

/**
 * Picks the theme token for a colour scheme and a provider density.
 */
export function resolveThemeToken(
    colorScheme: ColorScheme,
    density: Density
): ThemeToken {
    return themeTokens[colorScheme][themeDensity[density]];
}
