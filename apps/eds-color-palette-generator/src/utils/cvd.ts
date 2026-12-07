import Color from 'colorjs.io'

export type CVDType =
  'none' | 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia'

export const CVD_OPTIONS: { key: CVDType; label: string }[] = [
  { key: 'none', label: 'Normal vision' },
  { key: 'protanopia', label: 'Protanopia (no red)' },
  { key: 'deuteranopia', label: 'Deuteranopia (no green)' },
  { key: 'tritanopia', label: 'Tritanopia (no blue)' },
  { key: 'achromatopsia', label: 'Achromatopsia (greyscale)' },
]

/** The three dichromacies used for generation-time distinctness scoring. */
export const CVD_DICHROMACIES = [
  'protanopia',
  'deuteranopia',
  'tritanopia',
] as const

/** A 3×3 matrix, row by row, that maps linear RGB to linear RGB. */
export type CVDMatrix = readonly [
  readonly [number, number, number],
  readonly [number, number, number],
  readonly [number, number, number],
]

/** Relative luminance weights of linear sRGB (IEC 61966-2-1). */
const LUMINANCE: CVDMatrix[number] = [0.2126, 0.7152, 0.0722]

/**
 * Colour-vision-deficiency simulation matrices, applied to linear RGB.
 *
 * The three dichromacies are the severity 1.0 matrices from Machado, Oliveira
 * and Fernandes, "A Physiologically-based Model for Simulation of Color
 * Vision Deficiency", IEEE Transactions on Visualization and Computer
 * Graphics 15(6), 2009. The model is defined in linear RGB, so the matrices
 * are applied to linear values, not to gamma-encoded sRGB.
 *
 * Achromatopsia is not part of that model. It is simulated as the relative
 * luminance of the colour, also in linear RGB, so that every channel gets the
 * same grey.
 *
 * The numeric check (simulateCVD) and the on-screen preview (CVDFilter) both
 * use these matrices, so the preview shows what the check measures.
 */
export const CVD_MATRICES: Record<Exclude<CVDType, 'none'>, CVDMatrix> = {
  protanopia: [
    [0.152286, 1.052583, -0.204868],
    [0.114503, 0.786281, 0.099216],
    [-0.003882, -0.048116, 1.051998],
  ],
  deuteranopia: [
    [0.367322, 0.860646, -0.227968],
    [0.280085, 0.672501, 0.047413],
    [-0.01182, 0.04294, 0.968881],
  ],
  tritanopia: [
    [1.255528, -0.076749, -0.178779],
    [-0.078411, 0.930809, 0.147602],
    [0.004733, 0.691367, 0.3039],
  ],
  achromatopsia: [LUMINANCE, LUMINANCE, LUMINANCE],
}

/**
 * The `values` of an SVG `feColorMatrix` (4×5, row by row) for a CVD type:
 * the 3×3 matrix with no offset, and alpha passed through. The filter has to
 * run with `color-interpolation-filters="linearRGB"` to match simulateCVD.
 */
export function cvdFilterValues(type: Exclude<CVDType, 'none'>): string {
  const rows = CVD_MATRICES[type].map((row) => [...row, 0, 0].join(' '))
  return [...rows, '0 0 0 1 0'].join('  ')
}

const clamp01 = (n: number) => Math.min(1, Math.max(0, n))

/**
 * Numerically simulate how a colour appears under a given CVD type, so
 * distinguishability can be scored without a DOM. The colour is clamped to
 * sRGB, converted to linear RGB, multiplied by the type's matrix, clamped to
 * 0–1 and converted back to sRGB.
 * @param input - Colour string (any colorjs.io-supported format)
 * @param type - CVD type; 'none' returns the input unchanged
 * @returns a hex string; the input unchanged for 'none' or on error
 */
export function simulateCVD(input: string, type: CVDType): string {
  if (type === 'none') return input
  try {
    const srgb = new Color(input)
      .to('srgb')
      .coords.map((c) => clamp01(c ?? 0)) as [number, number, number]
    const [r, g, b] = new Color('srgb', srgb)
      .to('srgb-linear')
      .coords.map((c) => c ?? 0)
    const linear = CVD_MATRICES[type].map(([mr, mg, mb]) =>
      clamp01(mr * r + mg * g + mb * b),
    ) as [number, number, number]
    const out = new Color('srgb-linear', linear).to('srgb')
    out.alpha = 1
    return out.toString({ format: 'hex', collapse: false })
  } catch {
    return input
  }
}
