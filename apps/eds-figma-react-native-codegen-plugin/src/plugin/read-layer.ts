/**
 * Reads the style of the selected layer from Figma: fills, strokes, corner
 * radius, auto layout, sizing and text, each with the variable bound to it.
 * The result is plain data for `formatStyle` in `src/core/style.ts`.
 */
import {
  borderWidthEntries,
  hexColour,
  paddingEntries,
  radiusEntries,
  type LayerStyle,
  type Side,
  type StyleEntry,
} from '../core/style'
import type { VariableRef } from '../core/token-paths'

/** Looks a variable up once per run; a layer often binds the same one many times. */
export class Variables {
  private cache = new Map<string, Promise<VariableRef | undefined>>()

  get(alias: VariableAlias | undefined): Promise<VariableRef | undefined> {
    if (!alias) return Promise.resolve(undefined)
    let found = this.cache.get(alias.id)
    if (!found) {
      found = figma.variables.getVariableByIdAsync(alias.id).then((variable) =>
        variable
          ? {
              name: variable.name,
              web: variable.codeSyntax.WEB,
              ios: variable.codeSyntax.iOS,
            }
          : undefined,
      )
      this.cache.set(alias.id, found)
    }
    return found
  }
}

type Bindings = {
  readonly [field: string]: VariableAlias | VariableAlias[] | undefined
}

/** A node-level binding; text fields hold one alias per range, so take the first. */
function alias(
  bindings: Bindings | undefined,
  field: string,
): VariableAlias | undefined {
  const bound = bindings?.[field]
  return Array.isArray(bound) ? bound[0] : bound
}

const VECTOR_TYPES = new Set([
  'VECTOR',
  'BOOLEAN_OPERATION',
  'STAR',
  'POLYGON',
  'LINE',
])

function visibleFills(
  paints: ReadonlyArray<Paint> | PluginAPI['mixed'],
): Paint[] | null {
  if (paints === figma.mixed) return null
  return paints.filter((paint) => paint.visible !== false)
}

/** The colour entry for the top visible fill or stroke, and notes for the rest. */
async function paintEntry(
  property: string,
  what: string,
  paints: Paint[],
  variables: Variables,
  notes: string[],
): Promise<StyleEntry[]> {
  if (paints.length === 0) return []
  const top = paints[paints.length - 1]
  if (paints.length > 1)
    notes.push(
      `${paints.length} ${what}s in Figma, only the top one is converted`,
    )
  if (top.type !== 'SOLID') {
    notes.push(
      `${what}: ${top.type.toLowerCase().replace(/_/g, ' ')} is not converted`,
    )
    return []
  }
  const opacity = top.opacity ?? 1
  const variable = await variables.get(top.boundVariables?.color)
  return [
    {
      property,
      value: hexColour(top.color, opacity),
      variable,
      tokenValue: true,
      note:
        variable && opacity < 1
          ? `${what} opacity ${Math.round(opacity * 100)}% in Figma`
          : undefined,
    },
  ]
}

async function side(
  value: number,
  binding: VariableAlias | undefined,
  variables: Variables,
): Promise<Side> {
  return { value, variable: await variables.get(binding) }
}

