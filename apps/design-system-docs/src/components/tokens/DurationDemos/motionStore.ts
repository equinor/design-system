import { useSyncExternalStore } from 'react'

export type Motion = 'standard' | 'reduced'

const QUERY = '(prefers-reduced-motion: reduce)'

/**
 * What the reader picked with the Standard / Reduced switch. It stays null until they press one of
 * its buttons, and until then the examples follow the operating system setting.
 *
 * The choice lives in the module, so the switch can sit in one place on the page while every
 * example reads it, and the markdown headings between them stay top level, where the table of
 * contents finds them. Navigating within the site keeps the module in memory, so the choice is also
 * kept when the reader goes to another page and comes back, until the page is reloaded.
 */
let picked: Motion | null = null

const listeners = new Set<() => void>()

function subscribe(listener: () => void) {
  listeners.add(listener)

  // Keeps the examples in step with the operating system while the reader has not picked a value.
  // Once they have, getSnapshot returns their pick and the change has no effect.
  const media = window.matchMedia(QUERY)
  media.addEventListener('change', listener)

  return () => {
    listeners.delete(listener)
    media.removeEventListener('change', listener)
  }
}

function getSnapshot(): Motion {
  if (picked) return picked
  return window.matchMedia(QUERY).matches ? 'reduced' : 'standard'
}

/** The server cannot know the reader's setting, so it renders as if they have none. */
function getServerSnapshot(): Motion {
  return 'standard'
}

/** Sets the motion for every example on the page, and stops following the operating system. */
export function setMotion(motion: Motion) {
  picked = motion
  for (const listener of listeners) listener()
}

/** The motion the examples run with: the reader's pick, or else their operating system setting. */
export function useMotion(): Motion {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)
}
