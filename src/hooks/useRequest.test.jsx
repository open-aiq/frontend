import { act, renderHook, waitFor } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { useRequest } from './useRequest'

describe('useRequest', () => {
  it('loads, then holds the data', async () => {
    const request = () => Promise.resolve(42)
    const { result } = renderHook(() => useRequest(request))
    expect(result.current.state).toBe('loading')
    await waitFor(() => expect(result.current.state).toBe('ready'))
    expect(result.current.data).toBe(42)
  })

  it('keeps the error and tries again on retry', async () => {
    let calls = 0
    const request = () =>
      ++calls === 1 ? Promise.reject(new Error('down')) : Promise.resolve('ok')
    const { result } = renderHook(() => useRequest(request))
    await waitFor(() => expect(result.current.state).toBe('error'))
    expect(result.current.error.message).toBe('down')
    act(() => result.current.retry())
    await waitFor(() => expect(result.current.state).toBe('ready'))
    expect(result.current.data).toBe('ok')
  })

  it('replaces the data with setData', async () => {
    const request = () => Promise.resolve({ name: 'Kitchen' })
    const { result } = renderHook(() => useRequest(request))
    await waitFor(() => expect(result.current.state).toBe('ready'))
    act(() => result.current.setData({ name: 'Garden' }))
    expect(result.current.data).toEqual({ name: 'Garden' })
  })
})
