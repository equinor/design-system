# Dependabot Duty

This is the canonical playbook for the weekly Dependabot rotation. Harness entry points (`/dependabot-duty` in Claude Code, the `dependabot-duty` prompt in Copilot, the `dependabot-duty` agent in OpenCode) all reference this guide rather than restating it.

The short human runbook lives in [`documentation/how-to/DEPENDABOT_GUIDE.md`](../how-to/DEPENDABOT_GUIDE.md). This document is the long version: what an agent should check, in which order, and what it must **not** do on its own.

Dependabot duty has four parts, and all four are part of the job:

1. **Open Dependabot PRs** — review, merge, or close.
2. **Dependabot alerts** on the repo's Security tab — vulnerabilities that did not get a PR, usually transitive dependencies that need an `overrides` entry in `pnpm-workspace.yaml`.
3. **Code scanning alerts** on the same tab — CodeQL findings in our own source, which are either fixed or dismissed with a reason.
4. **The Radix vulnerability scan** of the `prod` container images. It finds what the first three cannot see: packages in the base images and tooling installed into the images.

Historically only the first part got done. The alerts pages are where the critical and high findings accumulate.

## Prerequisites

- `gh` CLI authenticated against `github.com`. Check with `gh auth status`.
- The token needs the `security_events` scope to read alerts. The same scope covers both the Dependabot alerts call in § Step 2 and the code scanning call in § Step 4. If either returns `403` or an empty list while the Security tab shows alerts, run `gh auth refresh -s security_events` (the user does this — it is interactive).
- A local checkout with `node_modules` installed, for the override workflow in § Step 3.
- The Radix CLI (`rx`), signed in, for § Step 5. The user signs in with `rx login`, which is interactive.

Where `gh` is not available — for instance Copilot in the IDE without a terminal, though agent mode can run one — walk the user through the checks instead and have them read the Security tab manually.

## Boundaries

This is a **report-first** workflow. The agent gathers, verifies, and recommends. The user acts.

- Never `gh pr review --approve`, enqueue a PR (`gh api graphql … enqueuePullRequest`), `gh pr close`, or `gh pr comment` without an explicit go-ahead for that specific PR. Batch approval ("merge all the green ones") is fine once given, but state which PRs it covers. Approving Dependabot PRs after a go-ahead is the one exception to the rule that agents do not approve PRs (see [`AGENTS.md`](../../AGENTS.md) § PR Reviews and the Project Board).
- Never commit, push, create a branch, or open a PR without confirmation ([`AGENTS.md`](../../AGENTS.md) § Git Workflow applies).
- Never dismiss an alert of either kind (`gh api --method PATCH … -f state=dismissed`) without a go-ahead for that specific alert. A dismissal is recorded against the person whose token ran it, and it does not reopen on its own.
- The agent builds code in two places only, both after the user has seen and approved the proposal: the override PR in § Step 3, on its own branch, and a small fix pushed to a Dependabot branch under the "CI red, real breakage" row of the decision table. Nothing else.
- Do not run `@dependabot` commands (`rebase`, `recreate`) without asking; they trigger CI and rewrite the PR branch.
- Run only `rx get` commands. Other `rx` commands can start deployments or change the Radix application.
- Never create or edit the Radix tracking issue (§ Step 5) without a go-ahead.

## Step 1 — Triage open PRs

List everything Dependabot has open, with CI state:

```bash
gh pr list --author app/dependabot --state open --limit 50 \
  --json number,title,createdAt,mergeable,mergeStateStatus,reviewDecision,statusCheckRollup,files
```

For each PR record: package(s), from → to version, update type (patch / minor / major, read it from the title), group (`all-dependencies`, `npm_and_yarn`, `storybook`, …), CI conclusion, files touched. When the user takes a PR, add them as its reviewer, as [`PR_REVIEWS.md`](./PR_REVIEWS.md) § Claim the PR and the labels describes.

### Duplicates

Dependabot regularly opens two PRs for the same bump: a `npm_and_yarn` **security** PR from the alerts feed and a scheduled **version** PR. They are not identical:

- The security PR sometimes updates only `package.json` and not `pnpm-lock.yaml`. It then fails `setup` with `ERR_PNPM_OUTDATED_LOCKFILE`. Confirm by reading the failed job log (`gh run view --job <id> --log`), not by guessing.
- The version PR has the lockfile change and passes.

