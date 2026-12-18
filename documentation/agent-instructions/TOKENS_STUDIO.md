# Tokens Studio Pipeline

This is the canonical playbook for working with the **Tokens Studio platform** and its `studio` CLI in this repository. Harness-specific entry points (`/tokens-studio` in Claude Code, the `tokens-studio` prompt in Copilot, the `tokens-studio` agent in OpenCode) reference this file rather than restating it.

Tokens Studio (the platform at `tokens.studio`) is the successor to the Tokens Studio Figma plugin: a collaborative web platform for managing design tokens with Git-like branching, immutable releases, and a CLI for pulling tokens into codebases. EDS is adopting it as the source for a new token pipeline, replacing the legacy Figma-REST-API sync over time.

## Relationship to the legacy pipeline

The current production pipeline — bidirectional Figma REST sync (`packages/eds-tokens-sync`) plus Style Dictionary generation and build (`packages/eds-tokens-build` → `packages/eds-tokens`) — is documented in [`documentation/how-to/TOKEN_SYSTEM_GUIDE.md`](../how-to/TOKEN_SYSTEM_GUIDE.md); read that guide for its details rather than restating them here. The Tokens Studio pipeline replaces the **sync source** (Figma REST → Studio platform). The generation/build stages are being reworked separately. Do not assume the legacy sync scripts, file-key configuration, or JSON layout apply to Studio-pulled tokens — they are different systems that coexist during the migration.

## Platform concepts

- **Organization → Project → Branch/Release.** An organization (e.g. "Equinor Design System") contains projects; each project has a permanent `main` branch (the approved source of truth) plus short-lived work branches.
- **Branching** is Git-like and event-sourced: branches isolate token changes, go through branch reviews, and merge back to `main`. Everything token-related is branch-aware (tokens, token sets, theme groups, variable collections).
- **Releases** are immutable snapshots of a branch's resolved tokens, named with semantic versions. Releases trigger webhooks/CI integrations. Pinning a pipeline to a release (rather than a branch head) gives reproducible builds.
- **Token format** follows the W3C DTCG (Design Token Community Group) interchange format; the platform can also emit raw token-set JSON and CSS variables.

## CLI setup in this repo

The CLI is `@tokens-studio/studio-cli` (binary name `studio`), installed as a **devDependency of `packages/eds-tokens`** — never a runtime dependency, and never installed with `npm` (this is a pnpm workspace; `npm install` fails on `workspace:` protocol deps).

- Run it from `packages/eds-tokens` via `pnpm exec studio <command>` (the binary is not on the global PATH). Package scripts get `node_modules/.bin` automatically, so `package.json` scripts can call `studio` directly.
- The package downloads its binary in a postinstall script. pnpm blocks build scripts by default, so the package must be set to `true` under `allowBuilds` in the repo-root `pnpm-workspace.yaml`. If the binary is missing ("Studio CLI binary not found"), check that list, then `pnpm rebuild @tokens-studio/studio-cli`.

## Authentication

- **Interactive (local dev):** `studio auth login` — device flow (browser + QR code). Credentials are stored in the OS keychain (macOS Keychain / Linux Secret Service / Windows Credential Manager; 1Password CLI if detected). This is interactive — the user runs it themselves, not the agent. `studio auth status` shows login state and token expiry; `studio auth logout` revokes and removes credentials.
- **CI:** service account tokens (long-lived, project-scoped, read and/or write, created under Integrations → Service Account Tokens in the platform) via the `STUDIO_SERVICE_TOKEN` environment variable or `--service-token-file <path>`. The `--ci` flag forces CI auth and disables interactive prompts. OIDC is auto-detected in GitHub Actions, GitLab CI, Bitbucket Pipelines, and Azure Pipelines — prefer OIDC over long-lived tokens where possible. Treat service tokens as secrets per `AGENTS.md` § Secrets & Credentials.
- Other environment variables: `STUDIO_API_URL` (API override), `STUDIO_PROXY`, `STUDIO_CA_BUNDLE`.

## Configuration (`.studio.json`)

`studio config init` creates `.studio.json`. The file has a `source` block, which names the project and the `ref` to pull from, and an `outputs` map. Each output is either an inline definition (`format`) or a stored Studio export reused by ID (`use`), and writes to its own `dir`. This is the v2 shape. The older `configurations` shape is deprecated, and `studio config migrate` rewrites a legacy file as v2 (it previews the change by default and writes only with `--write`):

