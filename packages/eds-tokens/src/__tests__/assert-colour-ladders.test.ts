import { spawnSync } from 'node:child_process'
import * as fs from 'node:fs'
import * as os from 'node:os'
import * as path from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, afterAll } from 'vitest'

/**
 * Covers `scripts/assert-colour-ladders.mjs` (#5683, ADR-0016
 * § Confirmation 1 and D5): the step relationships between the colour
 * roles fail the release when a role moves without the roles it is tied
 * to.
 *
 * The first case runs the check over the committed export. The others
 * edit a copy of the committed semantic layer and run the check on that,
 * so each case breaks one rule against the full role list. They move a
 * role by one step from wherever it is today instead of writing a step
 * in, so a later release that retunes the steps does not break them.
 */

const packageRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
)
const scriptPath = path.join(packageRoot, 'scripts/assert-colour-ladders.mjs')
const committedSemantic = fs.readFileSync(
  path.join(packageRoot, 'src/tokens/css/semantic/default.css'),
  'utf-8',
)

type RunResult = { status: number; stdout: string; stderr: string }
type Step = { tone: string; step: number }

const TONES = ['accent', 'neutral', 'info', 'success', 'warning', 'danger']
const STATES = ['default', 'hover', 'pressed']

/** Every fixture tree created by `run`, removed in afterAll. */
const tempRoots: string[] = []

const run = (args: string[], cwd = packageRoot): RunResult => {
  const { status, stdout, stderr } = spawnSync(
    process.execPath,
    [scriptPath, ...args],
    { cwd, encoding: 'utf-8' },
  )
  return { status: status ?? 1, stdout, stderr }
}

/**
 * Runs the check over a copy of the committed semantic layer after `edit`
 * has changed it, with `extra` written next to it (paths relative to the
 * CSS directory).
 */
const runEdited = (
  edit: (css: string) => string,
  extra: Record<string, string> = {},
): RunResult => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'eds-colour-ladders-'))
  tempRoots.push(root)
  const files = { 'semantic/default.css': edit(committedSemantic), ...extra }
  for (const [file, contents] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(root, file)), { recursive: true })
    fs.writeFileSync(path.join(root, file), contents)
  }
  return run(['--css', root])
}

const cssName = (role: string) => `--eds-${role.replaceAll('.', '-')}`

/** Matches the whole declaration of a role, and not of a longer name. */
const declaration = (role: string) =>
  new RegExp(`(\\s${cssName(role)}:\\s*)([^;]+);`)

const show = ({ tone, step }: Step) => `${tone}.${step}`

/** The step a role points at in the committed export. */
const stepOf = (role: string): Step => {
  const value = declaration(role).exec(committedSemantic)?.[2]
  const match = /^var\(--eds-([a-z]+)-(\d+)\)$/.exec(value ?? '')
  if (!match) throw new Error(`${role} has no tone step in the export`)
  return { tone: match[1], step: Number(match[2]) }
}

/** Points a role at another tone step, as a release that moves it would. */
const point = (css: string, role: string, { tone, step }: Step) => {
  if (!declaration(role).test(css)) throw new Error(`${role} is not declared`)
  return css.replace(declaration(role), `$1var(--eds-${tone}-${step});`)
}

/** Moves a role one step along its scale. */
const move = (css: string, role: string, by: number) => {
  const { tone, step } = stepOf(role)
  return point(css, role, { tone, step: step + by })
}

const remove = (css: string, role: string) => {
  if (!declaration(role).test(css)) throw new Error(`${role} is not declared`)
  return css.replace(declaration(role), '')
}

const link = (kind: string, state: string) =>
  `${kind}.interactive.link.${state}`

/**
 * One step up when the link ladder has room above it inside steps 1 to
 * 13, one down otherwise, so a moved ladder stays a valid ladder.
 */
const linkMove = () => (stepOf(link('text', 'pressed')).step < 13 ? 1 : -1)

