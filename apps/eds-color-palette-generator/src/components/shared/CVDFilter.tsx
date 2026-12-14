import type { CSSProperties } from 'react'
import { cvdFilterValues, type CVDType } from '@/utils/cvd'

/**
 * Renders the SVG <filter> definition for a colour-vision-deficiency
 * simulation. Pair with {@link cvdFilterStyle} to apply it to any preview
 * region — reusable beyond the data-colour chart (status previews, swatches).
 */
export function CVDFilter({ type }: { type: CVDType }) {
  if (type === 'none') return null
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden>
      <defs>
        {/* simulateCVD applies the matrix to linear RGB, so the filter has to
            run in linearRGB too. That is the SVG default; the attribute is
            set anyway so the preview does not depend on the default. */}
        <filter id={`cvd-${type}`} colorInterpolationFilters="linearRGB">
          <feColorMatrix type="matrix" values={cvdFilterValues(type)} />
        </filter>
      </defs>
    </svg>
  )
}

/** The inline style that applies the matching CVD filter, or undefined. */
export function cvdFilterStyle(type: CVDType): CSSProperties | undefined {
  return type === 'none' ? undefined : { filter: `url(#cvd-${type})` }
}
