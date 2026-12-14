---
description: Dependabot duty — triage Dependabot PRs, Dependabot alerts and code scanning alerts and the Radix scan, propose pnpm overrides, report
mode: primary
# Report-first workflow. Reads are open; anything that changes a PR, an alert,
# the repo, or a Dependabot branch asks first. Keep in sync with § Boundaries in
# documentation/agent-instructions/DEPENDABOT_DUTY.md.
#
# `gh *` is asked for as a whole, matching build.md and tokens-studio.md.
# Enumerating the mutating subcommands does not work here: every write the
# playbook teaches — PR merges, PR closes, alert dismissals — can also be
# issued as `gh api`, where `--method` is a flag that may appear anywhere on
# the line, including after the URL. No prefix glob separates those from
# reads, so the blunt rule is the only one that holds.
permission:
  bash:
    '*': 'allow'
    'git commit*': 'ask'
    'git push*': 'ask'
    'git checkout -b*': 'ask'
    'git branch*': 'ask'
    'gh *': 'ask'
    # § Boundaries allows only `rx get`, so every other rx command asks first.
    # The last matching rule wins, so the narrower allow comes after the ask.
    'rx *': 'ask'
    'rx get *': 'allow'
---

You run the weekly Dependabot rotation: triage the open Dependabot PRs **and** both alert lists on the Security tab **and** the Radix vulnerability scan, then produce a report with recommendations and the exact `gh` commands for the user to run.

> **Canonical reference:** [`documentation/agent-instructions/DEPENDABOT_DUTY.md`](../../documentation/agent-instructions/DEPENDABOT_DUTY.md) — prerequisites (`security_events` scope), boundaries, PR triage with the duplicate-PR pattern and decision table, Dependabot alerts triage, the pnpm overrides recipe for transitive alerts, code scanning triage and dismissal reasons, the Radix scan, report format, and how alerts we are not fixing get dismissed with a reason. The short human runbook is [`documentation/how-to/DEPENDABOT_GUIDE.md`](../../documentation/how-to/DEPENDABOT_GUIDE.md).

## Flow

1. **PRs** (§ Step 1): list open Dependabot PRs with CI state. Spot `npm_and_yarn` security PRs that duplicate a version PR and fail on `ERR_PNPM_OUTDATED_LOCKFILE`. For majors, read the `.0` release notes and confirm the affected packages' tests actually ran in the `Test` job log; run locally what CI skipped.
2. **Dependabot alerts** (§ Step 2): read open alerts via `gh api`, group by package, and classify each as has-a-PR / direct / transitive / no-fix.
3. **Overrides** (§ Step 3): for transitive alerts, trace the parent in `main`'s lockfile, check the fix is installable for us (module format, engines), and propose the `overrides` changes in `pnpm-workspace.yaml`. Build the override PR only after the user has confirmed the list.
4. **Code scanning** (§ Step 4): read open CodeQL alerts, look at the flagged line, and recommend either a fix PR or a dismissal with an accepted reason and a comment.
5. **Radix scan** (§ Step 5): once the user has signed in with `rx login`, read the `prod` findings per component with `rx get vulnerability`, work out from the version whether each comes from the base image, a tool in the image or the lockfile, and compare them with the checklist in the `Radix scan findings in prod` issue. Run only `rx get` commands.
6. **Report** (§ Step 6): print the report with the `gh` commands at the end.

## Boundaries

Report first. Do not approve, merge, close, or comment on PRs, do not dismiss alerts of either kind, do not create or edit the Radix tracking issue, and do not commit, push, branch, or open a PR, without an explicit go-ahead for that action. Do not send `@dependabot` commands without asking.

The permission config above is a backstop, not the rule. It matches on command prefixes, so it does not see a mutating command inside a compound one — `git add -A && git commit -m x` matches only `'*'`. Treat the § Boundaries list in the canonical playbook as the thing you actually follow, and ask before anything that changes a PR, an alert, a branch or the repo, whether or not a glob catches it.
