/**
 * Tests for the consumer skills in skills/. A skill is text an agent follows,
 * so the checks are about what breaks silently: a name VS Code refuses to load,
 * a description over the limit, or an `eds` command or option the CLI does not
 * have. The CLI commands are read from its help text, so renaming a command in
 * packages/eds-cli fails here until the skill is updated too.
 * Node's own runner: `pnpm run test:scripts`.
 */

const { test, describe } = require('node:test')
const assert = require('node:assert')
const fs = require('fs')
const path = require('path')

const root = path.join(__dirname, '..')
const skillsDir = path.join(root, 'skills')
const cliMain = fs.readFileSync(
  path.join(root, 'packages/eds-cli/src/main.ts'),
  'utf8',
)

// Limits from the Agent Skills specification, https://agentskills.io/specification
const NAME_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/
const MAX_NAME = 64
const MAX_DESCRIPTION = 1024
const MAX_COMPATIBILITY = 500
const MAX_LINES = 500

const help = cliMain.match(/const HELP = `([\s\S]*?)`/)[1]
const commands = new Set(
  [...help.matchAll(/^ {2}eds ([a-z]+)/gm)].map((match) => match[1]),
)
const options = new Set(
  [...help.matchAll(/(?:^|\s)(--?[a-z]+)/gm)].map((match) => match[1]),
)

const skills = fs
  .readdirSync(skillsDir, { withFileTypes: true })
  .filter((entry) =>
    fs.existsSync(path.join(skillsDir, entry.name, 'SKILL.md')),
  )
  .map((entry) => entry.name)

function readFrontmatter(text) {
  const match = text.match(/^---\n([\s\S]*?)\n---\n/)
  assert.ok(match, 'SKILL.md starts with YAML frontmatter')
  const fields = {}
  for (const line of match[1].split('\n')) {
    const field = line.match(/^([a-z-]+):\s*(.*)$/)
    if (field) fields[field[1]] = field[2]
  }
  return { fields, body: text.slice(match[0].length) }
}

function markdownFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name)
    if (entry.isDirectory()) return markdownFiles(file)
    return entry.name.endsWith('.md') ? [file] : []
  })
}

// Every `eds ...` call inside code, inline or fenced, as a list of words.
// Prose is left out, because "EDS" in a sentence is not a command.
function edsInvocations(markdown) {
  const code = [
    ...markdown.matchAll(/```[^\n]*\n([\s\S]*?)```/g),
    ...markdown.matchAll(/`([^`\n]+)`/g),
  ].map((match) => match[1])
  return code.flatMap((snippet) =>
    [...snippet.matchAll(/(?:^|[\s(])eds\s+([^\n`]+)/g)].map((match) =>
      match[1].trim().split(/\s+/),
    ),
  )
}

test('the CLI help text lists the commands the checks rely on', () => {
  for (const command of ['list', 'show', 'search', 'tokens']) {
    assert.ok(commands.has(command), `eds ${command} is in the help text`)
  }
})

test('there is at least one skill', () => {
  assert.ok(skills.length > 0)
})

for (const skill of skills) {
  describe(`skill ${skill}`, () => {
    const dir = path.join(skillsDir, skill)
    const text = fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8')
    const { fields, body } = readFrontmatter(text)

    test('has a valid name that matches its folder', () => {
      assert.match(fields.name, NAME_PATTERN)
      assert.ok(fields.name.length <= MAX_NAME)
      assert.strictEqual(fields.name, skill)
    })

    test('has a description within the limit', () => {
      assert.ok(fields.description, 'description is set')
      assert.ok(fields.description.length <= MAX_DESCRIPTION)
    })

    test('keeps compatibility within the limit', () => {
      if (fields.compatibility) {
        assert.ok(fields.compatibility.length <= MAX_COMPATIBILITY)
      }
    })

    test(`keeps SKILL.md under ${MAX_LINES} lines`, () => {
      assert.ok(body.split('\n').length < MAX_LINES)
    })

    for (const file of markdownFiles(dir)) {
      const relative = path.relative(root, file)
      const content = fs.readFileSync(file, 'utf8')

      test(`${relative}: every eds command and option exists in the CLI`, () => {
        for (const invocation of edsInvocations(content)) {
          const [first, ...rest] = invocation
          if (first.startsWith('-')) {
            assert.ok(options.has(first), `${first} is a CLI option`)
          } else {
            assert.ok(commands.has(first), `eds ${first} is a CLI command`)
          }
          for (const word of rest.filter((w) => w.startsWith('--'))) {
            assert.ok(options.has(word), `${word} is a CLI option`)
          }
        }
      })

      test(`${relative}: has no in-page links, which VS Code reads as missing files`, () => {
        assert.doesNotMatch(content, /\]\(#/)
      })

      test(`${relative}: runs the CLI only with --no-install`, () => {
        assert.doesNotMatch(content, /npx (?!--no-install )eds\b/)
      })
    }
  })
}
