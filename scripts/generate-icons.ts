import { generateAppIcons } from '@drimworks/app-icons'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const SOURCE = 'src/shared/assets/brand/mark.svg'
const GENERATED_NOTICE = `Generated from ${SOURCE} by \`pnpm icons\`. Do not edit.`
const ROOT_PATH = resolve(import.meta.dirname, '..')

const { tileColor, urls } = await generateAppIcons({
  any: [
    { file: 'icon-192.png', size: 192 },
    { file: 'icon-512.png', size: 512 }
  ],
  apple: { file: 'apple-touch-icon.png', size: 180 },
  basePath: '/',
  ico: { file: 'favicon.ico', sizes: [16, 32, 48] },
  manifest: { fields: {}, file: 'manifest.webmanifest' },
  markFile: resolve(ROOT_PATH, SOURCE),
  maskable: [{ file: 'icon-maskable-512.png', size: 512 }],
  notice: GENERATED_NOTICE,
  outputDirectory: resolve(ROOT_PATH, 'public'),
  svg: { file: 'icon.svg' }
})

writeFileSync(
  resolve(ROOT_PATH, 'src/shared/site-icons.ts'),
  `// ${GENERATED_NOTICE}
export const SITE_ICON_URLS = {
  appleTouchIcon: '${urls.apple}',
  favicon: '${urls.ico}',
  manifest: '${urls.manifest}',
  svg: '${urls.svg}'
}

export const THEME_COLOR = '${tileColor}'
`
)