```json
{
  "$schema": "https://tokens.studio/schema/cli/v2.json",
  "version": 2,
  "source": {
    "project": "4952a007-699a-4124-a043-124e80cc28d6",
    "ref": {
      "type": "branch",
      "name": "main"
    }
  },
  "outputs": {
    "eds": {
      "format": "raw",
      "dir": "src/tokens/raw"
    },
    "css": {
      "use": {
        "id": "39d37416-632b-4f04-b49b-cfaec63e3baa",
        "name": "EDS-CSS"
      },
      "dir": "src/tokens/css"
    }
  }
}
```

`studio outputs add <export-name> --as <key> --dir <dir>` adds a stored export by its name and writes the ID. The backup workflow pulls and copies only the outputs with `format: raw`, so a stored export added here is not backed up.

- The `ref` can reference a `branch`, a `release`, or a `tag` — pin to a release for reproducible builds.
- An output is `raw` (inline) or a stored export reused by ID: `EDS-CSS` (css), `EDS-DTCG` (dtcg) and `EDS-Typescript` (typescript). The TypeScript export builds every colour scheme and density in one run when `selections` is `included`, one file per combination, and the repo rebuilds the published by-set modules from them (see § The release pipeline below).
- `studio config show` displays the config; `studio config remove <alias>` (alias `rm`) removes a source from `.studio.json`. It does **not** delete already-pulled token files — clean those up manually.
- `.studio.json` is meant to be committed for team consistency.

### The TypeScript export settings

