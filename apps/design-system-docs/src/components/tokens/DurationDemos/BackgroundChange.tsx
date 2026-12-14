import { useMotion } from './motionStore'

import './duration-demos.css'

/** The tiles, in the order they sit. duration-demos.css maps each step to its duration. */
const TILES = [
  { step: 'none', label: 'No transition (0s)' },
  { step: 'short', label: 'Short' },
  { step: 'medium', label: 'Medium' },
] as const

/**
 * Three identical tiles whose fill changes on hover, keyboard focus and press, over no time, the
 * short step and the medium step. The tiles are illustrations and do not reproduce any EDS
 * component.
 *
 * Each tile is a button, so it can take keyboard focus, and focus gives the same fill as hover. The
 * buttons do nothing when pressed beyond showing the pressed fill.
 */
export function BackgroundChange() {
  const motion = useMotion()

  return (
    <div
      className="docs-duration-demo docs-duration-background"
      data-motion={motion}
    >
      {TILES.map(({ step, label }) => (
        <button
          key={step}
          type="button"
          className="docs-duration-background__tile"
          data-step={step}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

BackgroundChange.displayName = 'BackgroundChange'
