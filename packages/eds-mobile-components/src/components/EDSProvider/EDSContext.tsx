import { createContext } from "react";
import { ColorScheme, Density } from "../../styling";
import { MasterToken } from "../../styling/tokens";

export type EDSContextType = {
    /**
     * The color scheme to use for the components. You can fetch the system scheme using the
     * `useColorScheme` hook provided by react native.
     * @see https://reactnative.dev/docs/usecolorscheme
     */
    colorScheme: ColorScheme;
    /**
     * The density to use for the components: `compact`, `comfortable` or `relaxed`. You can configure the conditional for it yourself.
     * `relaxed` is the loosest setting. Components that have not moved to the new tokens yet lay out as `comfortable` in it.
     */
    density: Density;

    /**
     * The current themed token for the app. This is automatically inferred from the color scheme and density values.
     */
    token: MasterToken;
};

export const EDSContext = createContext<EDSContextType | null>(null);

EDSContext.displayName = "EDSContext";
