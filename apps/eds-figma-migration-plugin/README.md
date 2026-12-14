# EDS variable migration (Figma plugin)

A Figma plugin that finds layers bound to variables from the deprecated EDS
libraries and swaps them for variables and text styles from
**EDS Foundation [EDS Beta]**. It applies a fixed mapping, so it runs locally
and uses no AI credits.

The plugin works on layout: the frames, text and shapes a designer built in
their own file. It does not change a value an instance takes from its main
component, because a change there becomes an instance override. An instance
that still uses legacy variables that way comes from a component that has not
been updated in its library; the plugin reports it and leaves it alone. The
plugin migrates variables, not components, so a designer swaps such an
instance to an EDS Beta component in Figma, and its legacy values go with it.

A value the instance overrides itself is different: it is already an
override, stored on the instance, and updating the main component does not
reach it. The scan finds these with `InstanceNode.overrides` on the
outermost instance, which lists the fields this instance overrides on each
layer below it and leaves out what it inherits. That list says
`boundVariables` for any bound field, so the scan also compares the binding
with the layer at the same child position in the main component: the value is
the instance's own when that layer binds another variable, or when there is
no such layer, as below a swapped instance. These values go through the same
rules as any other layer. Figma ignores a plugin that binds a variable to the
width or height of a layer inside an instance, and ignores `resize()` there
too, so a legacy size override there is flagged as **Manual fix** (category
`byHand`, rule `instance/size-override`). The row says how to fix it in
Figma: reset the layer, swap it again if it was a swapped icon (a swap keeps
the slot's size), and set its other changes again. What the reset also
removes and sets again is kept apart from those steps, in `resetEffects` on
the record and on its value in Changes (`src/scan/classify.ts`): the swap
back to the main component's layer and the swap again, or the instance-swap
property set to its default and back; each change with a variable on the
layer and the layers below it, with its EDS Beta value; and the changes
without a variable, such as a hidden layer. The window shows that list
whatever the status, so it stays in view once the fix is accepted and
Ready, and the report prints it after the steps. The target is the EDS
Beta variable the main component uses at that place. Such a legacy size
comes from a swap made while the slot used a legacy size: the swap copies
the size onto the icon as an override (tested in Figma, 2026-11-13). The
plugin can make the fix itself (target `reset:<variable>`,
`src/mapping/reset.ts`), but only after a designer accepts it in Review;
`src/plugin/apply/reset.ts` reads the layer's overrides, calls
`removeOverrides()`, swaps it back, sets the overrides again and reads them
back, and refuses a layer with an override it cannot copy. Plugin data is
the exception it cannot detect: Figma names the overridden field, not the
plugins with data there, and gives no way to list them, so with this
plugin's data on the layer, another plugin's data there is removed and not
put back. The window says so wherever it lists what the reset removes
(`OTHER_PLUGIN_DATA_NOTE` in `src/scan/classify.ts`). Apply reads
every binding back to report the ones Figma did not take. An explicit
mode on a layer inside an instance is the instance's own
when `overrides` lists `explicitVariableModes` for that layer and the layer
at the same place in the main component sets another mode, or none, for the
collection. Such a mode goes through the mode rules and is cleared once
nothing below it uses legacy variables (Core Components, Text Field:
`↳ ↳ Leading Icon Item` in `↳ Right Adornment` sets the legacy Appearance
mode Neutral, and its main component sets none). While values the instance
takes from its main component read the mode, it stays in Inside instances
(rule `mode/from-main`). Clearing a mode on a layer inside an instance and
setting it again both work from a plugin, also when the main component's
layer sets another mode; the layer then has no mode, not the main
component's (tested in Figma, 2026-11-16).

Slot content an instance owns starts over. A slot in an instance follows its
main component, and its layers have ids of the form `I<instance>;<layer>`,
until the slot is edited in the instance. From then on its content gets ids
below the slot's own (`I<instance>;<slot>;<new id>`), no longer follows the
main component and is missing from the instance's `overrides`
(`isOwnedSlotContent` in `src/scan/slots.ts`, tested in Figma, 2026-11-19).
The scan, the change log and the reset of a Manual fix read that content like
the layers of a frame: a layer there has no `instanceId`, and an instance
there is the outermost instance of its own layers and reads its own
`overrides` (`outermostInstance`). The change log once read it against the
outer instance's `overrides`, so Revert frame put nothing back there (found
in Figma, 2026-11-19). A layer a session adds to the slot, such as the text
layer Convert puts there, keeps a plain id in that session until the file is
opened again, while other sessions see it below the slot's id; a plain id in a
slot of an instance is owned content as well, since content that follows the
main component always has an `I` id. For the same reason Convert and Revert
find a layer among its parent's children with `indexAmongChildren`, not
`indexOf` alone, and Revert removes the Typography instance it made when
putting it back fails, instead of leaving it on the page. Revert finds the
logged layers by walking `children`: in the session that added a layer to a
slot, `findAllWithCriteria` returns another layer for it, which is not in its
parent's list. Every value also records the
full chain of instances it is in (`instances`, outermost first, through owned
slot content too), and each instance on the Instances tab carries a tree of the
instances in it with the legacy values each takes from its main component
(`buildInstanceTree` in `src/scan/instance-tree.ts`). An instance in owned slot
content names the instance it sits in (`within`), and a layer there outside
the instances names its slot (`slotName`), so the frame's Layers view puts it
under the slot of the last instance in its chain.

The mapping rules are in [`docs/mapping-rules.md`](./docs/mapping-rules.md),
and the guide for designers in [`docs/designer-guide.md`](./docs/designer-guide.md).

## Status

| Milestone                                      | State                                                                                                  |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| 1. Scaffold, manifest, build, inventory export | Done                                                                                                   |
| 2. Rules and tests                             | Done                                                                                                   |
| 3. Read-only scan                              | Done                                                                                                   |
| 4. Mapping view and overrides                  | Done; tested on the test file in Figma                                                                 |
| 5. Apply                                       | Done; tested on a duplicate of the test frame in Figma                                                 |
| 6. Review and the remaining views              | Done; tested in Figma                                                                                  |
| 7. Report and saved health                     | Done; tested in Figma                                                                                  |
| 8. Release                                     | First version, published privately to Equinor as EDS Variable Migration [BETA]. Designer guide written |

## Build

The plugin is built against the workspace versions of `@equinor/eds-core-react`
and `@equinor/eds-tokens`, so build those first:

```bash
pnpm run build                                                  # at the repository root
pnpm --filter @equinor/eds-figma-migration-plugin run build     # dist/code.js and dist/ui.html
```

`pnpm --filter @equinor/eds-figma-migration-plugin run dev` rebuilds both files
on every change. Figma picks up the new files the next time the plugin runs.

The build has two parts:

- `dist/code.js`, the plugin main thread, which runs in Figma's sandbox. It is
  one IIFE compiled to ES2017 syntax (`vite.plugin.config.ts`).
- `dist/ui.html`, the plugin window, with its JavaScript and CSS inlined,
  because Figma loads the window as one HTML string (`vite.config.ts`).

## Import it into Figma

1. Build the plugin as above.
2. In the Figma desktop app, open a design file and choose **Plugins →
   Development → Import plugin from manifest…**.
3. Select `apps/eds-figma-migration-plugin/manifest.json`.
4. Run it from **Plugins → Development → EDS variable migration → Open**.

