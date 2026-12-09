import React from "react";
import { theme as darkComfortableTheme } from "@equinor/eds-tokens/next/ts/dark-comfortable";
import { theme as darkCompactTheme } from "@equinor/eds-tokens/next/ts/dark-compact";
import { theme as darkRelaxedTheme } from "@equinor/eds-tokens/next/ts/dark-relaxed";
import { theme as lightComfortableTheme } from "@equinor/eds-tokens/next/ts/light-comfortable";
import { theme as lightCompactTheme } from "@equinor/eds-tokens/next/ts/light-compact";
import { theme as lightRelaxedTheme } from "@equinor/eds-tokens/next/ts/light-relaxed";
import { render, screen } from "@testing-library/react-native";
import { Text } from "react-native";
import { useToken } from "../../hooks/useToken";
import {
    comfortableSpacingToken,
    darkColorToken,
    lightColorToken,
    spaciousSpacingToken,
    typographyToken,
} from "../../styling/tokens";
import { EDSProvider } from "./index";

const TokenSpy = ({ onToken }: { onToken: (token: unknown) => void }) => {
    const token = useToken();
    onToken(token);
    return null;
};

describe("EDSProvider", () => {
    it("renders its children", async () => {
        await render(
            <EDSProvider colorScheme="light" density="compact">
                <Text>Hello world</Text>
            </EDSProvider>
        );
        expect(screen.getByText("Hello world")).toBeTruthy();
    });

    it("resolves the light color token for colorScheme=light", async () => {
        const onToken = jest.fn();
        await render(
            <EDSProvider colorScheme="light" density="compact">
                <TokenSpy onToken={onToken} />
            </EDSProvider>
        );
        expect(onToken).toHaveBeenCalledWith(
            expect.objectContaining({ colors: lightColorToken })
        );
    });

    it("resolves the dark color token for colorScheme=dark", async () => {
        const onToken = jest.fn();
        await render(
            <EDSProvider colorScheme="dark" density="compact">
                <TokenSpy onToken={onToken} />
            </EDSProvider>
        );
        expect(onToken).toHaveBeenCalledWith(
            expect.objectContaining({ colors: darkColorToken })
        );
    });

    it("resolves the old comfortable spacing token for density=compact", async () => {
        const onToken = jest.fn();
        await render(
            <EDSProvider colorScheme="light" density="compact">
                <TokenSpy onToken={onToken} />
            </EDSProvider>
        );
        expect(onToken).toHaveBeenCalledWith(
            expect.objectContaining({ spacing: comfortableSpacingToken })
        );
    });

    it("resolves the old spacious spacing token for density=comfortable", async () => {
        const onToken = jest.fn();
        await render(
            <EDSProvider colorScheme="light" density="comfortable">
                <TokenSpy onToken={onToken} />
            </EDSProvider>
        );
        expect(onToken).toHaveBeenCalledWith(
            expect.objectContaining({ spacing: spaciousSpacingToken })
        );
    });

    it("uses the old spacious spacing token for density=relaxed, which the old spacing has no set for", async () => {
        const onToken = jest.fn();
        await render(
            <EDSProvider colorScheme="light" density="relaxed">
                <TokenSpy onToken={onToken} />
            </EDSProvider>
        );
        expect(onToken).toHaveBeenCalledWith(
            expect.objectContaining({ spacing: spaciousSpacingToken })
        );
    });

    describe("theme token", () => {
        it.each([
            ["light", "compact", lightCompactTheme],
            ["light", "comfortable", lightComfortableTheme],
            ["dark", "compact", darkCompactTheme],
            ["dark", "comfortable", darkComfortableTheme],
            ["light", "relaxed", lightRelaxedTheme],
            ["dark", "relaxed", darkRelaxedTheme],
        ] as const)(
            "resolves the %s theme for density=%s",
            async (colorScheme, density, expectedTheme) => {
                const onToken = jest.fn();
                await render(
                    <EDSProvider colorScheme={colorScheme} density={density}>
                        <TokenSpy onToken={onToken} />
                    </EDSProvider>
                );
                expect(onToken).toHaveBeenCalledWith(
                    expect.objectContaining({ theme: expectedTheme })
                );
            }
        );

        it("keeps the old color, spacing and typography tokens next to the theme", async () => {
            const onToken = jest.fn();
            await render(
                <EDSProvider colorScheme="light" density="compact">
                    <TokenSpy onToken={onToken} />
                </EDSProvider>
            );
            expect(onToken).toHaveBeenCalledWith(
                expect.objectContaining({
                    colors: lightColorToken,
                    spacing: comfortableSpacingToken,
                    typography: typographyToken,
                    theme: lightCompactTheme,
                })
            );
        });
    });

    it("throws an error that names a density that does not exist, such as the old spacious", async () => {
        // Expected: React logs the thrown error to the console during render.
        const consoleError = jest
            .spyOn(console, "error")
            .mockImplementation(() => undefined);
        await expect(
            render(
                <EDSProvider
                    colorScheme="light"
                    // A cast stands in for code that is not type-checked.
                    density={"spacious" as unknown as "compact"}
                >
                    <Text>Hello world</Text>
                </EDSProvider>
            )
        ).rejects.toThrow(
            'EDSProvider: unknown density "spacious". Use "compact", "comfortable" or "relaxed".'
        );
        consoleError.mockRestore();
    });

    it("throws for a density that is a property name of every object, such as constructor", async () => {
        const consoleError = jest
            .spyOn(console, "error")
            .mockImplementation(() => undefined);
        await expect(
            render(
                <EDSProvider
                    colorScheme="light"
                    density={"constructor" as unknown as "compact"}
                >
                    <Text>Hello world</Text>
                </EDSProvider>
            )
        ).rejects.toThrow('EDSProvider: unknown density "constructor".');
        consoleError.mockRestore();
    });

    it("throws from useToken when used outside of an EDSProvider", async () => {
        // Expected: React logs the thrown error to the console during render.
        const consoleError = jest
            .spyOn(console, "error")
            .mockImplementation(() => undefined);
        await expect(render(<TokenSpy onToken={jest.fn()} />)).rejects.toThrow(
            "useToken must be called within a EDSProvider"
        );
        consoleError.mockRestore();
    });
});
