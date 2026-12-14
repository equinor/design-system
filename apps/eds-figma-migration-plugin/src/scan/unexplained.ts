/**
 * The safety net of the scan: finds the layer that reads a legacy collection
 * when no unit the scan collected explains it.
 *
 * Figma lists in `node.resolvedVariableModes` every collection that a value
 * on the layer or on any layer below it reads, alias chains included (Core
 * Components, 2026-11-27: the logo in `.Component Card [EDS]` and every
 * layer above it list `🌗 Color scheme`, Semantic, Color Light, Color Dark
 * and Internal Helper Variables, while its sibling and the layers inside it
 * do not). An explicit mode does not make a layer, or the layers below it,
 * list its collection: `Frame 12` sets `color-scheme: dark` and lists no
 * `color-scheme`, and `Frame 8` lists no Internal Helper Variables under a
 * variant that sets a mode of it. So a layer that lists a legacy collection
 * which no unit on it explains and none of its children lists is the layer
 * where the read happens, through something the scan does not follow, such
 * as a style.
 *
 * Kept free of Figma so the tests can run it: the scanner reads the lists
 * and works out what each unit explains (src/plugin/scan/collect.ts), and
 * this function compares them.
 */

export type ReadCheck = {
  /** The legacy collections the layer lists in `resolvedVariableModes` */
  listed: readonly string[]
  /**
   * The legacy collections the units on the layer explain: what the legacy
   * values among them read, alias chains in every mode included. A legacy
   * mode is no read, so it explains nothing.
   */
  read: readonly string[]
  /** The legacy collections its children list */
  children: readonly string[]
}

/**
 * The legacy collections the layer reads that nothing the scan collected
 * explains: listed by the layer, explained by none of its units, and listed
 * by none of its children. Empty when every read is explained.
 */
export function unexplainedReads({
  listed,
  read,
  children,
}: ReadCheck): string[] {
  const explained = new Set([...read, ...children])
  return [...new Set(listed)].filter((key) => !explained.has(key))
}