async function readFillsAndStrokes(
  node: SceneNode,
  variables: Variables,
  notes: string[],
): Promise<StyleEntry[]> {
  const entries: StyleEntry[] = []
  const bindings = node.boundVariables as Bindings | undefined

  if ('fills' in node) {
    const fills = visibleFills(node.fills)
    if (fills === null) notes.push('Mixed fills are not converted')
    else {
      // An icon's colour sits on its vector, which takes `color`, not a background.
      const property = VECTOR_TYPES.has(node.type) ? 'color' : 'backgroundColor'
      entries.push(
        ...(await paintEntry(property, 'fill', fills, variables, notes)),
      )
    }
  }

  if ('strokes' in node) {
    const strokes = node.strokes.filter((paint) => paint.visible !== false)
    if (strokes.length > 0) {
      entries.push(
        ...(await paintEntry(
          'borderColor',
          'stroke',
          strokes,
          variables,
          notes,
        )),
      )
      // Binding the stroke weight in Figma's panel may bind each side or the
      // weight as a whole, so a side falls back to the whole.
      const weight = alias(bindings, 'strokeWeight')
      const sides =
        'strokeTopWeight' in node
          ? await Promise.all([
              side(
                node.strokeTopWeight,
                alias(bindings, 'strokeTopWeight') ?? weight,
                variables,
              ),
              side(
                node.strokeRightWeight,
                alias(bindings, 'strokeRightWeight') ?? weight,
                variables,
              ),
              side(
                node.strokeBottomWeight,
                alias(bindings, 'strokeBottomWeight') ?? weight,
                variables,
              ),
              side(
                node.strokeLeftWeight,
                alias(bindings, 'strokeLeftWeight') ?? weight,
                variables,
              ),
            ])
          : node.strokeWeight !== figma.mixed
            ? await Promise.all(
                [0, 1, 2, 3].map(() =>
                  side(node.strokeWeight as number, weight, variables),
                ),
              )
            : null
      if (sides) {
        const [top, right, bottom, left] = sides
        entries.push(...borderWidthEntries({ top, right, bottom, left }))
      }
      if ('dashPattern' in node && node.dashPattern.length > 0)
        entries.push({ property: 'borderStyle', value: 'dashed' })
      if ('strokeAlign' in node && node.strokeAlign !== 'INSIDE')
        notes.push(
          `Figma draws the stroke ${node.strokeAlign === 'CENTER' ? 'centred on' : 'outside'} the edge; React Native draws it inside`,
        )
    }
  }
  return entries
}

async function readRadius(
  node: SceneNode,
  variables: Variables,
): Promise<StyleEntry[]> {
  if (!('cornerRadius' in node)) return []
  const bindings = node.boundVariables as Bindings | undefined
  if ('topLeftRadius' in node) {
    const [topLeft, topRight, bottomRight, bottomLeft] = await Promise.all([
      side(
        node.topLeftRadius,
        alias(bindings, 'topLeftRadius') ?? alias(bindings, 'cornerRadius'),
        variables,
      ),
      side(
        node.topRightRadius,
        alias(bindings, 'topRightRadius') ?? alias(bindings, 'cornerRadius'),
        variables,
      ),
      side(
        node.bottomRightRadius,
        alias(bindings, 'bottomRightRadius') ?? alias(bindings, 'cornerRadius'),
        variables,
      ),
      side(
        node.bottomLeftRadius,
        alias(bindings, 'bottomLeftRadius') ?? alias(bindings, 'cornerRadius'),
        variables,
      ),
    ])
    return radiusEntries({ topLeft, topRight, bottomRight, bottomLeft })
  }
  // Mixed corners, or a node type that has no radius of its own.
  if (typeof node.cornerRadius !== 'number') return []
  const radius = await side(
    node.cornerRadius,
    alias(bindings, 'cornerRadius'),
    variables,
  )
  return radiusEntries({
    topLeft: radius,
    topRight: radius,
    bottomRight: radius,
    bottomLeft: radius,
  })
}

const JUSTIFY: Record<string, string | undefined> = {
  MIN: undefined, // flex-start is the default
  CENTER: 'center',
  MAX: 'flex-end',
  SPACE_BETWEEN: 'space-between',
}

const ALIGN: Record<string, string> = {
  // React Native stretches by default, so the start has to be written.
  MIN: 'flex-start',
  CENTER: 'center',
  MAX: 'flex-end',
  BASELINE: 'baseline',
}

