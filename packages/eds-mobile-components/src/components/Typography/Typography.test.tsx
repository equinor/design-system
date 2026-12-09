import React from "react";
import { theme } from "@equinor/eds-tokens/next/ts/light-compact";
import { StyleProp, StyleSheet, TextStyle } from "react-native";
import type { TestInstance } from "test-renderer";
import { render, screen } from "test-utils";
import { Typography } from "./index";

// test-utils renders with the provider's `comfortable` density, which is the
// export's `compact`.
const { fontFamily, fontWeight, text, typography } = theme;

const flattenStyle = (element: TestInstance) =>
    StyleSheet.flatten(element.props.style as StyleProp<TextStyle>);

describe("Typography", () => {
    it("renders the given text", async () => {
        await render(<Typography>Hello world</Typography>);
        expect(screen.getByText("Hello world")).toBeTruthy();
    });

    it("forwards text props such as numberOfLines", async () => {
        await render(<Typography numberOfLines={2}>Hello world</Typography>);
        expect(screen.getByText("Hello world")).toHaveProp(
            "numberOfLines",
            2
        );
    });

    it("uses the label tokens, the UI family and the primary text colour", async () => {
        await render(<Typography size="md">Hello world</Typography>);
        expect(flattenStyle(screen.getByText("Hello world"))).toMatchObject({
            fontFamily: fontFamily.ui,
            fontSize: typography.label.md.fontSize,
            lineHeight: typography.label.md.lineHeight,
            fontWeight: fontWeight.normal,
            color: text.primary,
        });
    });

    it("defaults to the lg size", async () => {
        await render(<Typography>Hello world</Typography>);
        expect(flattenStyle(screen.getByText("Hello world"))).toMatchObject({
            fontSize: typography.label.lg.fontSize,
        });
    });

    it.each([
        ["normal", fontWeight.normal],
        ["medium", fontWeight.medium],
        ["bold", fontWeight.bold],
    ] as const)("sets the %s weight from the weight tokens", async (weight, expected) => {
        await render(<Typography weight={weight}>Hello world</Typography>);
        expect(flattenStyle(screen.getByText("Hello world"))?.fontWeight).toBe(
            expected
        );
    });

    it("merges a caller style after its own", async () => {
        await render(
            <Typography size="md" style={{ color: "red" }}>
                Hello world
            </Typography>
        );
        expect(flattenStyle(screen.getByText("Hello world"))).toMatchObject({
            color: "red",
            fontSize: typography.label.md.fontSize,
        });
    });
});

describe("Typography.Header", () => {
    it("renders the given text", async () => {
        await render(<Typography.Header>Page title</Typography.Header>);
        expect(screen.getByText("Page title")).toBeTruthy();
    });

    it("forwards text props such as numberOfLines", async () => {
        await render(
            <Typography.Header numberOfLines={1}>
                Page title
            </Typography.Header>
        );
        expect(screen.getByText("Page title")).toHaveProp(
            "numberOfLines",
            1
        );
    });

    it("uses the header tokens and the header family", async () => {
        await render(
            <Typography.Header size="lg">Page title</Typography.Header>
        );
        expect(flattenStyle(screen.getByText("Page title"))).toMatchObject({
            fontFamily: fontFamily.header,
            fontSize: typography.header.lg.fontSize,
            lineHeight: typography.header.lg.lineHeight,
            color: text.primary,
        });
    });

    it("has one weight, medium, at every size", async () => {
        await render(
            <>
                <Typography.Header size="xs">Small</Typography.Header>
                <Typography.Header size="fourXl">Large</Typography.Header>
            </>
        );
        expect(flattenStyle(screen.getByText("Small"))?.fontWeight).toBe(
            fontWeight.medium
        );
        expect(flattenStyle(screen.getByText("Large"))?.fontWeight).toBe(
            fontWeight.medium
        );
    });

    it("defaults to the xl size", async () => {
        await render(<Typography.Header>Page title</Typography.Header>);
        expect(flattenStyle(screen.getByText("Page title"))).toMatchObject({
            fontSize: typography.header.xl.fontSize,
        });
    });
});

describe("Typography.Body", () => {
    it("renders the given text", async () => {
        await render(<Typography.Body>Some text</Typography.Body>);
        expect(screen.getByText("Some text")).toBeTruthy();
    });

    it("uses the body tokens and the UI family", async () => {
        await render(<Typography.Body size="lg">Some text</Typography.Body>);
        expect(flattenStyle(screen.getByText("Some text"))).toMatchObject({
            fontFamily: fontFamily.ui,
            fontSize: typography.body.lg.fontSize,
            lineHeight: typography.body.lg.lineHeight,
            fontWeight: fontWeight.normal,
            color: text.primary,
        });
    });

    it("has taller lines than Typography at the same size", async () => {
        await render(
            <>
                <Typography size="md">Label</Typography>
                <Typography.Body size="md">Body</Typography.Body>
            </>
        );
        const label = Number(
            flattenStyle(screen.getByText("Label"))?.lineHeight
        );
        const body = Number(
            flattenStyle(screen.getByText("Body"))?.lineHeight
        );
        expect(body).toBeGreaterThan(label);
    });

    it("sets the bold weight from the weight tokens", async () => {
        await render(<Typography.Body weight="bold">Some text</Typography.Body>);
        expect(flattenStyle(screen.getByText("Some text"))?.fontWeight).toBe(
            fontWeight.bold
        );
    });

    it("defaults to the md size", async () => {
        await render(<Typography.Body>Some text</Typography.Body>);
        expect(flattenStyle(screen.getByText("Some text"))).toMatchObject({
            fontSize: typography.body.md.fontSize,
        });
    });
});
