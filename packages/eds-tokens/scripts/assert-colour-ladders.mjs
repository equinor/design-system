/**
 * Check the step relationships that ADR-0016 decides for the colour
 * roles, on the CSS export (#5683, ADR-0016 § Confirmation 1 and D5).
 *
 * The semantic layer points every colour role at one step on one tone's
 * scale, as in `--eds-text-on-default-danger: var(--eds-danger-10)`.
 * ADR-0016 decides how those steps relate to each other. The numbers
 * belong to Tokens Studio, and design changes them when a value is
 * retuned (#5643), so the check names no step for any role, and a
 * retuning that keeps the relationships passes. RULES below lists them:
 *
 * - State ladders: the default, hover and pressed states of a role sit
 *   on one tone, in rising step order, inside steps 1 to 13
 *   (Confirmation 1). D3 keeps steps 14 and 15 out of every ladder,
 *   because their lightness runs the other way. The two selected ladders
 *   in D5 pass without being listed as exceptions:
 *   `background.interactive.accent.selected` skips a step, and
 *   `background.interactive.neutral.selected` is on the accent scale,
 *   which is allowed because all three of its states are. A ladder that
 *   the CSS declares and RULES does not list gets the state ladder check
 *   too, without the other rules, and is named in a warning so that it
 *   can be added. Such a ladder is found by a name that ends in a state
 *   from STATES other than `default`.
 * - Link roles: `text`, `icon` and `border.interactive.link` resolve to
 *   the same step in every state. The release in #5650 moved
 *   `text.interactive.link.*` one step and left the other two behind.
 *   Design corrected it in a second release, after the PR was open.
 * - Text and icon pairs: `text.secondary` and `icon.secondary` resolve
 *   to the same step, and so do the other pairs D5 gives one step.
 * - Per-tone groups: where D5 gives one step for every tone, each tone
 *   resolves to that step on its own scale. The selected ladders are
 *   left out, because only `accent` and `neutral` have one and D5
 *   records a different ladder for each.
 *
 * Step order stands in for lightness order, which is what Confirmation 1
 * describes. Inside steps 1 to 13 the two agree, except across the dip
 * in the dark scale at steps 3 to 5 (D3): a ladder that includes step 3
 * and step 4 or 5 passes here although its lightness changes direction
 * in dark.
 *
 * One ladder does this today, and it is deliberate:
 * `background.interactive.neutral.selected` on accent 3 / 4 / 5 runs
 * L .47, .30, .45 in dark, so hover is darker than default and pressed
 * lighter than hover. Design kept it on 2026-12-01, because no other choice
 * of steps keeps `text.primary` at 4.5:1 in every state and the resting
 * fill away from the canvas. ADR-0016 D5 records the exception. A ladder
 * added later that crosses the dip has no such decision behind it, so
 * check it by lightness before accepting it.
 *
 * It reads the files of the CSS export under `src/tokens/css/` and skips
 * the `variables.css` bundle, like `assert-no-duplicate-names.mjs` and
 * `assert-css-references.mjs`. The bundle concatenates the same files
 * and only changes the `--eds-family-*` values, so it declares the same
 * steps, and reading the export means the result does not depend on
 * whether the bundle has been regenerated since the last pull.
 *
 * A role that RULES names fails the run when the CSS does not declare it,
 * declares it with two different values, or gives it a value other than
 * one `var()` of a tone step, so a release that renames or removes a role
 * cannot pass because the check had nothing to read. The roles in RULES
 * are scale colours, and D2 has a semantic token reference the scheme
 * layer and never another semantic token, so no other value is expected.
 *
 * It runs in `tokens_studio_release.yaml` before the PR is created, so a
 * release that breaks a relationship opens no PR. Every problem is
 * collected before reporting, because the Actions log is the only place
 * to read them.
 *
 * Usage: node scripts/assert-colour-ladders.mjs [--css <dir>]
 */