Recommend: merge the passing one, close the other with a one-line comment pointing at the merged PR. Do not try to fix the lockfile on the security PR.

Dependabot closes its own superseded PRs, so a `--state open` listing will not show them. Nothing to do there.

### Decision table

| Situation                                     | Recommendation                                                                                                                       |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| CI green, patch or minor, any group           | Recommend approve + add to the merge queue                                                                                           |
| CI green, major                               | Read the release notes for the `.0` release (see below) before recommending anything. Check the coverage gap in the next subsection. |
| CI red, lockfile out of date on a security PR | Recommend closing as a duplicate of the passing version PR                                                                           |
| CI red, `ERR_PNPM_IGNORED_BUILDS` in `setup`  | A new dependency has an install script. Propose adding it to `allowBuilds` in `pnpm-workspace.yaml` (see below)                      |
| CI red, real breakage                         | Follow "When CI fails" in the runbook: flaky → recommend a rerun, easy → propose the fix, complex → recommend closing with a comment |
| Merge conflict                                | Recommend `@dependabot rebase`, or closing and letting Monday's run recreate it                                                      |

Every cell is a recommendation for the report, not an action to take. The user runs the commands.

One caveat on the "easy → propose the fix" path: pushing a commit to a Dependabot branch makes Dependabot stop updating that PR, so a later rebase or recreate has to be done by hand. Say so when proposing it, and ask before pushing.

`main` has a merge queue. The queue tests each PR on top of `main` and the entries ahead of it, then merges it, so a PR that is only `BEHIND` needs no rebase, and several PRs can be queued at once. `gh pr merge` fails with `Auto merge is not allowed for this repository`, with or without `--squash`. Add the PR to the queue with the `enqueuePullRequest` command in the report template instead, or click **Merge when ready** in the browser.

### `ERR_PNPM_IGNORED_BUILDS`