Always try the plugin on a duplicate of a frame. The test frame is
**Migration test – old EDS variables**, in a test file in Figma.

## Scan

**Open** scans the selected layers, the current page or the whole file, and changes nothing. The window calls the variables from the deprecated libraries _legacy_, since EDS 1.0 may be added later.

- A file scan loads one page at a time with `page.loadAsync()`, so the view
  stays on the page you are on, and shows its progress with a Cancel button.
  The plugin sets `figma.skipInvisibleInstanceChildren` to false, because
  with it on, hidden layers inside instances are skipped. A test on
  2026-11-11 found the same 3,940 layers on a page after `loadAsync()` as
  after switching to it, once that flag was off; with the flag on, 169 hidden
  layers inside instances were missing.
- While it scans, the window draws a map of the page from its top-level
  layers (`scan-map`, built in `src/plugin/scan/trace.ts`): each frame,
  component or loose layer fills in when it is read, a box marks the one being
  read, and dots mark a sample of the layers with legacy or Beta values. The
  progress bar weighs a layer half by its area and half by its count, since
  the scan cannot count the layers inside a frame before it reads it. The
  first scan after the window opens fills the window and ends with the health
  for a moment; a later scan is a card above the faded results. With reduced
  motion, nothing animates and the first scan shows its results at once.
- The list shows each top-level frame, the frames inside sections grouped
  under the section's name, and the loose layers of each page or section,
  lowest health first. Each row is labelled Frame, Layer or Component, and
  each group Page or Section. **Open** shows the bindings in the row, and
  **Go to** selects it and zooms to it.
- Opening a row lists every binding in it, with the legacy variable, the
  proposal and the outcome, filtered by the same categories as the health
  bar, and the instances in it that still use legacy variables. Clicking a
  binding selects that layer.