import { readFile, readdir } from 'node:fs/promises'
import { join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import process from 'node:process'

const args = parseArgs(process.argv.slice(2))
// Relative to the package, not the working directory, so the check also
// runs from the repository root
const CSS_DIR =
  args.css ?? fileURLToPath(new URL('../src/tokens/css', import.meta.url))
const BUNDLE_FILE = join(CSS_DIR, 'variables.css')
// Relative where that is shorter, as in the workflow; absolute for a
// fixture directory outside the working directory
const fromCwd = relative(process.cwd(), CSS_DIR)
const SHOWN_DIR = fromCwd.startsWith('..') ? CSS_DIR : fromCwd || '.'

const TONES = ['accent', 'neutral', 'info', 'success', 'warning', 'danger']
const STATES = ['default', 'hover', 'pressed']
/**
 * D5 defines the interactive icon ladder for five tones:
 * `icon.interactive.neutral` does not exist (ADR-0016 Unresolved). Add
 * `neutral` here if it is created.
 */
const INTERACTIVE_ICON_TONES = TONES.filter((tone) => tone !== 'neutral')
/** D3: steps 14 and 15 are inverse-polarity and outside every ladder. */
const LAST_LADDER_STEP = 13

/**
 * The relationships, by kind of check. A role pattern may use `<tone>`,
 * which stands for every tone in TONES unless the entry gives its own
 * `tones`, and `<state>`, which stands for every state in STATES. A
 * ladder entry names the role without its state. Adding a role is one
 * line in the list of the rule it belongs to.
 */
const RULES = [
  {
    name: 'state ladder',
    rule: 'default, hover and pressed sit on one tone, in rising step order, inside steps 1 to 13 (ADR-0016 Confirmation 1; D3 keeps steps 14 and 15 out of every ladder)',
    check: 'ladder',
    roles: [
      'background.interactive.<tone>.emphasis',
      'background.interactive.<tone>.muted',
      'background.interactive.accent.selected',
      'background.interactive.neutral.selected',
      'border.interactive.<tone>.emphasis',
      'border.interactive.<tone>.muted',
      { role: 'icon.interactive.<tone>', tones: INTERACTIVE_ICON_TONES },
      'text.interactive.link',
      'icon.interactive.link',
      'border.interactive.link',
    ],
  },
  {
    name: 'link roles',
    rule: 'text, icon and border.interactive.link resolve to the same step in every state (ADR-0016 D5; #5650 moved the text role alone)',
    check: 'same-step',
    roles: [
      [
        'text.interactive.link.<state>',
        'icon.interactive.link.<state>',
        'border.interactive.link.<state>',
      ],
    ],
  },
  {
    name: 'text and icon pair',
    rule: 'a text role and the icon role of the same name resolve to the same step (ADR-0016 D5)',
    check: 'same-step',
    roles: [
      ['text.primary', 'icon.primary'],
      ['text.secondary', 'icon.secondary'],
      ['text.tertiary', 'icon.tertiary'],
      ['text.inverted', 'icon.inverted'],
      ['text.on-default.<tone>', 'icon.on-default.<tone>'],
      ['text.on-muted.<tone>', 'icon.on-muted.<tone>'],
      ['text.on-emphasis.<tone>', 'icon.on-emphasis.<tone>'],
      ['text.interactive.disabled', 'icon.interactive.disabled'],
    ],
  },
  {
    name: 'per-tone group',
    rule: 'every tone resolves to the same step, each on its own scale (ADR-0016 D5 gives the group one step for all its tones)',
    check: 'per-tone',
    roles: [
      'background.interactive.<tone>.emphasis.<state>',
      'background.interactive.<tone>.muted.<state>',
      'border.interactive.<tone>.emphasis.<state>',
      'border.interactive.<tone>.muted.<state>',
      {
        role: 'icon.interactive.<tone>.<state>',
        tones: INTERACTIVE_ICON_TONES,
      },
      'background.non-interactive.<tone>.muted',
      'background.non-interactive.<tone>.default',
      'background.non-interactive.<tone>.emphasis',
      'border.non-interactive.<tone>.muted',
      'border.non-interactive.<tone>.default',
      'border.non-interactive.<tone>.emphasis',
      'text.on-default.<tone>',
      'text.on-muted.<tone>',
      'text.on-emphasis.<tone>',
      'icon.on-default.<tone>',
      'icon.on-muted.<tone>',
      'icon.on-emphasis.<tone>',
    ],
  },
]

/**
 * How each kind of check turns an entry into groups of roles, and what it
 * finds wrong with the steps of one group. `steps` lines up with
 * `group.roles`, each `{ tone, step }`. A finding is the text after the
 * steps in the report; no finding means the group passes.
 */
const CHECKS = {
  ladder: {
    expand: ({ patterns, tones }) =>
      eachValue(patterns, '<tone>', tones).map(([role]) => ({
        label: role,
        roles: STATES.map((state) => `${role}.${state}`),
      })),
    findings(group, steps) {
      const found = []
      if (new Set(steps.map(({ tone }) => tone)).size > 1)
        found.push('the states are on different tones')
      for (let i = 1; i < steps.length; i += 1)
        if (steps[i].step <= steps[i - 1].step)
          found.push(`${STATES[i]} does not come after ${STATES[i - 1]}`)
      for (const [i, { step }] of steps.entries())
        if (step < 1 || step > LAST_LADDER_STEP)
          found.push(`${STATES[i]} is on step ${step}, outside the ladder`)
      return found
    },
    describe: (group, steps) =>
      `${group.label}: ${STATES.map((state, i) => `${state} = ${show(steps[i])}`).join(', ')}`,
  },
  'same-step': {
    expand: ({ patterns, tones }) =>
      eachValue(patterns, '<tone>', tones)
        .flatMap((roles) => eachValue(roles, '<state>', STATES))
        .map((roles) => ({ roles })),
    findings: (group, steps) =>
      new Set(steps.map(show)).size > 1 ? ['not the same step'] : [],
    describe: (group, steps) =>
      group.roles.map((role, i) => `${role} = ${show(steps[i])}`).join(', '),
  },
  'per-tone': {
    expand: ({ patterns, tones }) =>
      eachValue(patterns, '<state>', STATES).map(([label]) => ({
        label,
        tones,
        roles: tones.map((tone) => label.replaceAll('<tone>', tone)),
      })),
    findings(group, steps) {
      const found = group.tones
        .map((tone, i) => [tone, steps[i].tone])
        .filter(([tone, scale]) => tone !== scale)
        .map(([tone, scale]) => `${tone} is on the ${scale} scale`)
      if (new Set(steps.map(({ step }) => step)).size > 1)
        found.push('the tones are on different steps')
      return found
    },
    // The tone is only named where a role is on another tone's scale
    describe: (group, steps) =>
      `${group.label}: ${group.tones.map((tone, i) => (steps[i].tone === tone ? show(steps[i]) : `${show(steps[i])} for ${tone}`)).join(', ')}`,
  },
}

/** A role resolves to a step when its value is one `var()` of a tone step. */
const TONE_STEP = new RegExp(
  `^var\\(\\s*--eds-(${TONES.join('|')})-(\\d+)\\s*\\)$`,
)
const COLOUR_ROLE = /^--eds-(background|border|text|icon)-/
/** The role name before a state other than `default`, as in `-hover`. */
const LADDER_STATE = new RegExp(`^(.+)-(${STATES.slice(1).join('|')})$`)
const DECLARATION = /(--eds-[\w-]+)\s*:\s*([^;{}]*?)\s*(?=[;}])/g

