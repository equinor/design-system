/**
 * The Dev Mode codegen entry point. Figma calls `generate` with the selected
 * layer when "React Native [EDS]" is the chosen language in the Inspect panel,
 * and shows the returned code in place of the CSS.
 *
 * The token table is built from the light comfortable file. All six scheme
 * and density files have the same keys, so the paths are the same whichever
 * file the app imports; the preference only changes the import line.
 */
import { theme } from '@equinor/eds-tokens/next/ts/light-comfortable'
import { formatStyle } from '../core/style'
import { buildTokenPaths } from '../core/token-paths'
import { readLayer } from './read-layer'

const paths = buildTokenPaths(theme)

figma.codegen.on('generate', async ({ node }) => {
  const layer = await readLayer(node)
  const themeFile =
    figma.codegen.preferences.customSettings.themeFile ?? 'light-comfortable'
  return [
    {
      title: 'Style',
      language: 'TYPESCRIPT',
      code: formatStyle(layer, { paths, themeFile }),
    },
  ]
})
