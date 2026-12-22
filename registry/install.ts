import type { ComponentMeta } from './types.ts'

/** Where the example pictures live, so an installed component shows them until you pass your own. */
export const SITE = 'https://cheli-vault.vercel.app'

/** The folder an installed component lands in, inside the project's components. */
const FOLDER = 'components/cheli-vault'

/** The files that get installed: not the card, the demo or the tests. */
export const isSource = (name: string) =>
  /\.(tsx?|css)$/.test(name) && !/\.test\.ts$/.test(name) && !/^(meta|demo)\.ts$/.test(name)

/** The packages a file imports, leaving out React, which every project here already has. */
const packages = (code: string) =>
  [...code.matchAll(/^(?:import|\} from) .*?['"]([^.'"][^'"]*)['"]$/gm)]
    .map(([, name]) => name)
    .filter((name) => name !== 'react')

const PANEL_NOTE = '// The settings panel on the detail page passes the props it is tuning.\n'

/** The preview, with its sample data, as an example to try and copy from. */
const example = (preview: string) =>
  `'use client'\n\n${preview.replace(PANEL_NOTE, '').replace('function Preview(', 'function Example(')}`

/**
 * One component in the format the shadcn installer reads. Every file has a
 * target, so it installs in any React project, with or without shadcn or
 * Tailwind. An index file ties the component to its styles, so one import is
 * enough, also from a server component.
 */
export function installItem(meta: ComponentMeta, sources: Readonly<Record<string, string>>) {
  const { 'preview.tsx': preview, ...files } = sources
  const name = Object.keys(files)
    .find((file) => file.endsWith('.tsx'))!
    .replace('.tsx', '')
  const index = `'use client'\n\nimport './${name}.css'\n\nexport { ${name} } from './${name}'\nexport type * from './${name}'\n`
  const all = Object.entries({ 'index.ts': index, ...files, 'example.tsx': example(preview) })

  return {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: meta.slug,
    type: 'registry:item',
    title: meta.name,
    description: meta.description,
    author: meta.author.name,
    dependencies: [...new Set(all.flatMap(([, code]) => packages(code)))],
    files: all.map(([file, code]) => ({
      path: `${meta.slug}/${file}`,
      type: 'registry:file',
      target: `${FOLDER}/${meta.slug}/${file}`,
      content: code.replaceAll(/(['"])\/(img|audio)\//g, `$1${SITE}/$2/`),
    })),
    docs: `Listo. Importa { ${name} } desde ${FOLDER}/${meta.slug}. En example.tsx lo tienes funcionando con datos de muestra.`,
  }
}

/** The colours on their own, for whoever wants dark mode or to change them all at once. */
export function tokensItem(css: string) {
  return {
    $schema: 'https://ui.shadcn.com/schema/registry-item.json',
    name: 'tokens',
    type: 'registry:item',
    title: 'Cheli Vault: colores',
    description: 'Los colores de la librería, en claro y oscuro.',
    files: [{ path: 'tokens.css', type: 'registry:file', target: `${FOLDER}/tokens.css`, content: css }],
    docs: `Importa ${FOLDER}/tokens.css una vez, en la entrada de tu proyecto.`,
  }
}
