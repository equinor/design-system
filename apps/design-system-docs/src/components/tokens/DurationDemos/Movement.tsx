import { useState } from 'react'

import { useMotion } from './motionStore'

import './duration-demos.css'

/**
 * A marker that moves from one end of a track to the other over the short step. The track and the
 * marker are illustrations and do not reproduce any EDS component.
 *
 * The button is a toggle: pressed means the marker is at the far end. Its label names that state
 * and stays the same, so a screen reader reads it with pressed or not pressed. The marker moves with
 * `translate` on a wrapper as wide as the track minus the marker, so 100% of the wrapper's own width
 * takes the marker exactly to the end without animating a layout property.
 */
export function Movement() {
  const motion = useMotion()
  const [atEnd, setAtEnd] = useState(false)

  return (
    <div
      className="docs-duration-demo docs-duration-movement"
      data-motion={motion}
      data-position={atEnd ? 'end' : 'start'}
    >
      <div className="docs-duration-movement__track" aria-hidden="true">
        <div className="docs-duration-movement__runner">
          <span className="docs-duration-movement__marker" />
        </div>
      </div>
      <button
        type="button"
        className="docs-duration-control"
        aria-pressed={atEnd}
        onClick={() => setAtEnd((value) => !value)}
      >
        Marker at the end
      </button>
    </div>
  )
}

Movement.displayName = 'Movement'
