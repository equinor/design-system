import React, { useState } from 'react'
import { useColorMode } from '@docusaurus/theme-common'
import './dataviz-examples.css'
import './categorical-objects.css'

/**
 * Categorical colours on interactive objects, as data-visualisation.mdx
 * § Categorical colours on interactive objects describes: the fill is step 1,
 * and step 2 on hover and pressed; the border is step 4, and step 5 when
 * pressed; text is text.primary; disabled uses the disabled tokens of every
 * other control; focus adds the focus ring.
 *
 * The object types come from an influence diagram: each type keeps its shape
 * and its category hue in every state.
 */

type Shape = 'rectangle' | 'ellipse' | 'diamond' | 'note'

type ObjectType = {
  name: string
  category: number
  shape: Shape
  example: string
}

const DECISION: ObjectType = {
  name: 'Decision',
  category: 2,
  shape: 'rectangle',
  example: 'Drill well',
}
const UNCERTAINTY: ObjectType = {
  name: 'Uncertainty',
  category: 5,
  shape: 'ellipse',
  example: 'Oil price',
}
const VALUE: ObjectType = {
  name: 'Value',
  category: 3,
  shape: 'diamond',
  example: 'NPV',
}
const FACT: ObjectType = {
  name: 'Fact',
  category: 1,
  shape: 'note',
  example: 'Licence period',
}

const TYPES = [DECISION, UNCERTAINTY, VALUE, FACT]

const SIZE: Record<Shape, { width: number; height: number }> = {
  rectangle: { width: 112, height: 40 },
  ellipse: { width: 132, height: 44 },
  diamond: { width: 104, height: 64 },
  note: { width: 136, height: 40 },
}

const STATES = ['default', 'hover', 'pressed', 'focus', 'disabled'] as const
type State = (typeof STATES)[number]

/** The category's steps for each state, read by categorical-objects.css. */
function categoryVars(category: number): React.CSSProperties {
  const step = (s: number) =>
    `var(--eds-data-visualization-cat-${category}-${s})`
  return {
    '--_fill-default': step(1),
    '--_fill-hover': step(2),
    '--_stroke-default': step(4),
    '--_stroke-pressed': step(5),
  } as React.CSSProperties
}

/** The outline of each shape, inset by half the 1px stroke. */
function Outline({ shape }: { shape: Shape }) {
  const { width: w, height: h } = SIZE[shape]
  switch (shape) {
    case 'ellipse':
      return <ellipse cx={w / 2} cy={h / 2} rx={w / 2 - 0.5} ry={h / 2 - 0.5} />
    case 'diamond':
      return (
        <polygon
          points={`${w / 2},0.5 ${w - 0.5},${h / 2} ${w / 2},${h - 0.5} 0.5,${h / 2}`}
        />
      )
    case 'note': {
      const fold = 10
      return (
        <path
          d={`M0.5 0.5 H${w - fold} L${w - 0.5} ${fold} V${h - 0.5} H0.5 Z`}
        />
      )
    }
    default:
      return <rect x={0.5} y={0.5} width={w - 1} height={h - 1} rx={4} />
  }
}

/**
 * The shape and its label. `typeName` goes before the label as visually hidden
 * text, so a screen reader hears the type that the shape and the hue show. The
 * state table leaves it out, because its column headers name the types.
 */
function ObjectBody({
  shape,
  label,
  typeName,
}: {
  shape: Shape
  label: string
  typeName?: string
}) {
  const { width, height } = SIZE[shape]
  return (
    <>
      <svg
        className="dv-object__shape"
        viewBox={`0 0 ${width} ${height}`}
        width={width}
        height={height}
        aria-hidden="true"
        focusable="false"
      >
        <Outline shape={shape} />
      </svg>
      <span className="dv-object__label">
        {typeName && (
          <span className="dv-visually-hidden">{`${typeName}: `}</span>
        )}
        {label}
      </span>
    </>
  )
}

const STATE_LABEL: Record<State, string> = {
  default: 'Default',
  hover: 'Hover',
  pressed: 'Pressed',
  focus: 'Focus',
  disabled: 'Disabled',
}

const SCHEMES = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
] as const
type Scheme = (typeof SCHEMES)[number]['id']

/**
 * Every object type in every state, in the scheme the toggle picks. The table
 * starts on the site's scheme and follows the site's theme toggle. A scheme
 * picked here applies until the site's scheme changes.
 */
