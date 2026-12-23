import React from "react";
import { theme } from "@equinor/eds-tokens/next/ts/light-compact";
import { render, screen } from "test-utils";
import { Divider } from "./index";

describe("Divider", () => {
    it("renders", async () => {
        await render(<Divider testID="divider" />);
        expect(screen.getByTestId("divider")).toBeTruthy();
    });

    it("draws a 1 point line in the muted border colour", async () => {
        await render(<Divider testID="divider" />);
        expect(screen.getByTestId("divider")).toHaveStyle({
            height: 1,
            backgroundColor: theme.border.nonInteractive.neutral.muted,
        });
    });

    it("is hidden from assistive technology", async () => {
        await render(<Divider testID="divider" />);
        const divider = screen.getByTestId("divider");
        expect(divider).toHaveProp("accessible", false);
    });

    it("merges a caller-supplied style with its own", async () => {
        await render(
            <Divider
                testID="divider"
                style={{ marginVertical: theme.spacing.md }}
            />
        );
        expect(screen.getByTestId("divider")).toHaveStyle({
            height: 1,
            backgroundColor: theme.border.nonInteractive.neutral.muted,
            marginVertical: theme.spacing.md,
        });
    });

    it("cannot be made accessible by a caller-supplied prop", async () => {
        await render(
            <Divider
                testID="divider"
                accessible={true}
            />
        );
        const divider = screen.getByTestId("divider");
        expect(divider).toHaveProp("accessible", false);
    });
});