const declared = await readDeclarations()

/** Every group to check, with the rule it belongs to. */
const groups = RULES.flatMap((rule) =>
  rule.roles
    .map(normalise)
    .flatMap((entry) =>
      CHECKS[rule.check].expand(entry).map((group) => ({ ...group, rule })),
    ),
)

// State ladders in the CSS that RULES does not list get the ladder check
// too, so that a ladder added in Tokens Studio is not left unchecked. They
// are found by their state suffix, so a ladder only counts once its names
// end in the states of STATES.
const ladderRule = RULES.find(({ check }) => check === 'ladder')
const listedLadders = new Set(
  groups
    .filter(({ rule }) => rule === ladderRule)
    .map(({ label }) => cssName(label)),
)
const unlistedLadders = [
  ...new Set(
    [...declared.keys()]
      .filter((name) => COLOUR_ROLE.test(name))
      .map((name) => LADDER_STATE.exec(name)?.[1])
      .filter((base) => base !== undefined && !listedLadders.has(base)),
  ),
].sort()
for (const base of unlistedLadders)
  groups.push({
    label: base,
    roles: STATES.map((state) => `${base}-${state}`),
    rule: ladderRule,
  })

/** role -> `{ tone, step }`, or `{ problem }` when no step can be read. */
const resolved = new Map()
/** role -> names of the rules that cannot be checked without it */
const unreadable = new Map()
for (const group of groups)
  for (const role of group.roles) {
    if (!resolved.has(role)) resolved.set(role, readStep(role))
    if (resolved.get(role).problem === undefined) continue
    if (!unreadable.has(role)) unreadable.set(role, new Set())
    unreadable.get(role).add(group.rule.name)
  }

const unreadableReport = [...unreadable].map(
  ([role, rules]) =>
    `${shownRole(role)} ${resolved.get(role).problem}. Not checked without it: ${[...rules].join(', ')}`,
)

/** rule -> what is wrong with each of its groups that fails */
const broken = new Map(RULES.map((rule) => [rule, []]))
for (const group of groups) {
  if (group.roles.some((role) => unreadable.has(role))) continue
  const steps = group.roles.map((role) => resolved.get(role))
  const check = CHECKS[group.rule.check]
  const found = check.findings(group, steps)
  if (found.length > 0)
    broken
      .get(group.rule)
      .push(`${check.describe(group, steps)} (${found.join('; ')})`)
}
const problemCount =
  unreadableReport.length +
  [...broken.values()].reduce((sum, found) => sum + found.length, 0)

