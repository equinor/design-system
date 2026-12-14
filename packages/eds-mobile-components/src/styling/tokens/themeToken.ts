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
 * Picks the theme token for a colour scheme and a density. A density that is
 * not one of the three, such as the old `spacious`, throws an error that names
 * it, because a type error does not reach code that is not type-checked.
 */
export function resolveThemeToken(
    colorScheme: ColorScheme,
    density: Density
): ThemeToken {
    // `hasOwn` keeps names such as "constructor" from passing as a density.
    if (!Object.hasOwn(themeTokens[colorScheme], density)) {
        throw new Error(
            `EDSProvider: unknown density "${String(density)}". Use "compact", "comfortable" or "relaxed".`
        );
    }
    return themeTokens[colorScheme][density];
}
