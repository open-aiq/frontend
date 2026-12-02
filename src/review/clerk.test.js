// @vitest-environment jsdom
// Review mode swaps `@clerk/react` for src/review/clerk.jsx (see
// vite.config.js), so the stand-in must export every name the app imports
// from Clerk, or review mode breaks the day a page starts using a new one.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

import { describe, expect, it } from 'vitest'

import * as review from './clerk.jsx'

const SRC = 'src'
const IMPORT = /import\s*\{([^}]*)\}\s*from\s*['"]@clerk\/react['"]/g
const ANY_IMPORT = /from\s*['"]@clerk\/react['"]/g

// App source files: everything under src/ except the review stand-ins and
// the tests, which mock Clerk themselves.
function sources(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return path === join(SRC, 'review') ? [] : sources(path)
    return /\.jsx?$/.test(entry.name) && !/\.test\.jsx?$/.test(entry.name) ? [path] : []
  })
}

const files = sources(SRC).map((path) => ({ path, text: readFileSync(path, 'utf8') }))

describe('review clerk', () => {
  it('only sees named imports from @clerk/react', () => {
    // A default or namespace import would hide names from the next check.
    for (const { path, text } of files) {
      const named = [...text.matchAll(IMPORT)].length
      expect(named, path).toBe([...text.matchAll(ANY_IMPORT)].length)
    }
  })

  it('exports every name the app imports from @clerk/react', () => {
    const used = new Set(
      files.flatMap(({ text }) =>
        [...text.matchAll(IMPORT)].flatMap((match) =>
          match[1]
            .split(',')
            .map((name) => name.trim().split(/\s+as\s+/)[0])
            .filter(Boolean),
        ),
      ),
    )
    expect(used.size).toBeGreaterThan(0)
    const missing = [...used].filter((name) => !(name in review)).sort()
    expect(missing).toEqual([])
  })
})
