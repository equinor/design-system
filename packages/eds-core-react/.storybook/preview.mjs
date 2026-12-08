import { createElement, useEffect } from 'react'
import './preview.css'
import '../src/components/next/index.css'

const preview = {
  viewMode: 'docs',

  globalTypes: {
    colorScheme: {
      description: 'Color scheme for components',
      toolbar: {
        title: 'Color Scheme',
        icon: 'mirror',
        items: [
          { value: 'light', title: 'Light', icon: 'sun' },
          { value: 'dark', title: 'Dark', icon: 'moon' },
        ],
        dynamicTitle: true,
      },
    },
    debugGrid: {
      description: 'Show layout debug grid',
      toolbar: {
        title: 'Debug Grid',
        icon: 'ruler',
        items: [
          { value: 'off', title: 'Off' },
          { value: 'on', title: 'On' },
        ],
        dynamicTitle: true,
      },
    },
    // No toolbar item: PlatformTabs reads this to pick its first tab, so a link
    // can open a docs page on React Native with `&globals=platform:native`.
    platform: {
      description: 'Platform tab on component docs pages',
    },
  },

  initialGlobals: {
    colorScheme: 'light',
    debugGrid: 'off',
    platform: 'react',
  },

  decorators: [
    (Story, context) => {
      // The beta stories are the ones under components/next. Keyed on the
      // file instead of the title, so a story with an outdated title still
      // gets the colour-scheme wrapper.
      const isNext = context.parameters.fileName?.includes('/components/next/')
      const debugGrid = context.globals.debugGrid === 'on'

      useEffect(() => {
        document.body.classList.toggle('eds-debug-grid', debugGrid)
        return () => document.body.classList.remove('eds-debug-grid')
      }, [debugGrid])

      const colorScheme = context.globals.colorScheme || 'light'

      if (!isNext) return createElement(Story)

      return createElement(
        'div',
        {
          // The wrapper attribute is all subtree colour-scheme switching
          // needs: the beta bundle re-declares its semantic layer under
          // [data-color-scheme] (#5226), and the legacy bundle scopes its
          // scheme-dependent tokens the same way (nearest ancestor wins).
          'data-color-scheme': colorScheme,
          className: 'eds-storybook-wrapper',
        },
        createElement(Story),
      )
    },
  ],

  parameters: {
    options: {
      storySort: {
        method: 'alphabetical',
        order: [
          'Introduction',
          'EdsProvider',
          'Beta',
          [
            'About',
            'Breaking changes',
            'Foundation',
            ['Using the tokens'],
            'Icon',
            'Inputs',
          ],
          'Mobile',
          ['About', 'Components', 'Typography'],
          'Data Display',
          'Feedback',
          'Inputs',
          'Navigation',
          'Surfaces',
          'Typography',
          'Icons',
          ['Introduction', 'Preview', 'Icon'],
          '*',
          'Playground',
        ],
      },
    },
  },

  tags: ['autodocs'],
}
export default preview