async function readAutoLayout(
  node: SceneNode,
  variables: Variables,
  notes: string[],
): Promise<StyleEntry[]> {
  if (!('layoutMode' in node) || node.layoutMode === 'NONE') return []
  if (node.layoutMode === 'GRID') {
    notes.push('Grid auto layout is not converted')
    return []
  }
  const bindings = node.boundVariables as Bindings | undefined
  const entries: StyleEntry[] = [
    {
      property: 'flexDirection',
      value: node.layoutMode === 'HORIZONTAL' ? 'row' : 'column',
    },
  ]
  const [top, right, bottom, left] = await Promise.all([
    side(node.paddingTop, alias(bindings, 'paddingTop'), variables),
    side(node.paddingRight, alias(bindings, 'paddingRight'), variables),
    side(node.paddingBottom, alias(bindings, 'paddingBottom'), variables),
    side(node.paddingLeft, alias(bindings, 'paddingLeft'), variables),
  ])
  entries.push(...paddingEntries({ top, right, bottom, left }))

  const justify = JUSTIFY[node.primaryAxisAlignItems]
  if (justify) entries.push({ property: 'justifyContent', value: justify })
  entries.push({
    property: 'alignItems',
    value: ALIGN[node.counterAxisAlignItems],
  })

  // With space-between Figma ignores the gap ("Auto"), so none is written.
  if (node.primaryAxisAlignItems !== 'SPACE_BETWEEN') {
    const gap = await side(
      node.itemSpacing,
      alias(bindings, 'itemSpacing'),
      variables,
    )
    if (node.layoutWrap === 'WRAP') {
      entries.push({ property: 'flexWrap', value: 'wrap' })
      const rowGap =
        node.counterAxisSpacing === null
          ? gap
          : await side(
              node.counterAxisSpacing,
              alias(bindings, 'counterAxisSpacing'),
              variables,
            )
      if (gap.value !== 0 || gap.variable)
        entries.push({ property: 'columnGap', ...gap, tokenValue: true })
      if (rowGap.value !== 0 || rowGap.variable)
        entries.push({ property: 'rowGap', ...rowGap, tokenValue: true })
    } else if (gap.value !== 0 || gap.variable) {
      entries.push({ property: 'gap', ...gap, tokenValue: true })
    }
  }
  return entries
}

async function readSizing(
  node: SceneNode,
  variables: Variables,
  notes: string[],
): Promise<StyleEntry[]> {
  const entries: StyleEntry[] = []
  const bindings = node.boundVariables as Bindings | undefined
  const parent = node.parent
  const parentAxis =
    parent &&
    'layoutMode' in parent &&
    (parent.layoutMode === 'HORIZONTAL' || parent.layoutMode === 'VERTICAL')
      ? parent.layoutMode
      : null

  if ('layoutPositioning' in node && node.layoutPositioning === 'ABSOLUTE') {
    entries.push({ property: 'position', value: 'absolute' })
    notes.push('Absolute position: the offsets are not converted')
  }

  if ('layoutSizingHorizontal' in node) {
    const axes = [
      {
        sizing: node.layoutSizingHorizontal,
        property: 'width',
        value: node.width,
        axis: 'HORIZONTAL',
      },
      {
        sizing: node.layoutSizingVertical,
        property: 'height',
        value: node.height,
        axis: 'VERTICAL',
      },
    ]
    for (const { sizing, property, value, axis } of axes) {
      // A text layer that grows with its text reports HUG on that axis too.
      if (sizing === 'HUG') continue
      if (sizing === 'FILL') {
        entries.push(
          parentAxis === axis
            ? { property: 'flex', value: 1 }
            : { property: 'alignSelf', value: 'stretch' },
        )
        continue
      }
      entries.push({
        property,
        value,
        variable: await variables.get(alias(bindings, property)),
      })
    }
  }

  if ('minWidth' in node) {
    const limits = [
      ['minWidth', node.minWidth],
      ['maxWidth', node.maxWidth],
      ['minHeight', node.minHeight],
      ['maxHeight', node.maxHeight],
    ] as const
    for (const [property, value] of limits)
      if (value !== null)
        entries.push({
          property,
          value,
          variable: await variables.get(alias(bindings, property)),
        })
  }
  return entries
}

