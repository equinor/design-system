import type { Meta, StoryObj } from '@storybook/react-vite'
import { TextField } from '../TextField'
import './elements.stories.css'

// The stories do not import elements.css: it reaches them through
// next/index.css, which the Storybook preview loads, as it reaches consumers.

type Density = 'compact' | 'comfortable' | 'relaxed'

const DESCRIPTION = [
  'Defaults for plain `h1` to `h6`, `p`, `ul`, `ol` and `li`, so the text on a page needs no class on every element. They ship in `@equinor/eds-core-react/next/index.css` and read the tokens, so load `@equinor/eds-tokens/next/css/variables.css` as well, as [Using the tokens](?path=/docs/beta-foundation-using-the-tokens--docs) describes.',
  '',
  'The defaults are opt-in. Wrap the content area of a page in an element with the class `eds-elements`, and write plain elements inside it:',
  '',
  '```html',
  '<main class="eds-elements">',
  '  <h1>Field development plan</h1>',
  '  <p>The plan describes how the field will be developed.</p>',
  '</main>',
  '```',
  '',
  'Headings take the header step for their level, from `header.4xl` for `h1` to `header.md` for `h6`, in Equinor at medium weight. Paragraphs and list items are running text in `body.lg`, in Inter at normal weight. The wrapper itself is set in `body.lg` and `text.primary`, so other elements in it, such as `blockquote` and `table`, take that type and colour. Space goes above an element that follows another: more above a heading the higher its level, less between a heading and what comes after it, `lg` between paragraphs and lists, and `xs` between list items. The space is set on the direct children of the wrapper only, so a card or a component inside it keeps its own layout. Paragraphs grouped in a `section`, `article` or `div` get the type but no space between them, so put `eds-elements` on each group as well. A `section`, `article` or nested wrapper that starts with a heading gets the space above that heading. `data-density` on the wrapper or an ancestor resizes the text and the space together. [Flow spacing](https://eds.equinor.com/docs/Next/foundation/design-tokens/typography-usage#flow-spacing) on the documentation site lists the values.',
  '',
  'The defaults stop at components. A component styles what it renders, including text you pass into it, such as the content of a dialog, so its type and spacing are the same inside the wrapper as outside it. To use the defaults inside a component, put `eds-elements` on a container inside it. A component placed in the wrapper still gets the space above it, which positions it on the page. Components from the stable library that render plain lists, such as List, are restyled inside the wrapper, so keep them outside it.',
  '',
  "The rules sit in the `eds-elements` layer, below the components, and have no specificity. A component's own styles therefore win over them. A class of your own wins over them when it is in this layer, a later layer or outside any layer, and loses to them whatever its specificity when it is in a layer that comes before `eds-elements`.",
  '',
  'The stylesheet also has a class for every step of the three roles, named after the tokens: `eds-typography-header-4xl`, `eds-typography-label-md`, `eds-typography-body-xl` and so on. A class sets the font family, size, line height and weight of the text style of its step, and wins over the element default. Use the element default when the step that goes with the element is the one the design uses, and a class when the design sets the element in another step, such as an `h2` at the size of a page title. The classes set no margin, so an element with a class keeps its flow spacing. A class on a list sets its items as well. Header classes are `medium`, and label and body classes are `normal`: set the weight of the `medium` and `bold` text styles in your own CSS. [Text style classes in code](https://eds.equinor.com/docs/Next/foundation/design-tokens/typography-usage#text-style-classes-in-code) on the documentation site has the guidance.',
].join('\n')

const meta: Meta = {
  title: 'Beta/Foundation/Elements',
  parameters: {
    docs: {
      description: { component: DESCRIPTION },
    },
  },
}

export default meta

type Story = StoryObj

