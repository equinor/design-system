---
mode: agent
description: Weekly Dependabot rotation — triage open Dependabot PRs, Dependabot alerts and code scanning alerts and the Radix scan, propose overrides, report
---

# Dependabot Duty

Run the weekly Dependabot rotation: triage the open Dependabot PRs **and** both alert lists on the Security tab **and** the Radix vulnerability scan, then produce a report with recommendations and the exact `gh` commands to run. Narrow the scope with `${input:scope}` (`prs`, `alerts`, `code-scanning`, `radix`, a PR number, or a package name); if empty, do all of it.

> **Canonical reference:** [`documentation/agent-instructions/DEPENDABOT_DUTY.md`](../../documentation/agent-instructions/DEPENDABOT_DUTY.md) — prerequisites (`security_events` scope), boundaries, PR triage with the duplicate-PR pattern and decision table, Dependabot alerts triage, the pnpm overrides recipe for transitive alerts, code scanning triage and dismissal reasons, the Radix scan, report format, and how alerts we are not fixing get dismissed with a reason. The short human runbook is [`documentation/how-to/DEPENDABOT_GUIDE.md`](../../documentation/how-to/DEPENDABOT_GUIDE.md).

## Workflow

1. **PRs** (§ Step 1): list open Dependabot PRs with CI state. Spot `npm_and_yarn` security PRs that duplicate a version PR and fail on `ERR_PNPM_OUTDATED_LOCKFILE`. For majors, read the `.0` release notes and confirm the affected packages' tests actually ran in the `Test` job log; run locally what CI skipped.
2. **Dependabot alerts** (§ Step 2): read open alerts via `gh api`, group by package, and classify each as has-a-PR / direct / transitive / no-fix. If `gh` is not available, ask the user to read the Security tab and paste the list.
3. **Overrides** (§ Step 3): for transitive alerts, trace the parent in `main`'s lockfile, check the fix is installable for us (module format, engines), and propose the `overrides` changes in `pnpm-workspace.yaml`. Build the override PR only after the user has confirmed the list.
4. **Code scanning** (§ Step 4): read open CodeQL alerts, look at the flagged line, and recommend either a fix PR or a dismissal with an accepted reason and a comment. If `gh` is not available, ask the user to read the code scanning page and paste the list.
5. **Radix scan** (§ Step 5): once the user has signed in with `rx login`, read the `prod` findings per component with `rx get vulnerability`, work out from the version whether each comes from the base image, a tool in the image or the lockfile, and compare them with the checklist in the `Radix scan findings in prod` issue. Run only `rx get` commands. If `rx` is not available, ask the user to read the Vulnerabilities column on the Radix environments page.
6. **Report** (§ Step 6): print the report with the `gh` commands at the end.

## Boundaries

Report first. Do not approve, merge, close, or comment on PRs, do not dismiss alerts of either kind, do not create or edit the Radix tracking issue, and do not commit, push, branch, or open a PR, without an explicit go-ahead for that action. Do not send `@dependabot` commands without asking.