if (unlistedLadders.length > 0)
  console.warn(
    `assert-colour-ladders: ${unlistedLadders.length} state ladder(s) in ${SHOWN_DIR} are not in RULES, so they got the state ladder check without the link, pair and per-tone rules. Add them to RULES with the other rules they follow: ${unlistedLadders.join(', ')}`,
  )

if (problemCount > 0) {
  const lines = [
    `${problemCount} problem(s) with the colour steps in ${SHOWN_DIR}. Fix the role in Tokens Studio, or, if ADR-0016 changes the relationship, change RULES in scripts/assert-colour-ladders.mjs with it.`,
  ]
  if (unreadableReport.length > 0)
    lines.push(
      '  Roles the check cannot read:',
      ...unreadableReport.map((line) => `    ${line}`),
    )
  for (const [rule, found] of broken)
    if (found.length > 0)
      lines.push(
        `  Rule broken, ${rule.name}: ${rule.rule}`,
        ...found.map((line) => `    ${line}`),
      )
  fail(lines.join('\n'))
}

const counts = RULES.map(
  (rule) =>
    `${rule.name} ${groups.filter((group) => group.rule === rule).length}`,
)
console.log(
  `assert-colour-ladders: ${resolved.size} colour roles in ${SHOWN_DIR} follow ADR-0016 (groups checked per rule: ${counts.join(', ')})`,
)

/** Every `--eds-*` declaration in the export, by name. */
async function readDeclarations() {
  const entries = await readdir(CSS_DIR, { recursive: true }).catch(() =>
    fail(
      `cannot read ${SHOWN_DIR}: run the export (or pass --css <dir>) before checking`,
    ),
  )
  const files = entries
    .filter((file) => file.endsWith('.css'))
    .map((file) => join(CSS_DIR, file))
    .filter((file) => resolve(file) !== resolve(BUNDLE_FILE))
    .sort()
  if (files.length === 0) fail(`no CSS files found under ${SHOWN_DIR}`)

  /** name -> [{ value, file }] */
  const found = new Map()
  for (const file of files) {
    const css = (await readFile(file, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '')
    for (const [, name, value] of css.matchAll(DECLARATION)) {
      if (!found.has(name)) found.set(name, [])
      found.get(name).push({ value, file: relative(CSS_DIR, file) })
    }
  }
  return found
}

function readStep(role) {
  const declarations = declared.get(cssName(role))
  if (declarations === undefined)
    return { problem: `is not declared in ${SHOWN_DIR}` }
  const values = [...new Set(declarations.map(({ value }) => value))]
  if (values.length > 1)
    return {
      problem: `is declared with ${values.length} different values (${declarations.map(({ value, file }) => `${value} in ${file}`).join(', ')}), so its step is ambiguous`,
    }
  const match = TONE_STEP.exec(values[0])
  if (match === null)
    return {
      problem: `has the value ${values[0]}, which is not var(--eds-<tone>-<step>), so it has no step to compare`,
    }
  return { tone: match[1], step: Number(match[2]) }
}

/** `{ role }`, `[roles]` or a plain role, as `{ patterns, tones }`. */
function normalise(entry) {
  if (typeof entry === 'string') return { patterns: [entry], tones: TONES }
  if (Array.isArray(entry)) return { patterns: entry, tones: TONES }
  return { patterns: [entry.role], tones: entry.tones ?? TONES }
}

/**
 * The patterns once per value of the placeholder, filled in together, or
 * once as they are if none of them uses it.
 */
function eachValue(patterns, placeholder, values) {
  if (!patterns.some((pattern) => pattern.includes(placeholder)))
    return [patterns]
  return values.map((value) =>
    patterns.map((pattern) => pattern.replaceAll(placeholder, value)),
  )
}

/** `text.on-default.danger` -> `--eds-text-on-default-danger`. */
function cssName(role) {
  return role.startsWith('--') ? role : `--eds-${role.replaceAll('.', '-')}`
}

function shownRole(role) {
  return role.startsWith('--') ? role : `${role} (${cssName(role)})`
}

function show({ tone, step }) {
  return `${tone}.${step}`
}

/**
 * `--css <dir>` is the only option. Any other fails the run, so a typo
 * such as `--cs <dir>` does not quietly check the committed export.
 */
function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i += 2) {
    if (argv[i] !== '--css')
      fail(
        `unknown option ${argv[i]}. Usage: node scripts/assert-colour-ladders.mjs [--css <dir>]`,
      )
    if (argv[i + 1] === undefined) fail(`missing value for ${argv[i]}`)
    out.css = argv[i + 1]
  }
  return out
}

function fail(message) {
  console.error(`assert-colour-ladders: ${message}`)
  process.exit(1)
}
