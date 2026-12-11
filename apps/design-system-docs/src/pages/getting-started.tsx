import Layout from '@theme/Layout'

import type { JSX } from 'react'

import { map, swap_horizontal, table_chart } from '@equinor/eds-icons'

import { Hero } from '@site/src/components/Hero'
import { DocsSection } from '@site/src/components/DocsSection'
import { IconCard, IconCardGrid } from '@site/src/components/IconCard'
import { CtaSection } from '@site/src/components/CtaSection'
import { gettingStartedPaths } from '@site/src/data/gettingStartedPaths'
import { useShownVersionDocPath } from '../utils/useShownVersionDocPath'
import { slackUrl } from '@site/src/data/siteLinks'

// A component of its own because the hook needs the docs context that
// <Layout> provides.
function PathCards(): JSX.Element {
  const docPath = useShownVersionDocPath()
  return (
    <IconCardGrid columns={4}>
      {gettingStartedPaths.map((path) => (
        <IconCard
          key={path.title}
          icon={path.icon}
          title={path.title}
          description={path.description}
          to={docPath(path)}
        />
      ))}
    </IconCardGrid>
  )
}

export default function GettingStarted(): JSX.Element {
  return (
    <Layout
      title="Getting started"
      description="Get up and running with Equinor Design System"
    >
      <main>
        <Hero
          dots
          title="Getting started"
          lead={
            <p>
              Whether you&rsquo;re designing in Figma, developing with React, or
              building solutions with low-code tools &mdash; pick your path to
              get up and running with EDS.
            </p>
          }
        />
        <DocsSection
          title="Choose your path"
          subtitle="Each guide is tailored to your role — jump straight into the resources and steps that matter most for your work."
        >
          <PathCards />
        </DocsSection>
        <DocsSection
          title="Where we're heading"
          subtitle="Follow the themes we're investing in and plan around what's ahead."
        >
          <IconCardGrid columns={3}>
            <IconCard
              icon={map}
              title="Roadmap"
              description="A high-level view of what the EDS team is working on now and where the design system is heading."
              to="/roadmap"
            />
            <IconCard
              icon={table_chart}
              title="Components status"
              description="The maturity of each component across Latest and the Beta, with links to docs and Storybook."
              to="/components-status"
            />
            {/* Always the Beta guide: Latest has no migration plugin page. */}
            <IconCard
              icon={swap_horizontal}
              title="Migrate a Figma file"
              description="Move a file from the legacy EDS variables to the EDS Beta tokens with the EDS Variable Migration plugin."
              to="/docs/Next/about/getting-started/design/migration-plugin"
            />
          </IconCardGrid>
        </DocsSection>
        <CtaSection
          title="What's next"
          cta={{ label: 'Join us on Slack', to: slackUrl }}
          tone="muted"
        >
          After you&rsquo;re comfortable with the basics, explore advanced
          topics like custom theming, contributing new components, or
          integrating EDS into existing projects.
        </CtaSection>
      </main>
    </Layout>
  )
}
