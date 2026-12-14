/**
 * How an Indirect value reads the legacy libraries: the variable on the
 * layers, where it is, and for each mode of its collection that reaches a
 * legacy variable the chain down to it, with the legacy steps marked, then
 * the ways to fix it. Changes shows it in an open Indirect row and in the
 * row's reason dialog, so a designer sees which variable and which modes
 * make Figma list a legacy collection on the layer.
 */
import { indirectSource } from '../../scan/classify'
import type { IndirectRecord } from '../../scan/types'
import { canRealias, FIX_IN_LIBRARY_LABEL, REALIAS_LABEL } from '../targets'

export function IndirectChain({ indirect }: { indirect: IndirectRecord }) {
  const { name, collectionName } = indirect.variable
  const count = indirect.modes.length
  const realias = canRealias(indirect)
  return (
    <div className="indirect-chain">
      <p>
        <strong>{name}</strong>{' '}
        {indirect.remote
          ? `is from ${indirectSource(indirect)}`
          : `is in this file, in ${collectionName}`}
        , and it aliases legacy variables in{' '}
        {count === 1 ? 'this mode' : `these ${count} modes`}:
      </p>
      <ul className="indirect-modes">
        {indirect.modes.map((mode) => (
          <li key={mode.modeId}>
            <strong>{mode.modeName}</strong>
            {mode.inForce ? ' (in force on the layer)' : ''}: {name}
            {mode.steps.map((step) => (
              <span key={step.id}>
                {' → '}
                {step.name}{' '}
                <span className={step.legacy ? 'indirect-legacy' : 'muted'}>
                  ({step.collectionName || 'unknown collection'}
                  {step.legacy ? ', legacy' : ''})
                </span>
              </span>
            ))}
            {realias && mode.target && (
              <span className="muted"> Re-alias gives {mode.target}.</span>
            )}
          </li>
        ))}
      </ul>
      <p className="muted">
        An EDS Beta variable from the picker is bound on the layer instead of{' '}
        {name}, so the layer no longer reads {name} or the modes of{' '}
        {collectionName}.{' '}
        {realias
          ? `${REALIAS_LABEL}, on the row, changes ${name} in this file instead, so every layer that uses it changes, also outside the scan.`
          : indirect.remote
            ? `${FIX_IN_LIBRARY_LABEL} leaves it to the owner of the library, and the value counts as Indirect until then.`
            : `The plugin has no EDS Beta proposal for every mode of ${name}, so it cannot re-alias it.`}
      </p>
    </div>
  )
}
