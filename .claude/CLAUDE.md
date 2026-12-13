# Claude Code — Equinor Design System

> **The canonical conventions for this repository live in [`AGENTS.md`](../AGENTS.md).**
> Read that file for component structure, code style, CSS patterns, testing, accessibility, and conventional commits.
>
> This file holds only Claude-Code-specific configuration that doesn't belong in `AGENTS.md`.

@../AGENTS.md

## Path-Scoped Rules

Claude Code automatically loads rules in `.claude/rules/` when working on matching files:

| Rule                 | Scope                                                           | Purpose                                         |
| -------------------- | --------------------------------------------------------------- | ----------------------------------------------- |
| `eds-component.md`   | `packages/eds-core-react/src/components/next/**/*.{tsx,ts,css}` | `/next` component conventions (short reference) |
| `figma-component.md` | `packages/eds-core-react/src/components/next/**/*.figma.tsx`    | Figma-to-code workflow with MCP tools           |
| `colour-contrast.md` | `packages/eds-tokens/**`, `/next` component CSS                 | Contrast levels and foreground pairing          |
| `advisor.md`         | General                                                         | Read-only code review guidelines                |

The path-scoped rules are intentionally short — they reference [`AGENTS.md`](../AGENTS.md) rather than duplicating it.

## Slash Commands

User-invokable prompts triggered with `/command-name`.

| Command                 | Usage                                 | Description                                                                        |
| ----------------------- | ------------------------------------- | ---------------------------------------------------------------------------------- |
| `/new-component`        | `/new-component Button [web\|mobile]` | Scaffold a new EDS component for web or mobile                                     |
| `/create-component-doc` | `/create-component-doc <raw content>` | Restructure raw content into component documentation                               |
| `/accessibility-audit`  | `/accessibility-audit <url>`          | Audit a page or Storybook story against WCAG 2.1 AA                                |
| `/audit-harnesses`      | `/audit-harnesses`                    | Audit AI harness configs for drift across tools                                    |
| `/tokens-studio`        | `/tokens-studio <task>`               | Tokens Studio platform / studio CLI pipeline assistant                             |
| `/token-migration`      | `/token-migration <Component>`        | Migrate a /next component to the beta tokens (colour, spacing, typography)         |
| `/dependabot-duty`      | `/dependabot-duty [scope]`            | Triage Dependabot PRs, Dependabot alerts, code scanning and the Radix scan, report |

## Skills

Skills in `.claude/skills/<name>/SKILL.md` are applied automatically when the task matches, and can also be invoked as `/name`.

| Skill                  | Applied when                | Description                                                                         |
| ---------------------- | --------------------------- | ----------------------------------------------------------------------------------- |
| `write-pr-description` | Opening or editing a PR     | Short PR description per `documentation/agent-instructions/PR_AND_ISSUE_WRITING.md` |
| `write-issue`          | Opening or editing an issue | Issue from notes, screenshots or a conversation, per the same doc                   |
| `review-pr`            | Reviewing a PR              | Pending review with inline comments, submitted only when asked                      |

## Hooks

Configured in `.claude/settings.json`. Scripts live in `.claude/hooks/`.

| Hook              | Event         | Matcher                                             | Purpose                                                                                                                          |
| ----------------- | ------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `read_hook.js`    | `PreToolUse`  | `Read\|Grep\|Glob\|Bash\|Edit\|Write\|NotebookEdit` | Blocks access to `.env` and other secret files                                                                                   |
| `format_hook.js`  | `PostToolUse` | `Edit\|Write`                                       | Runs `eslint --fix` on edited `.ts`/`.tsx`, `stylelint --fix` on `/components/next/` CSS, and `prettier --write` on `.css`/`.md` |
| `pr_flow_hook.js` | `PreToolUse`  | `Bash`                                              | Hands the agent the matching part of `PR_REVIEWS.md` when it runs `git push`, `gh pr create`, `gh pr ready` or a review command  |

See [`.claude/README.md`](./README.md) for hook authoring details.

## Settings

- `.claude/settings.json` — shared, checked into the repo (permission denies, hooks)
- `.claude/settings.local.json` — personal, gitignored (per-developer overrides)

## Git Workflow

See the **Git Workflow** section in [`AGENTS.md`](../AGENTS.md) — the rules apply to Claude Code as well.
