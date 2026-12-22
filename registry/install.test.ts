import { describe, expect, it } from 'vitest'
import { components } from './index'
import { SITE, installItem, isSource } from './install'

const raw = import.meta.glob<string>('./*/*.{ts,tsx,css}', { query: '?raw', import: 'default', eager: true })

const items = components.map((meta) => {
  const own = Object.entries(raw)
    .map(([path, code]) => [path.split('/')[1], path.split('/')[2], code] as const)
    .filter(([slug, file]) => slug === meta.slug && isSource(file))
  return installItem(meta, Object.fromEntries(own.map(([, file, code]) => [file, code])))
})

describe('install files', () => {
  it('leaves out the card, the demo and the tests', () => {
    expect(['Dock.tsx', 'Dock.css', 'lens.ts', 'preview.tsx'].every(isSource)).toBe(true)
    expect(['meta.ts', 'demo.ts', 'lens.test.ts'].some(isSource)).toBe(false)
  })

  it.each(items)('$name brings every file it imports', ({ files }) => {
    const names = files.map((file) => file.path.split('/')[1].replace(/\.tsx?$/, ''))
    const asked = files.flatMap((file) => [...file.content.matchAll(/['"]\.\/([\w.-]+)['"]/g)].map(([, name]) => name))
    expect(asked.filter((name) => !names.includes(name))).toEqual([])
    expect(files.some((file) => /from ['"](\.\.\/|@)/.test(file.content))).toBe(false)
  })

  it.each(items)('$name finds its pictures and packages from another site', ({ files, dependencies }) => {
    const code = files.map((file) => file.content).join('\n')
    expect(code).not.toMatch(/['"(]\/(img|audio)\//)
    expect(dependencies.includes('lucide-react')).toBe(code.includes("from 'lucide-react'"))
  })

  it('points the sample pictures to the site', () => {
    const card = items.find((item) => item.name === 'holo-card')!
    expect(card.files.some((file) => file.content.includes(`'${SITE}/img/holo-card.jpg'`))).toBe(true)
  })
})
