// @vitest-environment jsdom
// Review mode swaps `@/lib/api` for src/review/api.js (see vite.config.js), so
// the stand-in must offer everything the real client does, or a page that
// works in review breaks in production (or the other way round).
import { renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'

import * as real from '../lib/api.js'
import * as review from './api.js'

vi.mock('@clerk/react', () => ({ useAuth: () => ({ getToken: async () => null }) }))

const methods = (useApi) => Object.keys(renderHook(() => useApi()).result.current).sort()

describe('review api', () => {
  it('exports everything the real client exports', () => {
    const missing = Object.keys(real).filter((name) => !(name in review))
    expect(missing).toEqual([])
  })

  it('exports each one as the same kind of value', () => {
    for (const name of Object.keys(real)) expect(typeof review[name], name).toBe(typeof real[name])
  })

  it('gives useApi() the same methods', () => {
    expect(methods(review.useApi)).toEqual(methods(real.useApi))
  })
})
