import { useId, useState } from 'react'
import { chevron_down } from '@equinor/eds-icons'

import { Icon } from '@site/src/components/Icon'

import { useMotion } from './motionStore'

import './duration-demos.css'

/**
 * A panel that opens and closes over the medium step, with a chevron that turns over the same
 * duration. The button and the panel are illustrations and do not reproduce any EDS component.
 *
 * The panel animates `grid-template-rows` from `0fr` to `1fr`, which every current browser can
 * transition. While it is closed, `inert` keeps its content out of the tab order, and the CSS hides
 * it from the accessibility tree once the closing transition has finished, so the content stays
 * visible while it shrinks.
 */
export function ExpandCollapse() {
  const motion = useMotion()
  const [open, setOpen] = useState(false)
  const panelId = useId()

  return (
    <div
      className="docs-duration-demo docs-duration-expand"
      data-motion={motion}
      data-open={open || undefined}
    >
      <button
        type="button"
        className="docs-duration-control"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((value) => !value)}
      >
        Details
        <Icon data={chevron_down} className="docs-duration-expand__chevron" />
      </button>
      <div id={panelId} className="docs-duration-expand__panel" inert={!open}>
        <div className="docs-duration-expand__clip">
          <p className="docs-duration-expand__body">
            The panel grows to the height of this text over the medium step, and
            shrinks back over the same duration when you close it. The chevron
            turns while the panel moves.
          </p>
        </div>
      </div>
    </div>
  )
}

ExpandCollapse.displayName = 'ExpandCollapse'
