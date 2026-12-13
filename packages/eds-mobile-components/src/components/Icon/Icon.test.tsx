import React from "react";
import { theme } from "@equinor/eds-tokens/next/ts/light-compact";
import { render, screen } from "test-utils";
import { Icon } from "./index";

// test-utils renders with the light colour scheme and the `compact` density.
const { icon, spacing } = theme;

describe("Icon", () => {
    it("renders the named icon", async () => {
        await render(<Icon name="home" />);
        expect(screen.getByTestId("icon-home")).toBeTruthy();
    });

    it("defaults to the xl spacing token for its size", async () => {
        await render(<Icon name="home" />);
        expect(screen.getByTestId("icon-home")).toHaveProp("size", spacing.xl);
    });

    it("defaults to the primary icon colour", async () => {
        await render(<Icon name="home" />);
        expect(screen.getByTestId("icon-home")).toHaveProp(
            "color",
            icon.primary
        );
    });

    it("uses the size and colour it is given", async () => {
        await render(
            <Icon name="home" size={spacing.md} color={icon.secondary} />
        );
        const element = screen.getByTestId("icon-home");
        expect(element).toHaveProp("size", spacing.md);
        expect(element).toHaveProp("color", icon.secondary);
    });

    it("passes an accessibility label on to the icon", async () => {
        await render(<Icon name="alert-circle" accessibilityLabel="Warning" />);
        expect(screen.getByLabelText("Warning")).toBeTruthy();
    });

    it("can be hidden from screen readers", async () => {
        await render(<Icon name="home" accessibilityElementsHidden />);
        expect(screen.queryByTestId("icon-home")).toBeNull();
        expect(
            screen.getByTestId("icon-home", { includeHiddenElements: true })
        ).toHaveProp("accessibilityElementsHidden", true);
    });
});
