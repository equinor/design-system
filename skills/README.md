# EDS skills for product teams

Agent skills that EDS publishes for the coding agents in product teams' repositories. They follow the [Agent Skills specification](https://agentskills.io/specification). The skills for working in this repository are in `.claude/skills/` instead.

| Skill | For |
| --- | --- |
| [`eds-develop`](eds-develop/SKILL.md) | Building product UI with the EDS components and tokens |

## Installing

With the GitHub CLI (2.90 or later), into `.github/skills/`, which GitHub Copilot reads in VS Code, the Copilot CLI and the cloud agent:

```sh
gh skill install equinor/design-system eds-develop --dir .github/skills
```

Without `--dir`, `gh skill install` puts Copilot skills in `.agents/skills/`. VS Code's Copilot harness reads that folder today, but its documentation only lists `.github/skills/`, so use `--dir` to be safe.

For Claude Code, install into `.claude/skills/` with `--agent claude-code`. You can also copy the `eds-develop` folder into either folder by hand.

## Working on a skill

- Keep the skill text to rules and steps. Props, token names and values come from `@equinor/eds-cli` or the installed packages, so the skill does not go out of date when a component changes.
- `SKILL.md` stays under 500 lines. Put longer material in `references/`, one level deep.
- `pnpm run test:scripts` runs `scripts/skills.test.js`, which checks the frontmatter against the specification and that every `eds` command and option in a skill exists in the CLI.
- Before a release, run the test requests in `evals/` in fresh agent sessions and post the results on the skill's issue.