The published TypeScript files depend on these settings of the saved `EDS-Typescript` export ([ADR-0033](../adr/0033-token-code-output-architecture-tokens-studio-typescript-export.md), § Export settings this decision depends on). They are stored in Tokens Studio, so change them there and not in the repository. The values below were read from the saved configuration in [#5552](https://github.com/equinor/design-system/issues/5552) and have been in use since [#5930](https://github.com/equinor/design-system/pull/5930). Check them with `pnpm exec studio exports show c39c19df-2601-4a11-a728-d52654b12832` before relying on them.

| Setting      | Value                  | Effect                                                                                                                                                                                                                                     |
| ------------ | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `shapes`     | `theme-object`         | One `theme` object per file                                                                                                                                                                                                                |
| `keyCasing`  | `camelCase`            | `cornerRadius` instead of `corner-radius`. A key that starts with a digit stays as it is (`2xl`), and `scripts/build-ts-modules.mjs` renames it (`twoXl`). `naming.leadingDigits` is left at `quote`, because on a collision it only warns |
| `colorSpace` | `hex`                  | Hex colours, which React Native reads                                                                                                                                                                                                      |
| `gamut`      | unset, which is `auto` | A colour outside sRGB is moved to the nearest one at the same lightness and hue. `clip` clamps each channel instead, which the build step cannot detect                                                                                    |
| `values`     | `typed`                | Plain numbers without units, and shadows as lists of layers                                                                                                                                                                                |

`.studio.json` sets four options on the `ts` output on top of the saved export: `selections: included` (one `<scheme>-<density>.cjs` file per colour scheme and density from one run), `moduleFormat: cjs`, and `emitDeclarations` and `emitPackageJson` set to `false`, because pnpm treats a `package.json` inside the workspace as a package. `build-ts-modules.mjs` fails the release run when a changed setting gives kebab-case keys, colours that are not hex, unit strings or a missing colour scheme and density file.

## Command overview

| Command                                           | What it does                                                                                                                                                                                                                      |
| ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `studio info`                                     | CLI version, configuration, and auth status                                                                                                                                                                                       |
| `studio pull [output...]`                         | Render every output of a v2 `.studio.json` (or only the named ones) into its `dir`, and update `studio.lock`. Flags: `--dry-run` (writes nothing), `--locked` (exact lockfile versions), `--ci`                                   |
| `studio tokens pull [alias]`                      | Legacy `.studio.json` only (it refuses a v2 file): download token-set `.json` files plus `$themes.json` and `$metadata.json` to the source's output dir. Flags: `--dry-run`, `--force`, `--partial`, `--file`, `--locked`, `--ci` |
| `studio tokens watch [alias]`                     | WebSocket watch — auto-pulls when tokens change remotely                                                                                                                                                                          |
| `studio exports list / show / templates / schema` | Inspect saved export configurations, preset templates, and the JSON schema per format (`--format css` etc.)                                                                                                                       |
| `studio exports preview <name-or-id>`             | Render an export without saving anything (`--out` to write files, omit for a summary; `--config-file` to override)                                                                                                                |
| `studio exports create`                           | Create a saved export configuration — `--format` and `--name` required; `--template`, `--config-file` optional                                                                                                                    |
| `studio exports update <name-or-id>`              | Modify a saved configuration: `--name` (rename), `--template`, `--config-file` (replaces the config wholesale), `--clear-config`. The format cannot be changed — create a new configuration instead                               |
| `studio exports duplicate <name-or-id>`           | Clone a configuration; its only flag is `--new-name` (defaults to `<source> (copy)`)                                                                                                                                              |
| `studio exports run <name-or-id> --out <dir>`     | Run a saved export configuration and write the output                                                                                                                                                                             |
| `studio exports delete <name-or-id>`              | Delete a saved export configuration (`--force` skips the confirmation prompt) — **destructive, remote**                                                                                                                           |

Export formats on the platform: `css`, `scss`, `dtcg`, `figma`, `swift`, `android`, `compose`. `studio pull` renders every output of a v2 `.studio.json` (`studio tokens pull` is the older command for a legacy file and refuses a v2 file). Aliases: `studio login`/`logout` = `auth login`/`logout`, `studio init` = `config init`. Global flags everywhere: `--json`, `--verbose`, `--host`.

### Export gotchas (hard-won, July 2026)

- **Every export evaluates the platform's formulas, and the DTCG and CSS exports keep the aliases as references.** A palette step is a formula in the raw sets (`set_chroma(set_lightness(...))` in `src/tokens/raw/color/*.json`), and so is a calculation such as `{density.corner-radius.rounded} + {primitives.spacing.6}`. The DTCG export writes each formula as its result: `light.orange.9` in `dtcg/colors/default.json` is `{ "colorSpace": "oklch", "components": [0.52, 0.1520…, 58.7381] }`, and `density.corner-radius.rounded-outer` in `dtcg/density/comfortable.json` is `{ "unit": "px", "value": 5 }`. A token whose value is another token stays a `{...}` reference: `background.interactive.warning.emphasis.default` in `dtcg/semantic/default.json` is `{warning.9}`, and `warning.9` in `dtcg/color-scheme/light.json` is `{light.orange.9}`. The CSS export keeps the same chain as `var()` references and the calculation as `calc()`, and writes a palette step as `oklch(L C H)` rounded (four decimals for chroma, two for hue), also when the colour is outside sRGB (`--eds-light-orange-9: oklch(0.52 0.152 58.74)`). The TypeScript export is the only one that resolves the references, for the colour scheme and density of each file, and it writes colours as sRGB hex. For a colour outside sRGB it reduces the chroma at the same lightness and hue until the colour fits, so `background.interactive.warning.emphasis.default` is `#9c5400` in `light-comfortable.ts`, where clipping each channel of the same oklch value would give `#a64c00`. A tool that needs final values per mode reads the TypeScript export, or resolves the references in the DTCG or CSS export itself.
- **Reference export configurations by ID, not name, in anything automated.** A rename in the Studio UI silently breaks name-based `studio exports run` — this happened when `EDS` was renamed to `EDS-CSS` and would have failed the next release run.
- **`naming.prefix` (css config) must not include a trailing separator.** The schema example says `'ds-'`, but the CLI appends the casing separator itself: `eds-` produces `--eds--token` (double dash); use `eds`.
- **The `dtcg` format is config-less** — `exports schema --format dtcg` returns 404 and there are no templates. Create it with just `--format dtcg --name <name>`; it inherits the project's dimension/theme-group setup.

## Safety rubric

Classify every command before running it:

- **Safe, run freely:** any `--help`, `studio info`, `auth status`, `config show`, `exports list/show/templates/schema`, `exports preview` (without `--out`), `studio pull --dry-run`.
- **Edits or overwrites local files (fine in a clean git tree, mention it):** `studio pull` without `--dry-run` (it overwrites the `raw`, `css`, `dtcg` and `ts-export` folders and rewrites `studio.lock`), `exports run`/`exports preview --out`, `config init/add/remove` (edit `.studio.json` only).
- **Mutates remote state or credentials — always ask the user first:** `exports create/update/duplicate/delete`, `auth logout` (revokes and deletes stored credentials), and any push-like or write-scoped command that appears in future CLI versions. Remember the shortcut aliases (`studio logout` = `auth logout`) count too. When in doubt, treat a command as remote-mutating until `--help` proves otherwise.

## The release pipeline

`.github/workflows/tokens_studio_release.yaml` runs on every Tokens Studio release and opens/updates an automated PR (branch `tokens-studio-release`) with the full token state:

1. **Trigger:** the outbound **CI Trigger** in Studio (Integrations → CI Triggers, `eds-tokens-release`) sends a `repository_dispatch` event (type `tokens-release`) to this repo on `release.created`. It can be fired manually with its **Test** button.
2. **Auth:** the workflow authenticates back to Studio via GitHub OIDC against the inbound **CI Integration** (Integrations → CI Integration (Inbound); subject pattern `repo:equinor/design-system:ref:refs/heads/main`, read-only). The outbound trigger and the inbound integration are **separate configs** — a 403 `No matching CI integration found` from `studio ... --ci` means the _inbound_ integration is missing or misconfigured, no matter how healthy the trigger looks.
3. **Steps:** `studio pull`, which writes every output in `.studio.json`: the raw token sets into `src/tokens/raw/`, and the three saved export configurations, `EDS-CSS` (css), `EDS-DTCG` (dtcg) and `EDS-Typescript` (typescript), referenced by ID, into `src/tokens/css/`, `src/tokens/dtcg/` and the git-ignored `src/tokens/ts-export/` (the workflow clears those three folders first). The TypeScript output sets `selections` to `included` in `.studio.json`, so one run builds every colour scheme and density combination, one `<scheme>-<density>.cjs` file each. It also turns off the declarations and the `package.json` the export would otherwise write: pnpm treats a `package.json` inside the workspace as a package and would add it to `pnpm-lock.yaml`. Then `pnpm run strip:internal-token-sets` (`scripts/strip-internal-token-sets.mjs`, #5657), which removes the `foundation` and `input` palette-maths sets from the CSS and DTCG exports because Studio cannot yet exclude an `Enabled` set, then `pnpm run build:ts-modules`, which checks the six TypeScript files against the DTCG export (a separate export of the same tokens, used only as a checklist, no value comes from it) and publishes them in `src/tokens/ts/` as `<scheme>-<density>.ts`, one complete tree per colour scheme and density with the tokens of the semantic set only (ADR-0033 points 4 and 7; see the script header in `packages/eds-tokens/scripts/build-ts-modules.mjs` for the mechanics). It fails the run on a missing token, a token the DTCG export does not name, a value of the wrong type or not evaluated, a `$type` no check covers, a missing or unexpected selection, or two keys that would get the same name, and writes nothing in that case, and finally `pnpm run generate:css-bundle`, which widens the semantic layer to `:root, [data-color-scheme], [data-density]`, the density base to `:root, [data-density="comfortable"]` and the light colour scheme to `:root, [data-color-scheme="light"]`, so a page with no attribute is light (`scripts/widen-semantic-scope.mjs`, #5226, #5247, #5795; the bundler puts `color-scheme/light.css` before `dark.css` so `<html data-color-scheme="dark">` still wins) and concatenates the CSS export into a single committed bundle at `src/tokens/css/variables.css` (plain concatenation, deliberately not minified, wrapped in `@layer eds-tokens` behind the order statement `@layer eds-tokens-legacy, eds-tokens, eds-elements, eds-components;`, which must stay identical to the one in `packages/eds-core-react/src/components/next/index.css` — ADR-0033 point 6, #5423). The same step appends a generic family to every `--eds-family-*` declaration (#5701): `sans-serif` for `header` and `ui`, so an app that does not load Inter or Equinor gets a sans-serif rather than the browser's default serif, and `monospace` for `mono`, so figures in a numeric column keep lining up without Commit Mono (#5800). It happens inside the bundler, in memory, because the token value has to stay a single family name: the TypeScript modules carry the same value, and the React Native `fontFamily` it feeds takes one family name. The generic family is set per name in `FONT_FALLBACKS` in `scripts/generate-css-bundle.mjs`. The bundler fails the run if one of those names is missing from the export, and also if the export declares a family that is not in the table, so a family added in Tokens Studio opens no PR until someone adds it there with its generic family. The same step also converts the spacing primitives and the type-scale font sizes from px to rem with a 16px base (#5685, ADR-0031), so they follow the default font size a user sets in the browser. Line heights and corner radii alias the spacing primitives and become rem with them, while the shadow lengths and the `9999px` pill radius stay px. The two name lists are in `scripts/px-to-rem.mjs`, and the bundler fails the run on a px value that is on neither list or would need rounding. Studio, Figma, the DTCG export and the TypeScript modules keep px. After the colour-scheme files, the bundler also adds rules the export cannot write (#5795): the CSS `color-scheme` property on the selectors of each scheme, and `data-color-scheme="auto"`, a copy of the light declarations followed by a copy of the dark ones inside `@media (prefers-color-scheme: dark)`. It fails the run when `color-scheme/light.css` or `dark.css` is not a single rule block of custom properties, or when the two declare different names. Then comes `pnpm run check:css:names` (`scripts/assert-no-duplicate-names.mjs`, #5407), which fails the run on a custom-property name that collides — a self-reference, a name shadowed inside one scope, a name spread across two layer directories, or an unexpected overlap with the legacy bundle. It sits **before** the PR is created, so a colliding export opens no PR at all: the CSS name transform flattens both `.` and `-` to `-`, and Studio resolves by token name, so the platform preview looks healthy while the built CSS is broken. Then `pnpm run check:css:references` (`scripts/assert-css-references.mjs`) fails the run on a `var()` that points at a name the CSS export never declares, or on a chain of references that loops, which the TS converter used to catch as a side effect of resolving them. Then `pnpm run check:css:ladders` (`scripts/assert-colour-ladders.mjs`, #5683, ADR-0016 Confirmation 1 and D5) reads the step each colour role points at in the semantic layer and fails the run when a state ladder does not run default < hover < pressed on one tone inside steps 1 to 13, when the `text`, `icon` and `border` link roles differ in a state, when a `text` role and its `icon` role differ, or when a per-tone group does not use one step for every tone. It names no step, so a retuning that keeps those relationships passes, and it fails on a role it names that the export no longer declares. Then comes `pnpm run check:contrast` (`scripts/check-contrast.mjs`, #5382, ADR-0016 Confirmation 5), which measures the colour pairings documented in `foundation/colour/usage.mdx` in both schemes and every state, on the values in the generated TS modules. It fails the run when a pair is below the WCAG 2.1 AA minimum (4.5:1 for text, 3:1 for icons) and lists the documented exceptions and the pairs below their APCA target in the log without failing. It sits before the PR for the same reason as the name check. Last comes `pnpm run check:code-syntax` (`scripts/assert-code-syntax.mjs`, #5326), which fails the run when a token that ships a custom property lacks the Figma code syntax `codeSyntax.WEB` set to `var(<that property>)`, carries a value that differs from it (reported in its own category, since someone set it by hand and it needs a decision), or carries a `Web` key, which Studio ignores without an error. It also fails when a token the export does not ship carries a value, since there is no property for it to name, and when the CSS export declares a property that no token path derives, which means the export naming has changed. The elevation tokens are exempt by name, because the shadow parts and the two shadow colours exist to build `--eds-elevation-low` and `--eds-elevation-high`, the composites code uses, and in Figma `elevation/low` and `elevation/high` are effect styles, which cannot carry code syntax, so the description of each effect style can name its CSS composite instead.
4. **Output:** all four outputs (raw sets, CSS including the bundle, DTCG, TS) are committed to the release PR. They are **generated — never edit them by hand**. On every beta publish, `publish_tokens.yaml` injects them into the package `exports` map as `./next/css/*`, `./next/dtcg/*` and `./next/ts/*` (additively, alongside the stable legacy specifiers — see [`documentation/adr/0009-temporary-next-subpaths-for-eds-tokens-beta.md`](../adr/0009-temporary-next-subpaths-for-eds-tokens-beta.md)), so consumers on the beta line import e.g. `@equinor/eds-tokens/next/css/variables.css`. Storybook loads the beta bundle for the `/next` migration (#5224) — via a relative path locally, since the `./next/*` exports exist only at publish time.
5. **Cadence:** merging the `tokens-studio-release` PR makes release-please add an `eds-tokens` bump to its release PR; merging _that_ publishes `3.0.0-beta.N` to the `beta` dist-tag via `publish_tokens.yaml` — see [`documentation/how-to/BETA_RELEASE_GUIDE.md`](../how-to/BETA_RELEASE_GUIDE.md) § "`@equinor/eds-tokens`: Whole Package in Beta".

## Backup & recovery

The platform has **no undo, rollback or restore** — only a read-only version history of releases — and plugin changes push to Studio in real time. `.github/workflows/tokens_studio_backup.yaml` is the safety net for everything between releases: every hour (cron `23 * * * *`, plus manual `workflow_dispatch`) it runs `studio tokens pull` for all sources in `.studio.json` and commits changes to the orphan branch **`tokens-studio-backup`** (one directory per source alias — never merge this branch). Runs that find no changes make no commit. Auth is the same inbound CI Integration as the release pipeline — no extra setup. Failures alert via the Slack step; an hourly backup that fails silently is no safety net.

Unlike the release workflow, the backup does **not** install the pnpm workspace — it installs the CLI standalone with `npm install --prefix` outside the workspace (version resolved from the package's `devDependencies` range) and caches the install. This is the one sanctioned exception to "never install the CLI with npm": npm only fails on `workspace:` protocol deps _inside_ the workspace, and a full workspace install every hour just to obtain one binary is not worth the time.

**Recovery is manual — the CLI has no push command (only `pull`/`watch`):**

1. On the `tokens-studio-backup` branch, find the last good state: `git log --stat -- <alias>/`, then `git diff` between commits to locate when the bad change landed (hourly granularity).
2. Extract the affected token-set JSON from that commit: `git show <commit>:<alias>/<set>.json`.
3. Re-import the JSON into Tokens Studio (plugin / file upload), coordinated with the designers — never restore over in-progress work without agreeing on the target state first.
4. If the mistake also made it into a Studio release, the `tokens-studio-release` PR history holds the same data at release granularity.

## Staying current

The CLI and platform are young and move fast (v0.1.x as of the snapshot below). **Never answer Tokens Studio questions from memory alone.** In order of authority:

1. **The installed CLI is ground truth for commands.** Run `pnpm exec studio <command> --help` from `packages/eds-tokens` before asserting flags or behaviour. Help output is safe to run at any depth.
2. **The current docs site** is `https://documentation-v2.tokens.studio/` — fetch the relevant page when a question goes beyond the CLI surface. Key pages: `/cli/overview.html`, `/cli/authentication.html`, `/cli/configuration.html`, `/cli/pulling-tokens.html`, `/branching/how-branching-works.html`, `/releases/creating-a-release.html`, `/tokens/exporting-tokens.html`, `/integrations/service-account-tokens.html`, `/integrations/ci-cd-triggers.html`.
   ⚠️ `https://documentation.tokens.studio/` is the **legacy** docs site (old `tokensstudio` CLI, `.tokensstudio.json` config) — do not mix the two.
3. **Version check:** `npm view @tokens-studio/studio-cli dist-tags` shows `latest` and `rc`. Compare against the installed version (`studio --version`). If the installed version is newer than the snapshot below, regenerate the snapshot from `--help` output.

## Snapshot (July 2026, studio-cli 0.1.7)

Regenerate this section when the installed CLI version changes — run `studio --help` and the subcommand helps, and update the command table above if anything moved.

```
studio
├── auth        login | logout | status
├── config      init | add | remove | show
├── tokens      pull | watch          (alias: t; shortcut: studio pull)
├── exports     list | show | create | update | delete | duplicate
│               templates | schema | preview | run
├── info
├── completion
├── init / login / logout / pull      (shortcuts)
└── flags       --host --json --no-color --verbose
```

Known state in this repo at snapshot time: CLI installed as a devDependency of `packages/eds-tokens` and approved in `allowBuilds`. `.studio.json` lives in `packages/eds-tokens` (one `source`, project `4952a007-699a-4124-a043-124e80cc28d6` on branch `main`, and four outputs: `eds` (raw, `src/tokens/raw`), and `css`, `dtcg` and `ts`, which reuse the three saved exports below by ID and write to `src/tokens/css`, `src/tokens/dtcg` and `src/tokens/ts-export`). Three saved export configurations on the project: `EDS-CSS` (css, id `39d37416-632b-4f04-b49b-cfaec63e3baa`, prefix `eds`, split layout, density base comfortable, default `rootSelector: ":root"` — the semantic layer is widened to `:root, [data-color-scheme], [data-density]` repo-side by `scripts/widen-semantic-scope.mjs` because the export has no per-layer selector and widening every layer would break the density cascade, see #5226 and #5247), `EDS-DTCG` (dtcg, id `019463d4-9bef-4e37-9425-6de80eec87c8`) and `EDS-Typescript` (typescript, id `c39c19df-2601-4a11-a728-d52654b12832`, `selections: included`, CommonJS, read by `scripts/build-ts-modules.mjs`). CI auth is OIDC (`id-token: write` + `--ci`) — no service token stored. Two workflows use it: `tokens_studio_release.yaml` (release-triggered, § The release pipeline) and `tokens_studio_backup.yaml` (hourly cron, § Backup & recovery).
