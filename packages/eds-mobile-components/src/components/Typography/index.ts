import { TypographyBody, type TypographyBodyProps } from "./TypographyBody";
import {
    TypographyHeader,
    type TypographyHeaderProps,
} from "./TypographyHeader";
import { TypographyUI, type TypographyUIProps } from "./TypographyUI";

type ExtendedTypography = typeof TypographyUI & {
    /**
     * Header typography variant, used for titles and headings.
     */
    Header: typeof TypographyHeader;
    /**
     * Body typography variant, used for text that wraps over several lines.
     */
    Body: typeof TypographyBody;
};

const Typography = TypographyUI as ExtendedTypography;
Typography.Header = TypographyHeader;
Typography.Body = TypographyBody;

export { Typography };
export type { TypographyBodyProps, TypographyHeaderProps, TypographyUIProps };
