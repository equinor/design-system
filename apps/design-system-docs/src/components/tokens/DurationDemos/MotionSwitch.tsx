import { setMotion, useMotion } from './motionStore'
import type { Motion } from './motionStore'

import './duration-demos.css'

const OPTIONS: Array<{ value: Motion; label: string }> = [
  { value: 'standard', label: 'Standard' },
  { value: 'reduced', label: 'Reduced' },
]

/**
 * The Standard / Reduced switch for the duration examples. One switch governs every example on the
 * page, through the store in motionStore.ts. It starts at the reader's operating system setting and
 * keeps their choice until the page is reloaded.
 *
 * It has the look of the DensitySwitch control on the typography and spacing pages, with tokens in
 * place of its inline values.
 */
export function MotionSwitch() {
  const motion = useMotion()

  return (
    <div className="docs-motion-switch" role="group" aria-label="Motion">
      {OPTIONS.map(({ value, label }) => (
        <button
          key={value}
          type="button"
          className="docs-duration-control"
          aria-pressed={motion === value}
          onClick={() => setMotion(value)}
        >
          {label}
        </button>
      ))}
    </div>
  )
}

MotionSwitch.displayName = 'MotionSwitch'