describe('assert-colour-ladders', () => {
  afterAll(() => {
    for (const root of tempRoots)
      fs.rmSync(root, { recursive: true, force: true })
  })

  describe('the committed export', () => {
    it('follows every relationship', () => {
      // Guards the artifact itself: a hand edit or a merge can break a
      // relationship without the release workflow ever running
      const result = run([])
      expect(result.stderr).toBe('')
      expect(result.status).toBe(0)
      expect(result.stdout).toContain('follow ADR-0016')
    })
  })

  describe('a retuning that keeps the relationships', () => {
    it('passes when the three link roles move together', () => {
      const by = linkMove()
      const result = runEdited((css) =>
        ['text', 'icon', 'border'].reduce(
          (edited, kind) =>
            STATES.reduce(
              (inner, state) => move(inner, link(kind, state), by),
              edited,
            ),
          css,
        ),
      )
      expect(result.stderr).toBe('')
      expect(result.status).toBe(0)
    })

    it('passes when every tone of a pair moves together', () => {
      const result = runEdited((css) =>
        TONES.reduce(
          (edited, tone) =>
            move(
              move(edited, `text.on-default.${tone}`, 1),
              `icon.on-default.${tone}`,
              1,
            ),
          css,
        ),
      )
      expect(result.stderr).toBe('')
      expect(result.status).toBe(0)
    })

    it('reads the export files and skips the variables.css bundle', () => {
      const result = runEdited((css) => css, {
        'variables.css': ':root {\n  --eds-text-primary: var(--eds-info-1);\n}',
      })
      expect(result.status).toBe(0)
    })
  })

  describe('link roles', () => {
    it('fails when the text role moves and icon and border do not (#5650)', () => {
      const by = linkMove()
      const result = runEdited((css) =>
        STATES.reduce(
          (edited, state) => move(edited, link('text', state), by),
          css,
        ),
      )
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('Rule broken, link roles')
      for (const state of STATES) {
        const moved = stepOf(link('text', state))
        moved.step += by
        expect(result.stderr).toContain(
          `${link('text', state)} = ${show(moved)}, ${link('icon', state)} = ${show(stepOf(link('icon', state)))}, ${link('border', state)} = ${show(stepOf(link('border', state)))} (not the same step)`,
        )
      }
    })
  })

  describe('state ladders', () => {
    it('fails when hover comes before default', () => {
      const role = 'background.interactive.accent.selected'
      const result = runEdited((css) =>
        point(
          point(css, `${role}.default`, stepOf(`${role}.hover`)),
          `${role}.hover`,
          stepOf(`${role}.default`),
        ),
      )
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('Rule broken, state ladder')
      expect(result.stderr).toContain(
        `${role}: default = ${show(stepOf(`${role}.hover`))}, hover = ${show(stepOf(`${role}.default`))}`,
      )
      expect(result.stderr).toContain('hover does not come after default')
    })

    it('fails when two states are on the same step', () => {
      const role = 'background.interactive.neutral.selected'
      const result = runEdited((css) =>
        point(css, `${role}.pressed`, stepOf(`${role}.hover`)),
      )
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('pressed does not come after hover')
    })

    it('fails when the states are on different tones', () => {
      const role = 'background.interactive.neutral.selected'
      const hover = stepOf(`${role}.hover`)
      const otherTone = TONES.find((tone) => tone !== hover.tone) as string
      const result = runEdited((css) =>
        point(css, `${role}.hover`, { tone: otherTone, step: hover.step }),
      )
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(`hover = ${otherTone}.${hover.step}`)
      expect(result.stderr).toContain('the states are on different tones')
    })

    it('fails when a ladder reaches step 14 or 15', () => {
      const { tone } = stepOf(link('text', 'default'))
      const result = runEdited((css) =>
        ['text', 'icon', 'border'].reduce(
          (edited, kind) =>
            STATES.reduce(
              (inner, state, i) =>
                point(inner, link(kind, state), { tone, step: 13 + i }),
              edited,
            ),
          css,
        ),
      )
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('Rule broken, state ladder')
      expect(result.stderr).toContain('hover is on step 14, outside the ladder')
      expect(result.stderr).toContain(
        'pressed is on step 15, outside the ladder',
      )
      expect(result.stderr).not.toContain('Rule broken, link roles')
    })

    it('checks a ladder that the rules do not list, and warns about it', () => {
      const ladder = (steps: number[]) =>
        `:root {\n${STATES.map((state, i) => `  --eds-background-interactive-info-selected-${state}: var(--eds-info-${steps[i]});`).join('\n')}\n}`

      const inOrder = runEdited((css) => css, {
        'semantic/extra.css': ladder([5, 7, 8]),
      })
      expect(inOrder.status).toBe(0)
      expect(inOrder.stderr).toContain(
        'not in RULES, so they got the state ladder check without the link, pair and per-tone rules',
      )
      expect(inOrder.stderr).toContain(
        '--eds-background-interactive-info-selected',
      )

      const reversed = runEdited((css) => css, {
        'semantic/extra.css': ladder([8, 7, 5]),
      })
      expect(reversed.status).toBe(1)
      expect(reversed.stderr).toContain(
        '--eds-background-interactive-info-selected: default = info.8, hover = info.7, pressed = info.5',
      )
    })
  })

  describe('text and icon pairs', () => {
    it('fails when the text role moves and the icon role does not', () => {
      const result = runEdited((css) => move(css, 'text.secondary', 1))
      const moved = stepOf('text.secondary')
      moved.step += 1
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('Rule broken, text and icon pair')
      expect(result.stderr).toContain(
        `text.secondary = ${show(moved)}, icon.secondary = ${show(stepOf('icon.secondary'))} (not the same step)`,
      )
    })
  })

  describe('per-tone groups', () => {
    it('fails when one tone moves and the others do not', () => {
      const result = runEdited((css) =>
        move(
          move(css, 'text.on-default.warning', 1),
          'icon.on-default.warning',
          1,
        ),
      )
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('Rule broken, per-tone group')
      expect(result.stderr).toContain('text.on-default.<tone>: ')
      expect(result.stderr).toContain('icon.on-default.<tone>: ')
      expect(result.stderr).toContain('the tones are on different steps')
      // The pair moved together, so that rule still passes
      expect(result.stderr).not.toContain('Rule broken, text and icon pair')
    })

    it("fails when a tone's role is on another tone's scale", () => {
      const role = 'background.non-interactive.danger.default'
      const { step } = stepOf(role)
      const result = runEdited((css) =>
        point(css, role, { tone: 'info', step }),
      )
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(`info.${step} for danger`)
      expect(result.stderr).toContain('danger is on the info scale')
    })
  })

  describe('roles the check cannot read', () => {
    it('fails on a role that is not declared, and names the rules it skips', () => {
      const result = runEdited((css) => remove(css, link('icon', 'hover')))
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(
        'icon.interactive.link.hover (--eds-icon-interactive-link-hover) is not declared',
      )
      expect(result.stderr).toContain(
        'Not checked without it: state ladder, link roles',
      )
    })

    it('fails on a value that is not a tone step', () => {
      const result = runEdited((css) =>
        css.replace(declaration('text.primary'), '$1#333333;'),
      )
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(
        'text.primary (--eds-text-primary) has the value #333333',
      )
    })

    it('fails on a role declared with two different steps', () => {
      const result = runEdited((css) => css, {
        'semantic/dark.css':
          '[data-color-scheme="dark"] {\n  --eds-text-primary: var(--eds-neutral-1);\n}',
      })
      expect(result.status).toBe(1)
      expect(result.stderr).toContain(
        'text.primary (--eds-text-primary) is declared with 2 different values',
      )
    })

    it('fails with a readable message on a missing css directory', () => {
      const result = run(['--css', 'src/tokens/does-not-exist'])
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('cannot read src/tokens/does-not-exist')
    })

    it('fails on an unknown option instead of checking the committed export', () => {
      const result = run(['--cs', 'src/tokens/css'])
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('unknown option --cs')
      expect(result.stdout).toBe('')
    })

    it('fails when there are no CSS files', () => {
      const root = fs.mkdtempSync(path.join(os.tmpdir(), 'eds-colour-ladders-'))
      tempRoots.push(root)
      const result = run(['--css', root])
      expect(result.status).toBe(1)
      expect(result.stderr).toContain('no CSS files found')
    })
  })
})
