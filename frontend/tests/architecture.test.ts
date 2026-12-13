import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * Dependency rules, checked on every test run:
 *   app → features → shared (never the other way)
 *   a feature reaches another feature only through its public `index.ts`.
 */
const SRC = resolve(import.meta.dirname, '../src')

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return name === 'test' ? [] : sourceFiles(path)
    return /\.(ts|tsx)$/.test(name) ? [path] : []
  })
}

function imports(file: string): string[] {
  const code = readFileSync(file, 'utf8')
  return [...code.matchAll(/(?:from|import)\s*\(?\s*['"]((?:\.|@\/)[^'"]+)['"]/g)].map((m) =>
    m[1].startsWith('@/') ? m[1].slice(2) : relative(SRC, resolve(join(file, '..'), m[1])).split(sep).join('/'),
  )
}

const layer = (path: string) => path.split('/')[0]
const feature = (path: string) => (path.startsWith('features/') ? path.split('/')[1] : null)

const violations: string[] = []
for (const file of sourceFiles(SRC)) {
  const from = relative(SRC, file).split(sep).join('/')
  for (const to of imports(file)) {
    if (layer(from) === 'shared' && ['features', 'app'].includes(layer(to))) violations.push(`${from} → ${to} (shared must not depend on features/app)`)
    if (layer(from) === 'features' && layer(to) === 'app') violations.push(`${from} → ${to} (features must not depend on app)`)
    const ff = feature(from)
    const tf = feature(to)
    if (ff && tf && ff !== tf && to !== `features/${tf}` && to !== `features/${tf}/index`) {
      violations.push(`${from} → ${to} (use features/${tf}/index.ts)`)
    }
  }
}

describe('architecture', () => {
  it('respects layer and feature boundaries', () => {
    expect(violations).toEqual([])
  })
})