/** Every heading level, paragraphs and a list, as running text on a page */
const PageContent = () => (
  <>
    <h1>Field development plan</h1>
    <p>
      The plan describes how the field will be developed over the next three
      years, from the first well to steady production.
    </p>
    <h2>Drilling programme</h2>
    <p>
      Drilling starts in the second quarter with two production wells from the
      existing template. Each well takes about 45 days, including completion.
    </p>
    <p>
      A third well is planned for the autumn if the results from the first two
      confirm the reservoir model.
    </p>
    <ul>
      <li>Two production wells from the north template</li>
      <li>
        One water injector, drilled after the first producer
        <ul>
          <li>Injection starts when the first producer is on stream</li>
          <li>The rate follows the reservoir pressure</li>
        </ul>
      </li>
      <li>An optional third producer in the autumn</li>
    </ul>
    <h3>Rig and logistics</h3>
    <p>
      The rig moves from the neighbouring field in March. Supply vessels run
      from the base twice a week.
    </p>
    <h4>Weather windows</h4>
    <p>
      Heavy lifts are planned for the summer months, when the wave height is
      most often below the limit.
    </p>
    <h5>Contingency</h5>
    <p>
      If the rig arrives late, the injector moves to the end of the campaign.
    </p>
    <h6>Approval</h6>
    <p>
      The programme is approved by the licence partners before the rig contract
      is signed.
    </p>
    <h2>Production</h2>
    <ol>
      <li>First oil in the first quarter of the following year</li>
      <li>Plateau of about 30 000 barrels a day after six months</li>
      <li>Decline from the fourth year</li>
    </ol>
  </>
)

// Comfortable is the default in the beta bundle (declared on :root), so the
// Comfortable story sets no attribute, as in the Spacing stories.
const densityStory = (density: Density): Story => ({
  render: () => (
    <div
      className="eds-elements elements-demo"
      data-density={density === 'comfortable' ? undefined : density}
    >
      <PageContent />
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          density === 'comfortable'
            ? 'The defaults with no `data-density` attribute, which gives Comfortable.'
            : `The same page under \`data-density="${density}"\` on the wrapper. The text and the space between the elements change together, and the CSS stays the same.`,
      },
    },
  },
})

export const Comfortable: Story = densityStory('comfortable')

export const Compact: Story = densityStory('compact')

export const Relaxed: Story = densityStory('relaxed')

export const TextStyleClasses: Story = {
  render: () => (
    <div className="eds-elements elements-demo">
      <h1>Field development plan</h1>
      <p className="eds-typography-body-xl">
        The plan describes how the field will be developed over the next three
        years, from the first well to steady production.
      </p>
      <h2>Drilling programme</h2>
      <p>
        Drilling starts in the second quarter with two production wells from the
        existing template.
      </p>
      <h3>Sources</h3>
      <ul className="eds-typography-body-sm">
        <li>Reservoir model, revision 4, from the subsurface team</li>
        <li>Rig schedule for the north template, agreed with the contractor</li>
      </ul>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          'The ingress under the title has the class `eds-typography-body-xl`, one step above the running text, and the list of sources has `eds-typography-body-sm`, which its items take as well. Both keep the space of their element: the ingress sits below the `h1` as a paragraph would, and the items keep the space between list items.',
      },
    },
  },
}

export const Overrides: Story = {
  render: () => (
    <div className="eds-elements elements-demo">
      <h1>Field development plan</h1>
      <p className="ingress">
        The plan describes how the field will be developed over the next three
        years, from the first well to steady production.
      </p>
      <h2>Contact</h2>
      <p>
        Questions about the plan go to the project team. Leave your address and
        we will send you the next revision.
      </p>
      <TextField
        label="Email address"
        description="Your work address"
        helperMessage="We send one email for each revision of the plan."
        type="email"
      />
      <p>
        The next revision is planned for the autumn, after the licence partners
        have met.
      </p>
    </div>
  ),
  parameters: {
    docs: {
      description: {
        story:
          "The paragraph under the title has a class from the application's own CSS that sets it in `body.xl`. That CSS is outside any layer, so the class wins over the `body.lg` default. The TextField is a direct child of the wrapper, so it gets the space between paragraphs above it, while its description and helper message are `p` elements set by the component's own CSS, in `label.sm` and `body.sm`, which wins over the defaults from its later layer.",
      },
    },
  },
}