export function CategoricalObjectStates() {
  const { colorMode } = useColorMode()
  const [scheme, setScheme] = useState<Scheme>(colorMode)
  const [site, setSite] = useState<Scheme>(colorMode)
  if (site !== colorMode) {
    setSite(colorMode)
    setScheme(colorMode)
  }
  return (
    <div className="dv-objects">
      <div className="dv-toggles" role="group" aria-label="Colour scheme">
        {SCHEMES.map(({ id, label }) => (
          <button
            key={id}
            type="button"
            className="dv-toggle"
            aria-pressed={scheme === id}
            onClick={() => setScheme(id)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="dv-objects__panel" data-color-scheme={scheme}>
        <table>
          <caption className="dv-objects__caption">
            Each object type in each state, in{' '}
            {scheme === 'light' ? 'light' : 'dark'}
          </caption>
          <thead>
            <tr>
              <th scope="col">State</th>
              {TYPES.map((type) => (
                <th key={type.name} scope="col">
                  {type.name}
                  <code className="dv-objects__token">cat.{type.category}</code>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {STATES.map((state) => (
              <tr key={state}>
                <th scope="row">{STATE_LABEL[state]}</th>
                {TYPES.map((type) => (
                  <td key={type.name}>
                    <span
                      className="dv-object"
                      data-shape={type.shape}
                      data-state={state}
                      style={categoryVars(type.category)}
                    >
                      <ObjectBody shape={type.shape} label={type.example} />
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

type DiagramNode = {
  id: string
  label: string
  type: ObjectType
  x: number
  y: number
  disabled?: boolean
}

const DIAGRAM = { width: 660, height: 300 }

const NODES: DiagramNode[] = [
  { id: 'seismic', label: 'Seismic result', type: UNCERTAINTY, x: 100, y: 60 },
  {
    id: 'licence',
    label: 'Licence period',
    type: FACT,
    x: 100,
    y: 150,
    disabled: true,
  },
  { id: 'market', label: 'Market', type: UNCERTAINTY, x: 100, y: 240 },
  { id: 'drill', label: 'Drill well', type: DECISION, x: 340, y: 105 },
  { id: 'oil', label: 'Oil price', type: UNCERTAINTY, x: 340, y: 240 },
  { id: 'npv', label: 'NPV', type: VALUE, x: 570, y: 172 },
]

const EDGES: [string, string][] = [
  ['seismic', 'drill'],
  ['licence', 'drill'],
  ['drill', 'npv'],
  ['market', 'oil'],
  ['oil', 'npv'],
]

const ARROW = 6

/** Half the width of a shape at a vertical offset from its centre. */
function halfWidthAt(shape: Shape, dy: number) {
  const { width, height } = SIZE[shape]
  const rx = width / 2
  const ry = height / 2
  if (shape === 'ellipse') return rx * Math.sqrt(1 - (dy / ry) ** 2)
  if (shape === 'diamond') return rx * (1 - Math.abs(dy) / ry)
  return rx
}

const byId = new Map(NODES.map((node) => [node.id, node]))

/** Elbow connectors, with the arrows into one node spread 12px apart. */
const EDGE_PATHS = EDGES.map(([from, to]) => {
  const source = byId.get(from)!
  const target = byId.get(to)!
  const incoming = EDGES.filter(([, t]) => t === to)
  const index = incoming.findIndex(([f]) => f === from)
  const dy = (index - (incoming.length - 1) / 2) * 12
  const x1 = source.x + halfWidthAt(source.type.shape, 0)
  const y1 = source.y
  const y2 = target.y + dy
  const x2 = target.x - halfWidthAt(target.type.shape, dy) - ARROW
  const xm = Math.round((x1 + x2) / 2)
  return { id: `${from}-${to}`, d: `M${x1} ${y1} H${xm} V${y2} H${x2}` }
})

/** An influence diagram whose objects respond to hover, press and focus. */
export function CategoricalObjectDiagram() {
  return (
    <figure className="dv-diagram">
      <div className="dv-diagram__scroll">
        <div
          className="dv-diagram__canvas"
          role="group"
          aria-label="Example influence diagram"
          style={{ width: DIAGRAM.width, height: DIAGRAM.height }}
        >
          <svg
            className="dv-diagram__edges"
            viewBox={`0 0 ${DIAGRAM.width} ${DIAGRAM.height}`}
            width={DIAGRAM.width}
            height={DIAGRAM.height}
            aria-hidden="true"
            focusable="false"
          >
            <defs>
              <marker
                id="dv-diagram-arrow"
                viewBox={`0 0 ${ARROW} ${ARROW}`}
                refX={0}
                refY={ARROW / 2}
                markerWidth={ARROW}
                markerHeight={ARROW}
                markerUnits="userSpaceOnUse"
                orient="auto"
              >
                <path d={`M0 0 L${ARROW} ${ARROW / 2} L0 ${ARROW} Z`} />
              </marker>
            </defs>
            {EDGE_PATHS.map((edge) => (
              <path
                key={edge.id}
                d={edge.d}
                markerEnd="url(#dv-diagram-arrow)"
              />
            ))}
          </svg>
          {NODES.map((node) => (
            <button
              key={node.id}
              type="button"
              className="dv-object"
              data-shape={node.type.shape}
              disabled={node.disabled}
              style={{
                ...categoryVars(node.type.category),
                left: node.x,
                top: node.y,
              }}
            >
              <ObjectBody
                shape={node.type.shape}
                label={node.label}
                typeName={node.type.name}
              />
            </button>
          ))}
        </div>
      </div>
      <figcaption>
        Decisions in <code>cat.2</code>, uncertainties in <code>cat.5</code>,
        the value in <code>cat.3</code> and a fact in <code>cat.1</code>.
        Licence period is disabled.
      </figcaption>
    </figure>
  )
}
