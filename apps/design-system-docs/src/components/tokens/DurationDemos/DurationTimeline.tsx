import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'

import { useMotion } from './motionStore'
import type { Motion } from './motionStore'

import './duration-demos.css'

const STEPS = [
  { step: 'short', token: '--eds-duration-short' },
  { step: 'medium', token: '--eds-duration-medium' },
] as const

type Step = (typeof STEPS)[number]['step']

/**
 * Distance between the ticks on the scale, in milliseconds. Only the last tick carries the unit,
 * which keeps the labels apart on a phone.
 */
const TICK = 50

/** Turns a computed time value, such as `150ms` or `0.15s`, into milliseconds. */
function toMilliseconds(value: string): number | null {
  const match = /^(\d*\.?\d+)(ms|s)$/.exec(value.trim())
  if (!match) return null
  const amount = Number.parseFloat(match[1])
  return match[2] === 's' ? amount * 1000 : amount
}

/** The value beside a token name. Empty on the server, where nothing has been read yet. */
function describe(ms: number | undefined, motion: Motion) {
  if (ms === undefined) return ' '
  return motion === 'reduced' ? `${ms}ms, 0s with reduced motion` : `${ms}ms`
}

const percent = (part: number, whole: number) => `${(part / whole) * 100}%`

/**
 * The duration steps drawn on one millisecond scale. The bars are illustrations and do not
 * reproduce any EDS component.
 *
 * Each bar fills over its own token's duration with linear easing, so every bar grows at the same
 * speed and stops where its duration ends on the scale. Replay runs all of them again together.
 * Under Reduced the duration is 0s, so the bars appear at full width at once and Replay shows no
 * change.
 *
 * The values are read from the token bundle on the rendered element, as useResolvedValues does for
 * the token diagrams, so a changed token moves its bar, its label and the end of the scale without
 * anyone editing the page. The server renders the names only, and the values appear on hydration.
 */
export function DurationTimeline() {
  const motion = useMotion()
  const root = useRef<HTMLDivElement>(null)
  const [values, setValues] = useState<Partial<Record<Step, number>>>({})

  // Bumped by Replay. The bars are keyed on it, so each press mounts them again and their fill
  // animation starts from the beginning.
  const [run, setRun] = useState(0)

  useEffect(() => {
    const element = root.current
    if (!element) return
    const computed = getComputedStyle(element)
    const next: Partial<Record<Step, number>> = {}
    for (const { step, token } of STEPS) {
      const ms = toMilliseconds(computed.getPropertyValue(token))
      if (ms !== null) next[step] = ms
    }
    setValues(next)
  }, [])

  const resolved = Object.values(values)
  const largest = resolved.length > 0 ? Math.max(...resolved) : 0
  const end = Math.max(TICK, Math.ceil(largest / TICK) * TICK)
  const ticks =
    resolved.length > 0
      ? Array.from({ length: end / TICK + 1 }, (_, index) => index * TICK)
      : []
  // The two ends of the track are its own edges, so only the ticks between them get a line.
  const gridlines = ticks.filter((at) => at > 0 && at < end)

  return (
    <div
      ref={root}
      className="docs-duration-demo docs-duration-timeline"
      data-motion={motion}
    >
      <div className="docs-duration-timeline__rows">
        {STEPS.map(({ step, token }) => {
          const ms = values[step]
          return (
            <div key={step} className="docs-duration-timeline__row">
              <div className="docs-duration-timeline__label">
                <code className="docs-duration-timeline__name">{token}</code>
                <span className="docs-duration-timeline__value">
                  {describe(ms, motion)}
                </span>
              </div>
              <div className="docs-duration-timeline__track" aria-hidden="true">
                {gridlines.map((at) => (
                  <span
                    key={at}
                    className="docs-duration-timeline__gridline"
                    style={{ insetInlineStart: percent(at, end) }}
                  />
                ))}
                {ms === undefined ? null : (
                  <span
                    key={run}
                    className="docs-duration-timeline__bar"
                    style={
                      {
                        '--_extent': percent(ms, end),
                        '--_step-duration': `var(${token})`,
                      } as CSSProperties
                    }
                  />
                )}
              </div>
            </div>
          )
        })}
      </div>
      <div className="docs-duration-timeline__scale" aria-hidden="true">
        {ticks.map((at) => (
          <span
            key={at}
            className="docs-duration-timeline__tick"
            style={{ insetInlineStart: percent(at, end) }}
          >
            {at === end ? `${at}ms` : at}
          </span>
        ))}
      </div>
      <button
        type="button"
        className="docs-duration-control"
        onClick={() => setRun((count) => count + 1)}
      >
        Replay
      </button>
    </div>
  )
}

DurationTimeline.displayName = 'DurationTimeline'