async function readText(
  node: TextNode,
  variables: Variables,
  notes: string[],
): Promise<{ entries: StyleEntry[]; textStyle?: string }> {
  const segments = node.getStyledTextSegments([
    'fontSize',
    'fontName',
    'fontWeight',
    'lineHeight',
    'letterSpacing',
    'fills',
    'textStyleId',
    'textCase',
    'textDecoration',
    'boundVariables',
  ])
  if (segments.length === 0) return { entries: [] }
  if (segments.length > 1)
    notes.push(
      `The text has ${segments.length} differently styled ranges; this is the first`,
    )
  const segment = segments[0]

  // A text style holds the bindings of the type it sets; a layer without one holds its own.
  let source: {
    fontSize: number
    fontName: FontName
    lineHeight: LineHeight
    letterSpacing: LetterSpacing
    boundVariables?: Bindings
  } = segment as typeof segment & { boundVariables?: Bindings }
  let textStyle: string | undefined
  if (segment.textStyleId) {
    const style = await figma.getStyleByIdAsync(segment.textStyleId)
    if (style && style.type === 'TEXT') {
      textStyle = style.name
      source = style as TextStyle & { boundVariables?: Bindings }
    }
  }
  const bindings = source.boundVariables
  const entries: StyleEntry[] = []

  entries.push({
    property: 'fontFamily',
    value: source.fontName.family,
    variable: await variables.get(alias(bindings, 'fontFamily')),
    tokenValue: true,
  })
  entries.push({
    property: 'fontSize',
    value: source.fontSize,
    variable: await variables.get(alias(bindings, 'fontSize')),
    tokenValue: true,
  })
  entries.push({
    property: 'fontWeight',
    value: String(segment.fontWeight),
    variable: await variables.get(
      alias(bindings, 'fontWeight') ?? alias(bindings, 'fontStyle'),
    ),
    tokenValue: true,
  })

  const lineHeight = source.lineHeight
  if (lineHeight.unit !== 'AUTO') {
    const pixels =
      lineHeight.unit === 'PIXELS'
        ? lineHeight.value
        : (source.fontSize * lineHeight.value) / 100
    entries.push({
      property: 'lineHeight',
      value: pixels,
      variable: await variables.get(alias(bindings, 'lineHeight')),
      tokenValue: true,
      note:
        lineHeight.unit === 'PERCENT'
          ? `${lineHeight.value}% in Figma`
          : undefined,
    })
  }

  const spacing = source.letterSpacing
  const spacingPixels =
    spacing.unit === 'PIXELS'
      ? spacing.value
      : (source.fontSize * spacing.value) / 100
  const spacingVariable = await variables.get(alias(bindings, 'letterSpacing'))
  if (spacingPixels !== 0 || spacingVariable)
    entries.push({
      property: 'letterSpacing',
      value: spacingPixels,
      variable: spacingVariable,
      tokenValue: true,
    })

  const fills = segment.fills.filter((paint) => paint.visible !== false)
  entries.push(
    ...(await paintEntry('color', 'text fill', fills, variables, notes)),
  )

  if (node.textAlignHorizontal !== 'LEFT')
    entries.push({
      property: 'textAlign',
      value:
        node.textAlignHorizontal === 'JUSTIFIED'
          ? 'justify'
          : node.textAlignHorizontal.toLowerCase(),
    })
  if (segment.textCase === 'UPPER')
    entries.push({ property: 'textTransform', value: 'uppercase' })
  if (segment.textCase === 'LOWER')
    entries.push({ property: 'textTransform', value: 'lowercase' })
  if (segment.textCase === 'TITLE')
    entries.push({ property: 'textTransform', value: 'capitalize' })
  if (segment.textDecoration === 'UNDERLINE')
    entries.push({ property: 'textDecorationLine', value: 'underline' })
  if (segment.textDecoration === 'STRIKETHROUGH')
    entries.push({ property: 'textDecorationLine', value: 'line-through' })

  return { entries, textStyle }
}

/** The name for the style key: a variant is named after its component set. */
function layerName(node: SceneNode): string {
  if (node.type === 'COMPONENT' && node.parent?.type === 'COMPONENT_SET')
    return node.parent.name
  return node.name
}

export async function readLayer(node: SceneNode): Promise<LayerStyle> {
  const variables = new Variables()
  const notes: string[] = []
  const entries: StyleEntry[] = []
  let textStyle: string | undefined

  if (node.type === 'TEXT') {
    const text = await readText(node, variables, notes)
    entries.push(...text.entries)
    textStyle = text.textStyle
  } else {
    entries.push(...(await readFillsAndStrokes(node, variables, notes)))
    entries.push(...(await readRadius(node, variables)))
    entries.push(...(await readAutoLayout(node, variables, notes)))
  }
  entries.push(...(await readSizing(node, variables, notes)))

  if ('opacity' in node && node.opacity < 1) {
    const bindings = node.boundVariables as Bindings | undefined
    entries.push({
      property: 'opacity',
      value: node.opacity,
      variable: await variables.get(alias(bindings, 'opacity')),
    })
  }
  if ('effects' in node && node.effects.some((effect) => effect.visible)) {
    const style =
      'effectStyleId' in node && node.effectStyleId
        ? await figma.getStyleByIdAsync(node.effectStyleId)
        : null
    notes.push(
      style
        ? `Effect style ${style.name} is not converted`
        : 'Effects are not converted',
    )
  }
  if (!node.visible) notes.push('The layer is hidden in Figma')

  return { name: layerName(node), entries, notes, textStyle }
}
