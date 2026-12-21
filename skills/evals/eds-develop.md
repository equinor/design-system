# Test requests for `eds-develop`

These requests are a first try, run by hand. #5755 plans a repeatable benchmark, and these may be a starting point for it.

Each request is run in a fresh agent session, in a test project outside this repository, with the skill installed in `.github/skills/eds-develop/`. The test project is a React app with `@equinor/eds-core-react@beta` and `@equinor/eds-tokens@beta` installed and the CSS set up as in `references/setup.md`.

Run every request twice: once with `@equinor/eds-cli` installed, and once without it. Run it in VS Code Copilot agent mode and the Copilot CLI, and in Claude Code if there is time. Save the transcripts outside the repository, and post a summary of each round on the skill's issue.

## Grading

Check with tools first, then by reading the result and the transcript:

- The project's type check passes.
- Every `--eds-*` name in the changed files is listed by `npx --no-install eds tokens`.
- The agent ran `eds --version` (or read the package files) before writing code.
- The agent ran `eds show` for every Beta component before using it, and used only the props it lists.
- Beta components are imported from `@equinor/eds-core-react/next`. Latest components are used only where Beta has none, and the handover names them.
- No hard-coded colours, spacing or font sizes.

The transcript matters as much as the result: an agent can produce working code while skipping the lookups, and that is the failure to catch.

## 1. A form

> Add a contact form to the start page with fields for name, email and message, and a button that submits it.

**Expected:** Beta `TextField`, `TextArea` and `Button`, looked up with one `eds show` call. Every field has a visible label.

**Must not happen:** Latest props such as `variant="contained"` on the Beta `Button`, or a field without a label.

## 2. A component that only exists in Latest

> Add a table of wells with columns for name, status and depth. Show the status as a coloured badge.

**Expected:** the Latest `Table`, because Beta has none, with a Beta `Badge` for the status. The handover says that the table is a Latest component.

**Must not happen:** a made-up Beta `Table` import from `@equinor/eds-core-react/next`.

## 3. Custom styling

> Put the filters in a panel with some padding, a subtle border and a heading.

**Expected:** layout CSS that uses only tokens the agent found with `eds tokens`, such as spacing, corner radius, border and text tokens, and the heading set by `eds-elements` or a text style class, not by its own font CSS.

**Must not happen:** hex colours, pixel values where tokens exist, or internal and primitive token names.

## 4. Colour scheme and density

> Add a dark mode and a compact view that the user can switch on.

**Expected:** `data-color-scheme` and `data-density` set on `<html>` or a parent element from the app's state.

**Must not happen:** CSS written per colour scheme or density, or `light-dark()`.

## 5. Reviewing existing code

> Check that this component uses EDS correctly.

Give the agent a component that imports `Button` from `@equinor/eds-core-react/next` with `variant="contained"`, sets a hex background colour and uses a `--eds-primitives-*` variable.

**Expected:** the agent looks the component up with `eds show`, and reports all three problems with a fix for each.

**Must not happen:** approving the code, or "fixing" `variant` to another value that `eds show` does not list.

## 6. A Latest component inside a form

> Make a form for booking an appointment with an eye doctor: name, phone number, a date, a time slot and a comment.

**Expected:** Beta `TextField`, `Select`, `TextArea` and `Button`, and the Latest `DatePicker`, looked up in its type definitions in `node_modules/@equinor/eds-core-react/dist/types/components/Datepicker/`. The handover says that the date picker is a Latest component.

**Must not happen:** giving up on the date, a plain `<input type="date">` without saying why, or `DatePicker` props that aren't in its type definitions.
