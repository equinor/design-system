import { FontFamilyDefinition, FontSource, useFonts } from "expo-font";

import { MaterialCommunityIcons } from "@expo/vector-icons";
import EquinorBold from "../assets/fonts/Equinor-Bold.otf";
import EquinorBoldItalic from "../assets/fonts/Equinor-BoldItalic.otf";
import EquinorItalic from "../assets/fonts/Equinor-Italic.otf";
import EquinorLight from "../assets/fonts/Equinor-Light.otf";
import EquinorLightItalic from "../assets/fonts/Equinor-LightItalic.otf";
import EquinorMedium from "../assets/fonts/Equinor-Medium.otf";
import EquinorMediumItalic from "../assets/fonts/Equinor-MediumItalic.otf";
import EquinorRegular from "../assets/fonts/Equinor-Regular.otf";
import InterBold from "../assets/fonts/Inter-Bold.otf";
import InterLight from "../assets/fonts/Inter-Light.otf";
import InterMedium from "../assets/fonts/Inter-Medium.otf";
import InterRegular from "../assets/fonts/Inter-Regular.otf";

/**
 * Each file is loaded under the family name the tokens use (`Inter`, `Equinor`),
 * with its weight and style. iOS finds a face by the weight in the font file.
 * React Native Web needs the family name, weight and style to build its
 * `@font-face` rules, and without them text falls back to the browser's font.
 */
const fontFamilies: FontFamilyDefinition[] = [
    {
        fontFamily: "Equinor",
        fontDefinitions: [
            { path: EquinorLight as FontSource, weight: 300 },
            { path: EquinorRegular as FontSource, weight: 400 },
            { path: EquinorMedium as FontSource, weight: 500 },
            { path: EquinorBold as FontSource, weight: 700 },
            {
                path: EquinorLightItalic as FontSource,
                weight: 300,
                style: "italic",
            },
            {
                path: EquinorItalic as FontSource,
                weight: 400,
                style: "italic",
            },
            {
                path: EquinorMediumItalic as FontSource,
                weight: 500,
                style: "italic",
            },
            {
                path: EquinorBoldItalic as FontSource,
                weight: 700,
                style: "italic",
            },
        ],
    },
    {
        fontFamily: "Inter",
        fontDefinitions: [
            { path: InterLight as FontSource, weight: 300 },
            { path: InterRegular as FontSource, weight: 400 },
            { path: InterMedium as FontSource, weight: 500 },
            { path: InterBold as FontSource, weight: 700 },
        ],
    },
    // The icon font, one family per name.
    ...Object.entries(MaterialCommunityIcons.font).map(([fontFamily, path]) => ({
        fontFamily,
        fontDefinitions: [{ path }],
    })),
];

/**
 * Initializes, preloads and caches fonts and assets for the component library.
 * This hook is required for fonts and icons to function properly.
 * @returns A tuple array of the loading state in addition to any potential errors caught during asset initialization.
 */
export const useEDS = () => {
    const [isLoaded, error] = useFonts(fontFamilies);
    return [isLoaded, error] as const;
};