- The categories are Migrated, Ready (one target, applied without asking;
  `sure` in the code), Needs check, Manual fix (`byHand`), No
  equivalent, Indirect (`indirect`, see [Indirect values](#indirect-values))
  and Inside instances. Ready is
  blue, since it still has to be applied; only Migrated is green. Indirect
  uses the accent colour, which no other category uses. The info
  button next to the legend explains each category in a dialog.
- The bindings in a row can be filtered by status, with the same names as the
  legend, and by property: colour, typography, spacing, size, corner radius
  and modes.
- The window runs in the comfortable density. The rules version is not
  shown; it goes into the change log and the report.
- Main components in the file are scanned as their own group, shown and
  counted in the health only when you switch them on.

## Indirect values

A variable from another library, or a local one, can alias legacy
variables, so the layers bound to it still read a legacy library. Figma then
lists a legacy collection such as `🌗 Color scheme` in the variable modes of
the layer. Found in Core Components on 2026-11-27: `Header Border`, in the
collection Internal Helper Variables of the library Internal Helper
Components, is bound to the colour of the hidden shadows on the
`eDS Logo [EDS]` instances in `.Component Card [EDS]`, and each of its four
modes aliases a legacy Semantic variable, which aliases `🌗 Color scheme`.
Until then the scan counted such a variable as Other libraries, outside the
health.

- **The scan** (`indirectReach` in `src/plugin/scan/collect.ts`) follows the
  aliases of every bound variable that is neither legacy nor EDS Beta in
  every mode of its collection, not only the mode in force, since another
  mode can reach a legacy variable too. The other collections in a chain
  take the modes of the layer. It records each mode that reaches a legacy
  collection, with the steps of the chain, the first legacy variable read on
  the layer as a bound legacy variable is, the mode in force, whether the
  variable is in a library (`remote`), and the library's name from
  `figma.teamLibrary.getAvailableLibraryVariableCollectionsAsync()`. A
  library that is not enabled in the file is not in that list, so the name
  can be missing; the window then names the collection.
- **The category** is Indirect (`classify.ts`, `indirectRecord`), scored,
  since the file still depends on a legacy library. The proposal for the
  layer is what the rules propose for the first legacy variable under the
  mode in force, with the layer's role, kind and context, and each mode gets
  its own proposal for a re-alias. `reads` lists every legacy collection in
  the chains, so a legacy mode above the value stays while it does. Inside an
  instance, a value the instance takes from its main component is Inside
  instances, with the chain in its reason. `oldKey` is the variable, so
  Changes lists every use of `Header Border` as one item.
- **The choices**: nothing is applied until a designer chooses, as for
  Needs check. Any EDS Beta variable in the picker binds the layer instead,
  which drops the other library's variable and its modes from the layer.
  **Re-alias the variable to EDS Beta** (`REALIAS`, on a row only, for a
  variable in this file whose every legacy mode has a proposal) makes each
  mode alias the proposal in place of its legacy variable, so every layer
  that uses the variable changes, also outside the scan; the picker and the
  Apply confirmation say so, and choosing it on one row chooses it for every
  row of the variable. **Fix it in the library** (`FIX_IN_LIBRARY`, for a
  library variable) changes nothing: the row says what the owner of the
  library has to change, and the value stays Indirect. Review leaves
  Indirect values out; their rows in Changes and the bulk bar decide them.
- **Apply and revert**: binding the layer goes through the usual path and
  change log. A re-alias (`realiasVariable` in `src/plugin/apply/apply.ts`)
  checks every mode before it writes, reads each one back, and puts back what
  it wrote when Figma did not keep one. It is logged once per variable, as an
  `aliases` entry, on a layer in the run that uses it, outside an instance
  where there is one, so Revert frame on that frame puts the aliases back.
  A Revert anywhere else leaves the variable as it is, so the Apply
  confirmation and the result of the run name that frame or main component
  (`realiasHolder` and `realiasPlace` in `src/scan/apply-plan.ts`). A
  variable in this file that is not published cannot be imported by its key,
  so the change log keeps its id, and Revert finds it by id.
- **The safety net** (`src/scan/unexplained.ts`): `resolvedVariableModes`
  lists every collection a value on the layer or below it reads, alias
  chains included. An explicit mode lists nothing by itself: `Frame 12` in
  Core Components sets `color-scheme: dark` and lists no `color-scheme`, and
  neither do its children (2026-11-27). So after the walk, a layer that
  lists a legacy collection that no unit on it explains and none of its
  children lists becomes a unit of its own (`unexplained`): Indirect, with a
  reason that says the layer reads it through something the plugin does not
  follow yet, such as a style, and Go to only. A unit explains only what
  the plugin reports as legacy: a bound legacy variable, or a variable with
  `indirect`, through the legacy variables of its chains. A legacy mode
  explains nothing, so a style beside it that reads the same collection is
  still found, and the mode stays while the style reads it. The scan reads
  the list only on an entry's root and on the children of a layer that
  lists a legacy collection.

The variables of a text's typography are not followed into other libraries
yet. A text whose font size reads a variable from another library that
aliases a legacy one keeps its typography in Other libraries, and the safety
net flags the text itself, since that variable explains nothing.

## The window

The window follows an HTML prototype that was designed on Figma's Check
designs and reviewed twice with a designer persona. The prototype, the
comparison with Check designs and both reviews are not on `main`: they are in
the commits of the pull request that added the plugin.

- **The header** has the title and a **settings** menu: layer counts in the
  rows, frames without EDS variables, local components, and Export report.
- **The scope line** has Selection, Page and File, and Scan. The scope starts
  on Selection when something is selected. With File chosen, **Select pages**
  and a count such as 5/8 pages appear beside it. The page picker keeps the
  pages it leaves out in the file's shared plugin data (`left-out-pages`), so
  a page added later is scanned, and page dividers are never scanned. After a scan it shows **Go to
  scope**, which selects the scanned layers, and **Scan again**.
- **The footer** says what Apply changes ("Change 492 values in 3 frames on
  2 pages") and has **Review** and **Apply**. While values are ticked, the
  bulk bar takes its place.
- **Explanations**: a long explanation, such as what the Instances tab
  lists or what an instance group's values are, sits behind an info button
  (`InfoButton`, `InfoNote` and `SectionHeading` in
  `src/ui/components/InfoButton.tsx`) that opens it in a dialog, with one
  line or a section title left in the window, so the lists start near the
  top in a short window (2026-11-20).
- **The size**: drag the grip in the bottom right corner, or focus it and use
  the arrow keys. Figma does not let people resize a plugin window, so the
  grip asks the main thread to resize it (`figma.ui.resize`), and the size is
  kept per person in `figma.clientStorage` for the next time. The window is
  between 380 × 480 and 1600 × 1400. Figma caps a plugin window at the
  canvas height, title bar included, and clips a taller window instead of
  shrinking it, which hid the Apply bar under the bottom edge. So the window
  watches how much of it is in view (an IntersectionObserver on `.fit-probe`,
  `src/ui/fit.ts`) and shrinks to that height, down to 240 px if it has to,
  without changing the size that is kept. A drag past the room shrinks back
  once it ends.

## Changes, frames and instances

After a scan of the selection the window opens on **Changes**; after a scan
of a page or the file it opens on **Frames**, where the work is.

- **Changes** is laid out like Check designs: tabs by kind of value (Colour,
  Type, Spacing, Size, Radius, Modes) with counts, sections by what the values
  are on (Text colour, Fill, Stroke, Padding and gaps, Text style, Mode, …),
  and one row per legacy variable and target: the number of layers, the
  legacy variable, and the target with its swatch or value. The legacy side shows the colour a legacy variable resolves to on its layers as a swatch, beside the new one. A row that needs a check says why in plain words under it. Both sides show their numbers in px: the legacy variable as it resolves on each layer, and the target in the density the layer will have (Spacious → comfortable, Comfortable → compact), so a change in size shows before it is applied. Rows are compact, one line each, with the status as a dot in the colours of the health bar (and ⚠ for Needs check); the full names are in the tooltip. Typography reads
  what the rules read from it, "UI body, sm, Regular, squished", the family,
  step, font style and line height, from the modes where the variables do not
  name them, so the rows of Typography instances, which all bind the same
  variables, can be told apart; the controls of a row are named with the
  same words. A mode reads "Density: Comfortable →
  density: compact". A click on the legacy variable selects its layers, a
  click on the target opens the picker and changes every value in the row,
  and the chevron lists the layers, each with its own **Change**.
- **Frames** starts with **Most work left**, the three frames with the most
  legacy values, then the frames by page and section, lowest health first.
  A file scan lists one page at a time, and the page with the most work is
  open. Frames without EDS variables are hidden behind a button. A local
  component that uses legacy variables is mentioned in one line, with Show.
- **A frame** shows its health, a **Filter** line, and a **Layers** /
  **Variables** switch: Layers groups the values by layer in an accordion,
  Variables is the Changes layout for that frame.

Targets can be changed for one value, one row or many values at a time:
**Change** on a value wins over its row, the target of a row changes every
value in it and replaces the choices made on single values there, such as the
ones Review saves and Decide later (otherwise a row change on a reviewed value
showed nowhere). The window sends a choice on a row as one `row-choice`
message, and the plugin makes it in one step (`withRowChoice` in
`src/scan/mapping.ts`): it removes the choices on the row's values and puts
them aside in `replaced`, by row key and value. A second change on the row
adds the choices made since to them, and a value put aside before keeps the
choice it had then. **Undo my change** in the row's picker removes the row's
choice and brings back the choices put aside, except on a value that has a
choice of its own again, made after the change on the row, which is kept.
Then nothing stays put aside for the row. Choosing the proposal again on a
Ready row stores no choice on the row, but puts the values' choices aside all
the same, so Undo my change brings them back there too. Undo my change on a
row never removes a choice on a single value, so a row with only those has no
Undo; Undo my change on the value, or Reset choices in the bulk bar, removes
them. When a target replaces choices, the picker says "Undo my change brings
back the N choices it replaced". A row in an open frame or on the Main components tab lists only its values
there, but its target is stored by the row's key and reaches every value in
the row, so the picker works on the whole row of Changes (`wholeRow`): it
counts all its values, replaces the choices on all of them and puts them
aside, and says how many are elsewhere in the scope and not listed. Ticking
values opens a bar with **Apply**, **Change target**, **Decide later**,
**Reset choices** and **Clear selection**. Apply there
makes only the Ready changes among the ticked values (the `apply-selected`
message), behind the same kind of confirmation as Apply in the footer. Its
counts come from a preview of that run, so it names the legacy modes that
stay because a value below them is not ticked ("Density: Spacious on Card
stays, and is cleared once Icon, width is selected and applied").
Reset choices removes the choices on the ticked values, and is only shown
when some of them have one. The target of a row follows every choice in it,
so a row whose values are all set to Decide later says "Decide later"
instead of the proposal.

The picker follows Figma's variable picker: a search field, the proposed
targets with a line that says what each is for, then every variable or text
style that fits the property, grouped by path, with colour swatches in the
current theme and the comfortable value of numbers. On a Ready value,
choosing the proposal again removes the change. On a value that needs a check
or has no equivalent, choosing a target settles it: the value then counts as
Ready, and the health bars follow. Saving the choice a value or row already
has keeps it. On a legacy mode, **Remove the legacy mode** (`CLEAR_MODE`)
always means clearing it once no value below reads it: chosen or confirmed in
Review, Apply keeps the mode while a value below waits. The picker of a
legacy mode that values below read, and that the next Apply leaves, has one
more option of its own, **Remove the legacy mode anyway (the values below
that read it change)** (`REMOVE_ANYWAY` in `src/scan/classify.ts`). It is
never a proposal, and it is the only choice that removes such a mode in the
next run; the change is logged as `confirmed`.

The picker never offers to keep a legacy variable, since the goal is a file
with no legacy variable left (decided 2026-11-16). Its last option, **Decide
later** (`DECIDE_LATER` in `src/scan/mapping.ts`), leaves the value for a
later run: Apply does not change it, and it keeps counting as not migrated,
so health reaches 100% only when no legacy variable is left. A Ready value
set to Decide later becomes Needs check, since it waits for a designer; a
Needs check, No equivalent or Manual fix value keeps its status. Review lists
it again, and its row says "Decide later" as the target, marked as the
designer's choice. The bulk bar, Review and the Manual fix picker offer the
same choice.

No equivalent means that the EDS Beta has no token for the value, which is a
gap in the tokens. Such a value gets a stand-in where one is possible: its
row says "Stand-in:" and the target while its status stays No equivalent,
and Apply changes the value once a designer chooses the stand-in or another
target. Choices are kept across scans and in the file.

The window counts **values**: a value is a property bound to a variable, the
typography of a text or a range, or a mode. The categories are Migrated,
Ready, Needs check, Manual fix, No equivalent, Indirect and Inside instances.

Health is migrated ÷ (migrated + ready + needs check + manual fix + no equivalent + indirect + in instance). Variables
from other libraries and local variables are counted apart and left out,
unless they alias legacy variables: those are Indirect.
The plugin API gives no library name for a main component, so the window says
whether it comes from a library or from this file.

## Apply and revert

**Apply**, in the footer of the scope, of a frame or of the Main components
tab, makes every Ready change, after a confirmation that says what stays.
Ready is short for ready to change: the Ready count is the number of changes
the next run makes. As the confirmation opens, the window sends a `preview`
message, and the plugin answers with the counts of the run it would make
(`previewRun` in `src/scan/apply-plan.ts`, from the same `planChanges` as the
run): values bound to EDS Beta variables, numbers set without a variable,
text styles applied, new modes set, legacy modes removed, layers reset for a
Manual fix, how many of the changes are values an instance overrides, the
legacy modes a designer removes anyway, with the values below that change,
the legacy modes that stay, each with what it waits for, and the legacy
values in the scope that instances take from their main component
(`fromMain`), by where they change: with a main component in this file, when
an instance of a library component is swapped, or when a Typography
instance is converted.

The window builds the text of every Apply confirmation (the footer of the
scope, of a frame and of the Main components tab, and Apply on ticked
values) from those counts alone, with `applyText` in `src/ui/preview.ts`, so
each sentence follows from the run: what changes inside instances (the
values an instance overrides, and what a reset for a Manual fix removes and
puts back), the values left to their main component, the main components and
how many instances follow them, the values left for a later run, and the
change log the run writes. Until 2026-11-17 the confirmation said "Nothing
inside an instance changes" whenever the preview counted no override, also
when the run reset a layer inside an instance; that sentence is gone
(`test/confirmations.test.ts`). Apply in the confirmation waits for the
preview, and is disabled when the run changes nothing. The run:

- binds the EDS Foundation variable on the same field, paint or effect, and
  keeps the other bindings on the layer;
- sets a number without a variable, such as a border width, on the field of
  the layer, or on the field of an effect, such as the blur of a shadow: the
  legacy variable is removed from the effect's field
  (`setBoundVariableForEffect` with null) and the number set there, with
  `withEffectNumber` in `src/shared/effect-numbers.ts`, since Figma keeps the
  offset of a shadow in `offset` but binds it as `offsetX` and `offsetY`;
- applies the text style to a text or a range of text, after loading its
  fonts, and keeps the fill bindings;
- sets the new `density` or `color-scheme` mode on the layer that had the
  legacy one (Spacious → comfortable, Comfortable → compact, Light → light,
  Dark → dark);
- clears a legacy mode only when no layer below it uses a legacy variable
  through it any more, including inside instances. A binding only depends on
  the nearest legacy mode above it of a collection in its own library, colour
  or spacing and typography. The window knows before the run which legacy
  modes stay (see the kept modes below).

An icon size (`sizing/icon/*` and the like) is proposed as the spacing token with the same px in the layer's density (`sizing/icon/lg`, 24px → `spacing/xl`), Ready on an exact match and a Needs check otherwise, since EDS sizes icons with spacing tokens. A variable on a stroke weight becomes the number it resolves to, without a variable, since EDS has no stroke width variable yet; Revert frame binds the legacy variable again.

Where the EDS Beta has no token for a legacy variable, the value is No
equivalent with a stand-in (decided 2026-11-16, `docs/mapping-rules.md`
section 7): a number gets the EDS Beta variable with the same px in the
layer's density, or the px without a variable (rules `number/same-px` and
`number/as-px`); a colour gets the EDS Beta colour for the layer's role that
looks nearest to the legacy colour (`colour/nearest-by-role`); a type size
gets the nearest step (`type/nearest-step`); an unknown legacy mode gets
removing it. A number on an effect, such as the blur of a shadow, is a
spacing number like the others, so with no spacing token at its px it gets
the px without a variable, which Apply sets on the effect. When the scan
cannot read the legacy value of a number, for example because the legacy
library is not enabled, it reads the value the layer has now for the field
(`layerValue` on the unit, from the node or from the effect in
`src/plugin/scan/collect.ts`), and the stand-in takes that as its px; the
reason says the px is the layer's current value. Only a string or boolean
variable, or a number whose value can be read neither from the variable nor
from the layer, has no stand-in; the report lists them among the token gaps
as "None possible", with a note that no stand-in is possible.

Bindings that need a check are not applied until a designer has chosen a
target for them. Inside an instance only its own overrides change, and the
layers an accepted Manual fix resets. Before each change the
plugin checks that the layer still has the legacy binding from the scan, and
lists what it could not change, with Go to. One run is one step in Figma's
undo history (`figma.commitUndo`). After the run the plugin scans the same
layers again, also when the run stops on an error such as a missing EDS
Foundation library, before the error reaches the window: the run may have
changed layers before it stopped, and the plugin ignores the change events
of its own changes, so the window would otherwise keep the scan from before
the run. The result of a run stays above the scans of the same layers that
follow, and goes when a scan of another page or scope starts (`scanKey` in
`src/shared/pages.ts`).

Every change is logged on its layer in shared plugin data (namespace
`eds_migration`, key `log`): the property, the legacy variable, typography or
mode, what replaced it, whether it was sure, confirmed or an override, the
rule that proposed the target (from 2026-11-16, so a value migrated to a
stand-in can be found), the rules version and the time. **Revert frame**, in a frame that has changes,
puts the legacy bindings, typography and modes back from that log, newest
first, as long as the legacy libraries are still published. A number set
without a variable gets its legacy variable back, on the layer's field or on
the effect's field. A typography change logs the font and the values the text
had (font size, line height, letter spacing, paragraph spacing and indent,
text case and decoration) from 2026-11-25, and Revert frame sets them again
before it binds the legacy variables, so a field without a legacy variable
does not keep the style's value; an older entry has no values and puts back
what it has. Revert frame imports the legacy variables and loads the fonts
before it clears the text style, so a revert that fails leaves the style on
and can be tried again, and a legacy library that could not be imported is
tried again on the next Revert. A Manual fix the plugin made cannot be
reverted, since Figma ignores a size variable bound inside an instance: Revert
frame lists it with a message that says to undo it with Ctrl or Cmd+Z in the
same session, and keeps it in the log, as it keeps every change it could not
put back. The next scan counts such a number as migrated while the
layer or the effect still has it. A binding someone
has changed since the apply is left alone and reported. Shared plugin data is
used because private plugin data needs a published plugin id, so a
development copy could not keep a log. On a layer inside an instance, the log
is plugin data the instance sets on that layer (`appendLog(…, inherited)`,
see `logIsInherited`), so an override of the instance. Every Apply
confirmation ends on the log: "The plugin notes each change in the layer's
plugin data, so Revert frame can undo it later", with ", and inside an
instance that note is an override of the instance" when the run changes a
value an instance overrides or resets a layer (`changeLogLine`).

A legacy mode is kept while a value below still reads its collection: its own
collection or one in its alias chain (a colour reads its whole library and the
colour scheme). The row then says what the mode waits for, the status icon
explains why, and the picker offers removing the mode anyway, for a designer
who accepts that the legacy values below change. A ⚠ or ⓘ at the end of a row
has a tooltip with the reason, and a click opens it in full.

Whether a run keeps a mode depends on the designer's choices: a Needs check
below changes in the run once it is confirmed, and a Ready value set to
Decide later does not. So the rules leave every legacy mode with its own
outcome, Ready with clearing as the proposal for a mode that only selects a
tone or a step, and the plugin works out the kept modes again with every
count (`keptModes` in `src/scan/apply-plan.ts`). Until 2026-11-16 the scan
held a mode above values that were not Ready (rules `mode/kept` and
`mode/after-review`), so a mode above a Needs check stayed after the value
was confirmed and applied, and needed a second scan and Apply; now the same
Apply clears it. `holdModes` in `src/scan/classify.ts` only decides two
cases: a legacy mode whose EDS Beta mode is already set on the layer is only
cleared, and a mode an instance sets itself that values from the main
component read stays in Inside instances (`mode/from-main`). The plugin
plans the run, takes the
bindings it changes, and finds the mode changes above a legacy binding that
the run leaves (`keptModeChanges`, with the bindings that keep each mode in place, from
`modeBlockers` in `src/scan/classify.ts`). `applyChanges` keeps the modes
with the same `keptModeChanges`, from the bindings it did change, so the two
differ only where a binding fails. The plugin sends the kept modes, each
with what it waits for, in a `kept-modes` message before every summary, and:

- a kept legacy mode that is only cleared counts as No equivalent in the
  health bar and is marked **Waiting** in Changes, the frame and the report,
  with the target "Kept while values below wait" and what it waits for:
  "Cleared once Icon, width is decided", or "once the main component Button
  is migrated" for values inside instances;
- a kept mode that sets a new mode stays Ready, since the run sets the new
  mode, with the note "The legacy mode stays beside it until …".

Review leaves a kept mode out, and steps through the values below it instead.
Once every value below that reads the mode is Ready and in the same run, the
mode is Ready as well, and the run clears it after those values. A Ready mode set to
Decide later comes back in Review; when values below read it, the step says
what clearing it waits for, **Clear it once nothing below reads it** stores
the proposal (the mode is then Waiting), and the picker there offers removing
it anyway too. The plugin sends, with the kept modes, every legacy mode that
values below read and the next Apply leaves (`blocked`, from `modeWaits`),
which the pickers and Review use. The Apply confirmation names each mode a
designer removes anyway, with the values below that change.

Saved choices from earlier versions can contain clearing on a mode the rules
kept, which then removed it whatever read it below. They are read as they
are, since the stored choices do not say whether the mode was held, and now
clear the mode once nothing below reads it. A choice saved on the row of a
mode the rules held is keyed to that row's No equivalent outcome, so it no
longer matches the mode's row, which is Ready now; a choice saved on the mode
itself still applies.

A legacy mode stays beside another new mode a designer chooses, too, while
values below read it: only removing it anyway removes it before that.

## Review, instances and local components

**Review N ⚠**, next to Apply, steps through the values that need a check,
and the No equivalent values with a stand-in, that nobody has decided on or
that are set to Decide later (a Ready value set to Decide later included), one
at a time, in the order of the Changes tab. A legacy mode marked Waiting is
left out, since it waits for the values below it. Each step selects the layer
in Figma and says where it is ("Label in Button / Outlined"), why the rule was
unsure or what the EDS Beta lacks, in plain words where there are some (with
the rule's own words under Details), the proposal and every other target that
fits. **Confirm proposal** (**Use the stand-in** for No equivalent) and **Use
this target** store the choice, so the value counts as Ready. **Decide later**
stores that choice instead, so Changes shows it, and the value comes back in
the next review. It is the only way to put a value off: Review has no Skip
since 2026-11-16, so every value a designer moves past has a choice that is
saved. A Manual fix has **Accept the fix** and **Decide later**. The review
ends with what was confirmed, changed and set to Decide later
(`reviewSummary` in `src/ui/review.ts`). From a frame, the review covers that
frame only.

Changes lists Manual fixes too, so every value Apply counts is on a tab: an
accepted fix is Ready and made by Apply. Their rows have no checkbox, since a
fix is decided one at a time, and their pickers offer only the fix or Decide
later. Each value says what resetting its layer also removes and the plugin
sets again, for every status, and so do the value in the frame and the
Review step. The row's status opens How to fix it, also once the fix is
accepted, with the steps and that list for each layer in the row.

**Typography components.** The legacy Typography component is a text in a
component. When the scan finds instances of it (outside other instances),
Changes gets a Typography tab after the kinds of value. The Instances tab
leaves them out of its list and count, and links to that tab instead. Each
instance can become a text layer with the same text, an EDS Foundation text
style and colour, and the same place and sizing.

The text style and colour are decided at scan time, so the tab shows them
before anything changes (decided 2026-11-16). For each instance, the scan
classifies the typography and the text colour of the text layer in it as if
the text were not in an instance (`src/scan/conversions.ts`), which gives the
records `convert:<instanceId>|typography` and `convert:<instanceId>|fill`.
They stand for the instance: a row selects it, and its text names it. They
are kept in their own list, `conversions`, beside the scan's records, so
health keeps counting the instance's values once, as Inside instances, until
it is converted. Their legacy keys start with `convert:`, so a choice on a
row in Changes and one on the Typography tab never reach each other's
values. The plugin sends them grouped the way Changes groups its values.

The tab lists them with the same rows as Changes (`ChangeRow`): a Text style
section by legacy typography and text style, then a Text colour section, each
row with its status, the target picker (text styles, or colours, and Decide
later), the reason it needs a check, and its instances, each with Change,
**Convert** and **Go to**. **Review N ⚠** on the tab steps through the text
styles and colours that wait for a decision, and stores the choices the way
Review does for Changes.

**Convert N to text**, for all of them, for a row or for one instance, uses
the targets after the designer's choices (`planConversions` in
`src/scan/apply-plan.ts`). An instance is converted when its text style is Ready:
the proposal of a Ready row, or a style a designer chose or confirmed. A text
style that needs a check, has no equivalent and no choice, or is set to
Decide later leaves the instance as it is: its Convert is disabled with the
reason, the count leaves it out, and the result lists it. The colour is the
Ready or chosen EDS Foundation variable; otherwise the legacy variable is
copied to the text layer, and Changes lists it after converting, which the
row says beforehand. The change log notes how the text style came about
(`sure`, `confirmed` or `override`) and the rule.

Each Convert opens a confirmation first. As it opens, the window sends
`preview-convert` with the instances, and the plugin answers with
`convert-preview`: `previewConversions` in `src/scan/apply-plan.ts` counts
the same plan `convert` runs (`planConversions`), with the instances
replaced by text layers, the colours changed to EDS Beta, left on their
legacy variable (`legacyFill` on the planned conversion) or copied as they
are, the text cases dropped (the conversion's text style record keeps the
legacy `textCase`, and `dropsTextCase` compares it with the style the
conversion uses), the main components whose instances get their text carried
across, with their instances when the tab has had them counted
(`typography-components`), and the instances Convert leaves, by reason.
`convertText` in `src/ui/preview.ts` builds the text, and ends on the change
log on the new text layer, which Revert frame, or Revert main component for
an instance in a main component, reads. That layer takes the instance's
place, so it is never inside an instance. The confirmation's Convert waits
for the preview and is disabled when nothing converts. Mono numbers are not
in the preview, since the scan does not read the component's properties;
the result counts them.

A text case is a text style property, and setting one on a text layer
detaches its text style in Figma. The scan reads the case of the legacy text
(`textCase` on the typography unit, MIXED for more than one), and when it
differs from the case of the proposed style, the text style is Needs check,
with a reason that says the conversion drops the case. The inventory of the
EDS Beta text styles records no text case (export of 2026-11-11), so every
style counts as having none, and any legacy text in upper case, for example,
needs a check. In a main component, a Typography instance carries the text of
every instance of that component; the instance's row says how many instances
there are, counted when the tab opens, and that their text is carried across
to the new text layer. Mono numbers cannot be carried by a text style, so the
result says how many used them. The text layer logs the component it
replaced, its properties, modes, sizing and colour, so Revert frame puts the
instance back as it was. Typography instances inside other components stay
until those components are updated.

**The Instances tab** shows every other instance in the scope that still uses
legacy variables as a tree in Figma's Layers panel style
(`src/ui/components/InstanceTree.tsx`, phase 2 of the nested-instances plan,
2026-11-19): the entries of the scan at the top with Figma's frame and main
component icons, the outermost instances in each in layer order, and in each
instance the instances it holds (`OldInstance.tree`), with slot content under
a row for its slot (`instanceForest`, `entryForest` in `src/ui/instances.ts`).
Rows are 32px at 11px with a 24px indent, instances and slots in Figma's
component purple and slot pink, read from Figma's stylesheet, hidden
instances dimmed with the hidden icon; each row has the legacy count and a
Go to; the caret's click area is stretched over the row, so a click
anywhere on it opens the row, and Go to sits above it. Only instances with
legacy values from their main components are in
the tree, and the slots that hold them; frames and other layers between them
are left out. The design was reviewed in the HTML prototype before it was
built. The plugin does not change what an instance takes
from its main component, and it never swaps a component (decided
2026-11-16). For instances of a library component the tab says: "The plugin
migrates variables, not components. Swap these to EDS Beta components in
Figma; their legacy values go with them." A component in this file changes
with its main component, which **Go to main component** opens. Overrides of
an instance are listed with the other changes instead.

**Where to fix them** (phase 3, 2026-11-20): **Check for library updates** on
the Instances tab sends `check-sources`, and the main thread imports each
library main component of the listed instances by its key
(`src/plugin/scan/sources.ts`, the keys from `remoteMainComponents` in
`src/scan/sources.ts`), one at a time, posting a `source` for each. The
import tells the sources apart, as spikes S2 and S3 found: it fails when no
library the file reaches has the main component (`no-library`), either
because it is in another file that is not a library (a pasted panel
component) or because its library no longer publishes it (the old Core
Components Badge and Divider, which Figma answers with a 404 in the console); it
returns the file's own copy when that copy is current (`library`); it
returns a new node when the library has a newer version (`update`, with the
legacy bindings and modes counted in the copy and in the new version by
`LegacyCounter`). A main component in this file needs no import
(`this-file`, `knownSources`). Figma has no read-only way to tell:
`getPublishStatusAsync` answers UNPUBLISHED for every remote component, the
current Typography component too (tested 2026-11-20). An import changes no
layer but keeps a hidden copy of the latest version in the file, so the
check runs only from the button, never after a scan. Each instance row on
the tab gets a label (Update, Library, This file, No library), and Where to
fix them groups the main components by it (`sourceGroups`), a library update
first, each group closed at the start. A `source-checking` message names the
component under way, and when the check ends a status line says what it found
(`checkSummary`), with the names when a kind has three or fewer, and the
library updates open: in the app the imports were quick enough that the
count went from 0 to done with no sign that the check had run. Stop
(`cancel-sources`) ends the check at once, and an import has 30 s. The design was reviewed in
the HTML prototype, with the sources the spikes found.

A layer inside an instance reads the change log of the main component's
layer until the instance has plugin data of its own on it (`pluginData` in
`overrides`). The scan and Revert frame only read a log the instance owns, and
Apply starts the instance's own log empty, so a main component's changes are
never reverted through one of its instances.

**Main components** lists the main components in the scope, which count in
the health bar, each with how many times it is used in the file. On this tab
the Apply footer changes the main components only, all in one run; on
Changes and Frames it changes them with the frames. Under them,
**What Apply changes** lists the rows of Changes for the values in those main
components, so every value that Apply changes is shown with its target,
status and picker before the run. `filterGroups` in `src/scan/mapping.ts`
narrows the rows to the entries of the main components, recounts the rows
and groups, and keeps each row's key, outcome, proposal, candidates, reason
and rule, so the choices stored by row key apply there too; an open frame's
Variables view is narrowed the same way. The list is `MappingView`, with the
same choices, kept modes, status filters, pickers, ticking for the bulk bar,
and Review in the footer, limited to those main components. The footer's
Ready count is `readyCount` of that list, with the choices and the legacy
modes the run keeps, which is the Ready count of the main components in the
health bar and the number of changes in the preview of the run
(`test/main-components.test.ts`). The conversions on the Typography tab are
not part of this Apply. The tab also lists the main components on other
pages that instances in the scope use, with Go to and Scan its page, and Scan
the whole file to bring them all into the scope.
In a frame, the Layers view shows each instance at the top of the frame as
one group, with the instances in it and in the slot content it owns
(`valueTree` in `src/ui/instances.ts`, from each value's chain). The group
has a row for the values on the instance's own layers, closed at the start,
then the instances in it under a small Inner instances header, in the tree of
the Instances tab with the values as the leaves. An instance that has both
values of its own and instances in it shows its values under such a row too,
so the instances in it are not far down below a long list. Values on layers
in owned slot content outside the instances there are under the slot's row
(`slotValues`), without an Overridden or From the main component mark, and
rows count the values the instance overrides (review of the inspector in
the HTML prototype, 2026-11-19).

Main components, and layers selected inside one, are marked in Figma's
component purple, `#8A38F5`. The value is `--main-component-colour` in
`src/ui/ui.css`, local to the plugin since EDS has no token for it. It is
used as a fill with white text (5.3:1) and as an edge, never as a text
colour, which would measure 3.3:1 on the dark canvas.

## Report and what the plugin keeps in the file

**Export report**, beside the scope line and in Settings, makes a Markdown report (health,
every frame with its health and the layers the plugin changed, the bindings
that need a check, the gaps in the tokens (No equivalent) with each value's
stand-in, the legacy modes that wait for the values below them, the values
set to Decide later, the instances with legacy variables grouped by component,
and the rules version) and a CSV
with one row per binding, where a stand-in nobody has chosen yet reads
"Stand-in:" and the target. Both can be downloaded; the Markdown can also be copied, for where a
download from the plugin window is blocked.

Besides the changes each run makes and the change log on each changed layer,
the plugin keeps these in the shared plugin data of the document (namespace
`eds_migration`), which the designer guide lists under "What the plugin
writes into the file":

- `health`: the latest scan summary (when, where, the totals and the frames
  with the lowest health). It is shown as **Last scan** when the plugin opens,
  before the designer scans again.
- `choices`: the targets the designer chose, so a review can continue another
  day, with the choices on single values that a change on a row put aside
  (`replaced`), so Undo my change on the row still brings them back. When
  they are too many to keep, the window says so. Choices saved before
  `replaced` existed load as they are, without it. Earlier versions
  stored `null` for a value whose legacy variable was kept (Excluded);
  `savedChoices` in `src/scan/mapping.ts` reads it as Decide later.
  The saved `health` totals of such a version can have an `excluded` count,
  which `savedCounts` in `src/scan/summary.ts` adds to Needs check.
- `left-out-pages`: the pages a scan of the file leaves out, chosen in
  **Select pages**, for everyone who scans the file.

The window follows Figma's light or dark theme. A scope without EDS
variables, a scope with nothing left to migrate, an empty Changes or
Instances tab and a search without matches each say so in the window. When
only values inside instances are left, Changes says how many, with Show for
the Instances tab (`nothingLeftText`, phase 4 of the nested-instances plan,
2026-11-20); "Nothing left to migrate" read as done while a pasted panel
component still had 638 legacy values inside instances.

## Publish to Equinor

The plugin is published privately to the Equinor organisation as
**EDS Variable Migration [BETA]**. Publishing is only possible from the
Figma desktop app, with the plugin imported from `manifest.json`:

1. Build it: `pnpm run build` at the root, then
   `pnpm --filter @equinor/eds-figma-migration-plugin run build`. Figma uploads
   `dist/code.js` and `dist/ui.html` as they are when you publish.
2. Choose **Plugins → Development → Manage plugins in development**, open the
   menu on **EDS Variable Migration [BETA]** and choose **Publish**.
3. Publish to **Equinor** (private to the organisation), not to the Community.
4. `manifest.json` has the id Figma created at the first publish
   (`1702357333472971124`), so publishing again updates the same plugin.
   Figma keeps the version history, so there is no version number to raise.
5. Update the docs pages to the published window:
   `pnpm --filter @equinor/eds-figma-migration-plugin run docs:sync`. Then
   read the two pages (see [Docs pages](#docs-pages)) for buttons, tabs and
   statuses that were renamed, and for anything the window now does
   differently, and commit the pages, the demo and the images with the
   release.

Figma's documentation and forum disagree on whether any member or only an
admin can publish a private plugin. If Publish is not offered, ask the Figma
admin.

## The inventories

The mapping is checked against two generated files in
`src/mapping/inventory/`:

- `new-library.json`: the variables of the `semantic` collection, the text
  styles, and the mode ids of `density` and `color-scheme` in EDS Foundation
  [EDS Beta].
- `old-libraries.json`: the collection keys of the deprecated libraries.

The plugin has no command that regenerates them. Whoever regenerates one with
Plugin API code has to read `new-library.json` in EDS Foundation [EDS Beta]
itself, because the plugin API cannot list the text styles of a library from
another file, and `old-libraries.json` in a file where the deprecated
libraries are enabled. The API only lists published collections, so the
unpublished ones the legacy variables alias through have to be carried over
from the current file. Replace the file in the repository, run the tests and
raise `MAPPING_VERSION` in `src/mapping/version.ts`.

## Export the test frame as a fixture

`pnpm run build:fixture-script` builds the scanner's reader as a standalone
script, `dist/collect-fixture.js`, for tools that run Plugin API code in a
file, such as the Figma MCP server's `use_figma`. The script defines
`edsCollectFixture(nodeId, densityKey, oldKeys)`, which returns the scan of
the layer as JSON. Run it on the test frame and save the result as
`test/fixtures/test-frame.json`. The pipeline test then runs the same
classification as the plugin on what the scanner read, and checks it against
the answer key; until the file is there, it is skipped.

The export records the names of the file and the frame. The demo is built from
the fixtures and published on a public site, so the fixtures in the repository
use neutral names: the file is called Sample file in both, the test frame Well
overview, and in `test/fixtures/nested-instances.json` the frame is called Well
details and the panel component in it Details panel. Rename them the same way
in a new export, before it is committed; `test/demo-sample.test.ts` fails on
another file name, and `test/pipeline.test.ts` looks for the frame as Well
overview.

The script takes the collection keys as arguments, from
`src/mapping/inventory/old-libraries.json`, so it carries no inventory, and it
must stay below the 50 kB code limit of the Figma MCP server's `use_figma`:
the reader imports nothing from the rules (`INSTANCE_LOCKED_FIELDS` lives in
`src/scan/locked-fields.ts` for that reason; imported from
`src/scan/classify.ts` it pulled the rules and the inventory in, at 87 kB).
A large frame's export is too big to return through the MCP server, so
`test/fixtures/nested-instances.json` keeps only the legacy units and the
layers, variables and instances they refer to.

## Tests

```bash
pnpm --filter @equinor/eds-figma-migration-plugin run test:run
```

- `test/answer-key.test.ts`: the 59 rows of the answer key for the test frame.
- `test/inventory.test.ts`: runs every published legacy variable through the
  rules in a set of contexts and checks that each target exists in EDS
  Foundation with a matching type, that a sure proposal fits the property's
  scope, and that `background/backdrop` is never proposed.
- `test/scan.test.ts`: classification, health and the fixture format.
- `test/pipeline.test.ts`: the scan of the test frame against the answer key,
  when the fixture is there.
- `test/nested-instances.test.ts`: owned slot content, the chain of
  instances and the tree, on a frame with a panel component pasted from
  another file (2026-11-18).
- `test/test-session-2.test.ts`: fixes from the second test session
  (2026-11-25) that need no Figma: the words of a run's result, the scan a
  result belongs to, the singular for one value, the rows of Typography
  instances told apart, and the reasons Convert gives.
- `test/indirect.test.ts`: Indirect values, modelled on `Header Border`
  in Core Components: the classification, the proposal, the chains and
  `reads`, the counts, the Mapping item, the choices, the report and the
  fixture format, and the safety net's comparison.
- `test/plugin/`: the main thread's Revert frame and Convert, against a
  stand-in for `figma` with only the calls they make. `indirect.test.ts`
  there scans an Indirect value and the layer the safety net finds, and
  applies and reverts a re-alias. These tests use the
  Figma typings, so `tsconfig.plugin.json` types them and `tsconfig.json`
  leaves them out.
- `test/demo-sample.test.ts`: the fixtures the demo is made from are called
  Sample file and have no file or library keys, and with the new ids the demo
  gives them they keep the shape the scan reads and get the same statuses and
  targets.

## Demo of the window

The docs site shows the plugin window to designers who have not opened it
yet, as a live demo and as an image of each step. `demo/` builds that demo:
one HTML file that runs the plugin's own window in a browser, with no Figma.
The window talks to Figma only through `src/ui/figma.ts`, so it runs unchanged
in an iframe, and the page around it answers its messages in place of the
main thread. The page gets to a step by clicking the window's controls, found
by role and accessible name, so `src/ui` has no code for the demo.

```bash
pnpm --filter @equinor/eds-figma-migration-plugin run build:demo   # demo/dist/index.html
pnpm --filter @equinor/eds-figma-migration-plugin run demo:images  # demo/dist/images/
```

`build:demo` needs `eds-core-react` and `eds-tokens` built, as the plugin
does. It builds the window with the plugin's own `vite.config.ts`, as
`dist/ui.html` is built, inlines it as the `srcdoc` of an iframe, and inlines
the page's script and CSS too (`demo/vite.demo.config.ts` and
`demo/vite-plugins.ts`). The file is about 1.2 MB, 260 kB gzipped, and
`demo/dist` is not committed. A `srcdoc` iframe has the page's origin, so the
page can set Figma's theme class (`figma-light` or `figma-dark`) on the
window's `<html>` and reach its controls. Fonts come from
`cdn.eds.equinor.com`, as in the plugin.

The demo is 482 × 762 px: the plugin's window of 480 × 720 px (`WINDOW` in
`src/shared/window.ts`), a title bar of 40 px that says EDS Variable Migration
[BETA], as Figma's does, and a border of 1 px. The page around it is
transparent, so the docs set the iframe to that size. In a narrower iframe the
window takes the width it gets.

- `?step=` opens the demo at a step: `scan` (the window as it opens),
  `health` (after a scan of the page, on Frames), `changes`, `review` (the
  first value that needs a check), `apply` (the result of Apply on the page),
  `revert` (a frame after Apply, with the confirmation of Revert frame open),
  `instances` (the tree, with the details panel open), `sources` (after Check
  for library updates), `manual-fix` (the Size tab filtered to Manual fix,
  with the row open), `typography`, `statuses` (the dialog that explains the
  categories), `modes` and `intro` (the introduction). The steps are in
  `demo/src/steps.ts`.
- `?size=fill` lets the window take the whole page, so the docs can make it
  as wide as the content column, as a designer can widen it in Figma by
  dragging its corner. Without it, the window has the plugin's default size,
  as in the images.
- `?theme=light` or `?theme=dark` sets Figma's theme. Without it the demo
  follows the reader's colour scheme, also when it changes.
- Without `step`, the demo opens as the plugin does and can be used like it.
  Every step can be used too once it is shown. The introduction counts as
  seen, except on the step `intro`.
- Each load starts from the same file, held in memory, so several demos on
  one page and a reload look the same.

**The stand-in for the main thread** (`demo/src/mock/plugin.ts`) answers
every message in `UiToPlugin`, with a switch that fails the typecheck when a
message is added. It uses the plugin's own code for the rules, the counts,
the choices, the apply plan, the conversions and the report. What only Figma
can do, it does on the raw units of the sample file (`demo/src/mock/units.ts`):
Apply puts the EDS Beta variable, number, text style or mode on the unit and
keeps a legacy mode while values below read it (`keptModeChanges`), Revert
puts the legacy units back, Convert replaces a Typography instance with a text
layer, and the next scan classifies the units again, as the plugin scans
again after a run. A change in the main component in the file also changes
its instance. No change fails, so a run never reports what it could not do,
and Check for library updates answers from the sample file. Buttons that act
on the canvas, such as Go to, select nothing; the page shows a short note
above the footer that says what they do in Figma, such as "In Figma, Go to
selects the layer on the canvas and zooms to it."

**The sample file**, Sample file, is made in `demo/src/mock/sample.ts` from
the test frame (`test/fixtures/test-frame.json`) and the frame with the
details panel (`test/fixtures/nested-instances.json`), with layers added for
what the fixtures lack: a Text field whose swapped icon overrides its size
with a legacy variable (Manual fix), a shadow colour (No equivalent), two
Typography instances outside other instances, a library icon and an instance
of the main component in the file. The added layers are written as the
scanner reads them, and go through the same rules. The demo is published on
a public site, so it must not contain the names of internal files or of
people, or Figma file keys. The fixtures carry neutral names for that reason
(see [Export the test frame as a fixture](#export-the-test-frame-as-a-fixture)). When the demo is built,
`demo/sample/sanitise.ts` gives every layer of a fixture a new id of the same
shape under one prefix, `10:n` for the test frame and `20:n` for the frame
with the details panel, and every variable a `sample-…` id and key.
`sample.ts` copies layers of the test frame under the prefixes 11, 12 and 13,
and gives the layers it adds `21:n` ids, so no two layers share an id. The
build of the window and of the page leaves out the file and library keys of
the inventories, which the rules and the window do not use. Check any name you add
to the sample file before it goes on the site.

**Images.** `demo:images` opens the built demo with Playwright at each step,
in light and dark, at twice the resolution, waits until the view of the step
is visible, and saves `demo/dist/images/<step>-<theme>.png`, 964 × 1524 px,
about 4.4 MB for the 26 images. It is also the smoke test of the demo: it
fails when a step does not open, when the view of a step is not there, and
when the built demo contains a file key or a library key. It uses
Playwright's own Chromium; when that version is not installed, it takes the
newest Chromium in Playwright's browser folder instead of downloading one.

## Docs pages

Designers read about the plugin on the docs site, under Get started →
Design, in two pages in `apps/design-system-docs/docs/about/getting-started/design/`:
`migration-plugin.mdx` (a first run) and `migration-plugin-statuses.mdx` (the
statuses and special cases). The Design landing page, the Figma page and the
migration sections of colour, spacing and typography link to the first one.
The pages show the live demo and an image of the window beside each step,
with the components in `apps/design-system-docs/src/components/MigrationPlugin/`.
A page names the step an image shows, such as `<PluginStep step="health">`.

The docs show the published plugin, so they are updated when it is published
(step 5 of [Publish to Equinor](#publish-to-equinor)), and not on every
change to the window. `pnpm run docs:sync` builds the demo, takes the images,
and runs `scripts/docs-sync.mjs`, which:

- copies the demo to `static/migration-plugin/demo.html` in the docs,
- reads the steps the pages name (`scripts/docs-steps.mjs`), and saves the
  light and dark image of each in `static/img/migration-plugin/` as WebP,
  640 px wide, twice the 20rem the docs show them at,
- removes the images no page uses any more.

When the pages are on another branch than the plugin, for example in a
worktree, point the sync at that docs app with `EDS_DOCS_APP`:
`EDS_DOCS_APP=<path to the worktree>/apps/design-system-docs pnpm run docs:sync`.
A relative path is read from the folder the command runs in, such as the
repository root for `pnpm --filter … run docs:sync`, not from the plugin
folder.

`test/docs-steps.test.ts` fails when a page names a step the demo does not
have (`demo/src/step-names.ts`), so renaming or removing a step means
updating the pages in the same change. The text of the pages is written by
hand: nothing checks it against the window, which is why step 5 of the
publish asks you to read it. The alt text of an image describes what the
window shows without the sample file's counts, so a change to the sample file
does not make it wrong.

## Fonts and network access

The EDS components are set in Equinor and Inter. The plugin window loads them
from `cdn.eds.equinor.com`, which is declared in `manifest.json` under
`networkAccess`. Without network access the window falls back to the system
font; everything else works.

## Code

```
manifest.json
src/mapping/     rules, role guesses, inventories; pure, tested without Figma
src/scan/        classification, counting and the fixture format; pure
src/plugin/      the main thread (code.ts), the scanner, apply and revert, and the fixture script
src/shared/      message types between the main thread and the window
src/ui/          the plugin window, React and the EDS Beta components
docs/            mapping-rules.md, the source for the rules, and designer-guide.md
test/            Vitest tests and fixtures
demo/            a demo of the window for the docs site, with a stand-in for the main thread
BETA-GAPS.md     what was missing or awkward in the Beta while building this
```