pnpm 11 fails `setup` when a newly added package has an install script (`preinstall`, `install` or `postinstall`) that is not listed in `allowBuilds` in `pnpm-workspace.yaml`. The error names the package. Find which dependency pulls it in, then check those scripts (`npm view <pkg>@<ver> scripts`). If the script only builds from source as a fallback, because prebuilt binaries ship as optional per-platform packages, add it as `false`, as with `esbuild`. Use `true` only when the package does not work without its script. Example: jest 30 pulls in `@parcel/watcher` through `jest-haste-map` (#5591).

### Grouped PRs with one bad major

A group PR (`testing`, `storybook`, …) can bundle one major we cannot take yet with several we can. Do not close the whole group for one package. Propose a commit on the Dependabot branch that keeps the incompatible package on its previous range in the affected `package.json`, re-resolves the lockfile, and says why in the commit body. Packages that must move with something else (for example `jest-expo`, which follows the Expo SDK, and the `jest` major it depends on) go to the issue for that upgrade. The caveat above about Dependabot no longer updating the branch applies.

### Majors: release notes and coverage

For a major, fetch the breaking-changes list from the tag that started the major, not only the patch Dependabot happened to land on:

```bash
gh api repos/<owner>/<repo>/releases/tags/v<major>.0.0 --jq .body
```

Read it against **our** usage: which packages depend on it (`grep -rn '"<pkg>"' apps/*/package.json packages/*/package.json`), their config files, and whether any `@<pkg>/*` companion packages must move to the same major.

Then verify the tests that would catch a break actually ran. The root `pnpm run test` script does **not** run every package. As of October 2026, `packages/eds-tokens-build` has a vitest suite that is not in the root script and therefore never runs in the `Test` CI job. (`packages/eds-tokens` was added in #5558.) Check the job log:

```bash
gh pr checks <n>                         # find the Test job URL / id
gh run view --job <job-id> --log | grep -E 'pnpm --filter @equinor/|Test (Files|Suites)'
```

If `gh run view --job … --log` prints nothing, fetch the same log through the API: `gh api repos/equinor/design-system/actions/jobs/<job-id>/logs`.

Three things that make the obvious grep miss everything:

- Job log lines are timestamp-prefixed, so anchoring with `^` never matches.
- The package headers are `$ pnpm --filter @equinor/<pkg> run test`, not the `> @equinor/<pkg>` you would expect from a local `pnpm run`.
- The two runners print different summaries: vitest says `Test Files`, jest says `Test Suites`. Matching only one silently drops half the packages.

The result reads as one line per package followed by its summary, which is what makes the gap visible. On an October 2026 run it lists `eds-utils`, `eds-core-react`, `eds-lab-react`, `eds-data-grid-react`, `eds-color-palette-generator`, `eds-mobile-components` and `eds-tokens`, and not `eds-tokens-build`.

If an affected package is missing from the log, run its tests locally against the PR's version before recommending a merge. Say in the report which suites CI covered and which you ran yourself.

## Step 2 — Triage Dependabot alerts

Read the open alerts, worst first:

```bash
gh api --paginate '/repos/equinor/design-system/dependabot/alerts?state=open&per_page=100' \
  --jq '.[] | "\({critical:0,high:1,medium:2,low:3}[.security_advisory.severity] // 9)\t\(.security_advisory.severity | ascii_upcase)\t\(.dependency.package.name)\t\(.dependency.manifest_path)\t\(.security_vulnerability.vulnerable_version_range)\tfix: \(.security_vulnerability.first_patched_version.identifier // "none")\t\(.security_advisory.ghsa_id)"' \
  | sort | cut -f2-
```

Three things the obvious version of this command gets wrong:

- `--paginate` is not optional. `per_page=100` on its own truncates silently, which is the worst failure mode for a sweep meant to catch what the PRs miss. The open list is short today, but the same endpoint returns six pages for `state=fixed`, so the cap is not theoretical.
- Sorting on the severity word alone is alphabetical, not severity order — it puts `LOW` above `MEDIUM`. Hence the numeric rank column, stripped again by `cut`.
- `--jq` runs **once per page**, not once over the whole result. Streaming expressions like `.[] | …` are fine; aggregates are not. `--jq length` against a six-page result prints six numbers, not their sum. Use the streaming form, or drop `--jq` and pipe the pages through `jq -s`.

Same alert often appears several times (one per manifest, one per advisory). Group by package and vulnerable range before counting.

Classify each package:

| Class                 | How to tell                                          | Action                                                                      |
| --------------------- | ---------------------------------------------------- | --------------------------------------------------------------------------- |
| **Has a PR**          | An open Dependabot PR bumps it                       | Handled in Step 1; note the link                                            |
| **Direct dependency** | `manifest_path` is a `package.json`                  | Bump the dependency in that package; usually Dependabot already opened a PR |
| **Transitive**        | `manifest_path` is `pnpm-lock.yaml` and no PR exists | Override, see Step 3                                                        |
| **No fix**            | `first_patched_version` is `none`                    | Recommend a dismissal with a reason, see below                              |

Critical and high without a PR are fixed the same week. Medium and low are fixed when they ride along in the same override PR, otherwise dismissed with a reason.

### Alerts we are not going to fix

"Log it and move on" means dismissing the alert with a reason and a comment, the same way code scanning alerts are handled in § Step 4. The reasoning then lives on the alert rather than in a document that has to be found first.

| Reason           | When                                                                  |
| ---------------- | --------------------------------------------------------------------- |
| `tolerable_risk` | No patched version exists, or the fix is riskier than the advisory    |
| `no_bandwidth`   | Fixable, but not this week — the honest answer when the week runs out |
| `not_used`       | The vulnerable code path is not reachable from anything we ship       |
| `inaccurate`     | The advisory does not apply to how the package is used here           |
| `fix_started`    | A PR is open for it                                                   |

```bash
gh api --method PATCH /repos/equinor/design-system/dependabot/alerts/<n> \
  -f state=dismissed \
  -f dismissed_reason=tolerable_risk \
  -f dismissed_comment='<why, in one sentence>'
```

Always recommend a `dismissed_comment`. A dismissal without one tells the next person nothing, and they will re-investigate from scratch.

### Re-check what was dismissed earlier

A dismissed alert does not reopen on its own, not even when a patched version finally ships. So the sweep has to look. Read the whole parked pile in one pass, every week:

```bash
gh api --paginate '/repos/equinor/design-system/dependabot/alerts?state=dismissed&per_page=100' \
  --jq '.[] | select(.dismissed_reason == "tolerable_risk" or .dismissed_reason == "no_bandwidth")
        | "\(.security_advisory.severity | ascii_upcase)\t\(.dependency.package.name)\t\(.dismissed_reason)\tfix: \(.security_vulnerability.first_patched_version.identifier // "still none")\t#\(.number)\tsince \(.dismissed_at[:10])\t\(.dismissed_comment // "(no comment)")"'
```

Read the two reasons differently, because they were parked for different causes:

- **`tolerable_risk` that now shows a fix.** This is the one that changed. It was parked because no patch existed, and now one does. Report it as a candidate for the override PR in § Step 3, with the original comment for context.
- **`tolerable_risk` that still shows `still none`.** Unchanged, and invisible unless someone looks — including if the risk grew because the package became reachable from shipped code. Worth a glance at whether the comment still describes the situation. Goes in the report's "Still parked" table.
- **`no_bandwidth`.** These always had a fix; that is what the reason means. They are not news, so do not report them as "now fixable" — list them in "Still parked". A `no_bandwidth` entry whose `dismissed_at` is several weeks old is the signal: either do it or re-park it as `tolerable_risk` with an honest reason.

A pile that keeps growing, or an entry whose comment no longer matches reality, is worth raising with the team rather than re-dismissing.

## Step 3 — Fix transitive alerts with pnpm overrides

The repo already uses `overrides` in `pnpm-workspace.yaml` for this. PRs #5177, #5368 and #5472 show the keys and ranges to use, but they predate pnpm 11 and edit `pnpm.overrides` in the root `package.json`. pnpm 11 no longer reads that field, so the overrides moved to `pnpm-workspace.yaml` in #5485, and new entries go there.

### 3a. Establish what is actually installed

Find the installed version(s) and who pulls each one in. The parent tells you whether an override is safe (a `^` range in the parent) or will fight a pin.

The quick way, if the checkout is installed:

```bash
pnpm why -r <pkg> | head -40
```

It prints the chain from each workspace package down to the vulnerable version, which is more legible than counting lockfile indentation. Two caveats: the output repeats the same path many times in a large tree, so pipe it through `head` or grep for the version you care about; and it reflects what is **installed locally**, not what `main` resolves to. If the branch's lockfile differs from `main`'s, `pnpm why` is describing the branch.

The authoritative version, for what `main` actually ships:

```bash
git show origin/main:pnpm-lock.yaml > /tmp/main-lock.yaml
grep -oE "^  '?<pkg>@[0-9][^'(:]*" /tmp/main-lock.yaml | sort -u      # resolved versions
```

In the `snapshots:` section, every entry lists its dependencies two indent levels deeper; the parents of `<pkg>@<ver>` are the entries whose block contains `<pkg>: <ver>`.

### 3b. Check the fix is real for us

```bash
npm view <pkg> versions --json | tail          # does the patched version exist for this major line?
npm view <pkg>@<fix> type engines              # ESM-only? new Node floor?
```

Do **not** override when:

- The fix jumps to a version that changes module format (`"type": "module"` where the parent is CommonJS) or raises `engines.node` above what the parent supports. Example: `decode-uri-component` 0.2 → 0.5 is ESM-only while `query-string@7` (Expo) is CJS.
- The fix crosses a 0.x "major" in a build-tool chain (`esbuild` 0.27 → 0.28 under `tsup`) for a low-severity advisory. Not worth the risk; recommend dismissing it as `tolerable_risk` with the reason in the comment.
- The alert has no patched version.

### 3c. Write the override

Edit `overrides` in `pnpm-workspace.yaml`:

- Raise an existing key in place rather than adding a second key for the same package.
- When several majors of a package coexist, key per major (`'js-yaml@^3'`, `'js-yaml@^4'`) so one override cannot pull a parent onto the wrong major.
- Use `>=<fix>` for a floor, or `>=<fix> <next-major` when the next major is known to break parents (`undici: '>=8.9.0 <9'`).

### 3d. Re-resolve and verify

```bash
pnpm install --no-frozen-lockfile
git diff pnpm-lock.yaml | grep -E '^[-+]  [^ ]'      # added / removed package versions
pnpm install --frozen-lockfile                        # must pass, this is what CI runs
```

The lockfile diff must only touch the target packages and their direct resolutions. If unrelated packages moved, a range in the override is too loose; tighten it.

Re-run the resolved-versions grep from 3a against the new lockfile and put the before/after table in the report.

Local `pnpm run build:core-react` can fail in a worktree for reasons unrelated to the lockfile (duplicate `@types/react` copies). If it fails, rebuild with `main`'s lockfile in the same checkout before blaming the override; CI is the deciding test.

### 3e. Ship it

One PR, hidden commit type, no scope:

```
chore: bump pnpm overrides to resolve transitive dependabot alerts
```

PR body: a before/after table per package with severity and the parent that pulls it in, and a "deliberately left out" list with the reason for each. Commit, push, and `gh pr create` only after the user has confirmed.

## Step 4 — Triage code scanning alerts

The Security tab has a second list: CodeQL findings in our own source, rather than in a dependency. These never produce a PR, so nothing surfaces them except this step.

### How it is set up

Code scanning runs through CodeQL **default setup**, not a workflow file — there is no `codeql.yml` in `.github/workflows/`, so do not go looking for one and do not propose a PR to change the configuration. It lives in the repo's Settings → Code security. Current configuration:

```bash
gh api /repos/equinor/design-system/code-scanning/default-setup
# state: configured · languages: actions, javascript, javascript-typescript, typescript
# query_suite: default · schedule: weekly
```

Two CodeQL check runs therefore appear on every PR: `CodeQL` (security queries) and `CodeQL - Code Quality`. Both are informational on the PR itself; the alerts they raise land on the Security tab.

### Read the open alerts

```bash
gh api --paginate '/repos/equinor/design-system/code-scanning/alerts?state=open&per_page=100' \
  --jq '.[] | "\(.rule.security_severity_level // .rule.severity | ascii_upcase)\t\(.rule.id)\t\(.most_recent_instance.location.path):\(.most_recent_instance.location.start_line)\t#\(.number)"'
```

`rule.security_severity_level` is the CVSS-derived level and is what the Security tab sorts on; quality rules have no such level, hence the fallback to `rule.severity`. This list is usually empty, so the step normally costs half a minute. It is still the part of the duty that was never written down anywhere.

### Decide per alert

Read the flagged line before judging. `most_recent_instance.location` gives the path and line; the alert's `html_url` shows the data-flow path CodeQL followed.

| Finding                                     | Recommendation                                                                                         |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Real, reachable from consumer input         | Fix it in a normal PR, referencing the rule id in the description                                      |
| Real but only in test or Storybook fixtures | Recommend dismissal with reason `used in tests`                                                        |
| CodeQL is wrong about the flow              | Recommend dismissal with reason `false positive`, and say in the comment which step of the flow breaks |
| Real, but already handled elsewhere         | Recommend dismissal with reason `mitigated`, naming the control that handles it                        |
| Real, low severity, not worth the churn     | Recommend dismissal with reason `won't fix`                                                            |

`false positive`, `won't fix`, `used in tests` and `mitigated` are the only values the API accepts for `dismissed_reason`. The dismissal goes in the report for the user to run:

```bash
gh api --method PATCH /repos/equinor/design-system/code-scanning/alerts/<n> \
  -f state=dismissed \
  -f dismissed_reason='false positive' \
  -f dismissed_comment='<why, in one sentence>'
```

`dismissed_comment` is optional to the API and mandatory for us — a dismissal without one is indistinguishable from someone clearing the list, and the next person on duty has no way to re-check the judgement. It is capped at 280 characters.

A dismissal sticks. GitHub's wording is "next time code scanning runs, the same code won't generate an alert" — so the flagged code stops being reported until it changes enough to be a different alert. Both alert types behave the same way here: nothing reopens on its own, which is why the comment carries the whole weight of the decision.

That also means the dismissed code scanning list deserves the same periodic look as the parked Dependabot alerts in § Step 2:

```bash
gh api --paginate '/repos/equinor/design-system/code-scanning/alerts?state=dismissed&per_page=100' \
  --jq '.[] | "\(.rule.security_severity_level // .rule.severity | ascii_upcase)\t\(.rule.id)\t\(.dismissed_reason)\t\(.dismissed_comment // "(no comment)")"'
```

List them in the report's "Dismissed code scanning alerts" table, so the judgement stays visible after the alert leaves the open list.

## Step 5 — Read the Radix vulnerability scan

Radix, Equinor's hosting platform, runs the `eds` application. Its components are `docs`, `storybook`, `demo` and `color-palette-generator`, and `radixconfig.yaml` names the Dockerfile each one is built from. Radix scans the container image of every running component and shows the counts in the Vulnerabilities column of the [environments page](https://console.radix.equinor.com/applications/eds/envs). The scan sees the operating system packages and the web server in the base images, and tooling installed into the images such as the global pnpm. Dependabot and CodeQL read only the repository's dependency files and source, so nothing else in the duty covers these.

Only `prod` is in scope. It builds from `main` and serves eds.equinor.com and storybook.eds.equinor.com. `dev` builds from `feat/*` branches and is left out.

### Install and sign in

Install `rx` as the [Radix CLI README](https://github.com/equinor/radix-cli#installation) describes: download the `.tar.gz` for your platform from the latest release and put `rx` in a folder on your `PATH`. The README moves it to `/usr/local/bin` with `sudo`. A folder you own, such as `~/.local/bin`, works without `sudo`. That folder is not on `PATH` by default on macOS, so add `export PATH="$HOME/.local/bin:$PATH"` to `~/.zshrc` and start a new terminal and agent session, or the agent gets `command not found` when it runs `rx`.

`rx login` opens an Equinor sign-in in the browser, so the person on duty runs it at the start of the duty. The agent cannot do it for them. After that, the agent can run the read commands below.

Where `rx` is not available, read the Vulnerabilities column on the environments page and open each component to see its findings.

### Read the findings

```bash
rx get vulnerability -a eds -e prod                                   # counts per component
rx get vulnerability -a eds -e prod --component <name> -o json \
  > /tmp/rx-<name>.json                                                # every finding in one component
```

The JSON has the scanned `image`, the `scanTime`, a `vulnerabilitySummary` and a `vulnerabilities` list with `packageName`, `version`, `severity`, `cve`, `title` and `cvss` for each finding. Group the findings by package to see how many causes there are:

```bash
jq -r '.vulnerabilities | group_by(.packageName + " " + .version)[]
  | "\(.[0].packageName) \(.[0].version)\t" + ([.[].severity] | group_by(.) | map("\(.[0]):\(length)") | join(","))' \
  /tmp/rx-<name>.json | sort
```

Four things that are easy to get wrong (checked with `rx` 1.40.3 in December 2026):

- `rx get vulnerability -a eds` without `-e` can fail with `status 500`, although it has also worked and returned both `dev` and `prod`. Start from `-e prod`, which is the environment in scope.
- A component call sometimes fails with `status 500` too. Retry it once before reporting it as failed.
- The command's help text shows `--json` in an example, but that flag does not exist. Use `-o json`.
- When a critical finding exists, `rx` prints `critical vulnerability found` to stderr and still exits with 0. Keep stderr out of the JSON file, or `jq` fails to parse it. Only `--fail-on-critical` turns a critical finding into an exit code (2).

The counts from `-e prod` are the same as the ones on the console page. Check that `scanTime` is recent. A scan is only as current as the advisory data it was run with, so an old one can miss CVEs published since.

### Find where each finding comes from

The scan gives a package name and version, not a file path. The version format tells you where the package comes from:

| Version looks like                                  | Comes from                                                                                          | Fix                                                                                                                                                                                                                                                                                       |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| An Alpine release suffix, such as `1.30.6-r1`       | An Alpine package in the base image, including nginx in `nginxinc/nginx-unprivileged:stable-alpine` | Move the Dockerfile to a base image with the fix. For a floating tag such as `stable-alpine`, check whether upstream has published a fixed image                                                                                                                                          |
| A Debian suffix, such as `8.14.1-2+deb13u4`         | A Debian package in an image                                                                        | Find which Dockerfile stage or base image adds it before choosing a fix                                                                                                                                                                                                                   |
| A plain version of an npm package, such as `6.28.0` | Either a dependency in `main`'s lockfile, or tooling installed in the image                         | Look up the package at that exact version in `main`'s lockfile, as in § Step 3a. If it is there, it is also a Dependabot alert and § Step 2 handles it. If not, find the tool that bundles it, such as the global pnpm or the npm in the Node image, and bump that tool in the Dockerfile |

Critical and high findings that have a fix are fixed the same week, as with Dependabot alerts. Medium and low are fixed when the same image is being changed anyway. Every cause not fixed that week, whatever its severity, goes on the tracking issue below.

### Findings we do not fix

Radix has no way to dismiss a finding, so the record is one GitHub issue, titled `Radix scan findings in prod`, that stays open. Its body is a checklist with one line per cause, meaning one package in one base image or one tool, not one per CVE. Each line names the package and version, the components, the severity and CVEs, and why it is not fixed, for example that upstream has not published a fixed image yet. A cause that needs real work gets its own issue or PR, linked from its line, as #5877 is for the global pnpm.

Find the issue by the exact phrase, because a plain search for the words also matches other Radix issues:

```bash
gh issue list --state open --search '"Radix scan findings in prod" in:title'
```

Each week, compare the scan with the checklist. A cause that is not on the list goes in the report as new and is added to it. A cause that has gone from the scan is ticked off. The report ends with the updated body for the user to apply with `gh issue edit`. If the issue does not exist yet, propose creating it from that week's findings.

## Step 6 — Report

Print the report to chat (or to the path the user gave). Shape:

```markdown
## Dependabot duty — <date>

### Open PRs

| PR  | Bump | Type | CI  | Recommendation |
| --- | ---- | ---- | --- | -------------- |

### Dependabot alerts without a PR

| Severity | Package | Installed | Fix | Pulled in by | Action |
| -------- | ------- | --------- | --- | ------------ | ------ |

### Code scanning alerts

| Severity | Rule | Location | Alert | Recommendation |
| -------- | ---- | -------- | ----- | -------------- |

### Parked earlier, fixable now

| Severity | Package | Dismissed as | Fix available | Alert |
| -------- | ------- | ------------ | ------------- | ----- |

### Still parked

| Severity | Package | Dismissed as | Fix | Parked since | Alert | Comment |
| -------- | ------- | ------------ | --- | ------------ | ----- | ------- |

### Dismissed code scanning alerts

| Severity | Rule | Dismissed as | Comment |
| -------- | ---- | ------------ | ------- |

### Radix scan (prod)

| Component | Severity | Package | Installed | CVEs | Comes from | On the list | Action |
| --------- | -------- | ------- | --------- | ---- | ---------- | ----------- | ------ |

### To dismiss

| Alert | What | Reason | Comment |
| ----- | ---- | ------ | ------- |

### Commands to run

gh pr review <n> --approve
gh api graphql -f query="mutation{enqueuePullRequest(input:{pullRequestId:\"$(gh pr view <n> --json id --jq .id)\"}){mergeQueueEntry{position state}}}"
gh pr close <n> --comment "Superseded by #<m>, which includes the lockfile update."
gh api --method PATCH /repos/equinor/design-system/dependabot/alerts/<n> -f state=dismissed -f dismissed_reason=tolerable_risk -f dismissed_comment='<why>'
gh api --method PATCH /repos/equinor/design-system/code-scanning/alerts/<n> -f state=dismissed -f dismissed_reason='false positive' -f dismissed_comment='<why>'
gh issue edit <n> --body-file <file> # the Radix tracking issue, with the updated list
```

Leave out the sections with nothing in them rather than printing empty tables.

Put the exact `gh` commands at the end so the person on duty can paste them. The agent does not run them without a go-ahead.

## Where the reasoning lives

There is no separate log. An alert we are not fixing gets dismissed with a reason and a comment — § Step 2 for Dependabot alerts, § Step 4 for code scanning — and that dismissal _is_ the record. It sits on the alert, it is filterable (`state=dismissed`), and the weekly re-check in § Step 2 brings anything back that has since become fixable.

The Radix scan is the exception, because Radix cannot dismiss a finding. Its record is the tracking issue from § Step 5, and the weekly comparison with the scan does the re-check.

If you find yourself wanting to write the reasoning down somewhere else, the dismissal comment is too short or too vague. Fix the comment.

## Follow-ups this playbook knows about

- `packages/eds-tokens-build` tests are not in the root `test` script (October 2026). Until that is fixed, run them locally for any vitest or vite major.
- `image-size` 1.x (high, via `metro`) has no patched release on its major line. Alerts #602 and #603 are dismissed as `tolerable_risk`, and the Expo and React Native upgrade in #5580 removes it.
- `eds-mobile-components` stays on `jest` 29, `jest-expo` 55 and `@testing-library/react-native` 13 until the Expo upgrade in #5580. Dependabot will keep proposing these majors in the `testing` group. Hold them back as in #5591.
