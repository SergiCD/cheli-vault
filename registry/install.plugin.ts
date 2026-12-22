import { readFile, readdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'
import type { Plugin } from 'vite'
import { installItem, isSource, tokensItem } from './install.ts'
import type { ComponentMeta } from './types.ts'

const root = new URL('registry/', pathToFileURL(`${process.cwd()}/`))

/** The installable file of one component, or null when there is no such folder. */
async function build(slug: string): Promise<object | null> {
  if (slug === 'tokens') return tokensItem(await readFile(new URL('tokens.css', root), 'utf8'))
  const folder = new URL(`${slug}/`, root)
  const names = (await readdir(folder).catch(() => [])).filter(isSource)
  if (names.length === 0) return null
  const files = await Promise.all(
    names.map(async (name) => [name, await readFile(new URL(name, folder), 'utf8')] as const),
  )
  const { meta } = (await import(new URL('meta.ts', folder).href)) as { meta: ComponentMeta }
  return installItem(meta, Object.fromEntries(files))
}

/**
 * Publishes every component at `/r/<slug>.json`, which is what the install
 * command downloads: written into the build, and made on request in dev.
 */
export function installFiles(): Plugin {
  return {
    name: 'cheli-install-files',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const slug = /^\/r\/([a-z0-9-]+)\.json$/.exec(request.url ?? '')?.[1]
        const item = slug && (await build(slug))
        if (!item) return next()
        response.setHeader('Content-Type', 'application/json')
        response.end(JSON.stringify(item, null, 2))
      })
    },
    async generateBundle() {
      const entries = await readdir(root, { withFileTypes: true })
      const slugs = ['tokens', ...entries.filter((entry) => entry.isDirectory()).map((entry) => entry.name)]
      for (const slug of slugs) {
        const item = await build(slug)
        if (item) this.emitFile({ type: 'asset', fileName: `r/${slug}.json`, source: JSON.stringify(item, null, 2) })
      }
    },
  }
}
