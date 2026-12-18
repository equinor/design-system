import { useCallback, useState } from "react";
import type { LayoutChangeEvent, PressableProps } from "react-native";
import { getHitSlop } from "./utility";

/**
 * Measures a button and returns the `hitSlop` that makes its touch target at
 * least 44 by 44 points, whatever the density makes of its size.
 *
 * Pass the caller's own `onLayout` so it still gets called.
 */
export const useMinimumHitSlop = (onLayout?: PressableProps["onLayout"]) => {
    const [size, setSize] = useState<{ width: number; height: number } | null>(
        null
    );

    const handleLayout = useCallback(
        (event: LayoutChangeEvent) => {
            const { width, height } = event.nativeEvent.layout;
            setSize((previous) =>
                previous?.width === width && previous.height === height
                    ? previous
                    : { width, height }
            );
            onLayout?.(event);
        },
        [onLayout]
    );

    return { hitSlop: size ? getHitSlop(size) : undefined, handleLayout };
};
