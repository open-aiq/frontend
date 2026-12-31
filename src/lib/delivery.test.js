import { describe, expect, it } from 'vitest'

import { deliveryResult } from './delivery'

describe('deliveryResult', () => {
  it.each([
    [true, 1, 1, { sent: 'Sent to 1 phone.' }],
    [true, 3, 3, { sent: 'Sent to 3 phones.' }],
    [true, 3, 2, { sent: 'Sent to 2 of 3 phones.' }],
    [true, 2, 0, { error: expect.stringContaining('Firebase didn’t accept it') }],
    [true, 0, 0, { error: expect.stringContaining('No phone to send to') }],
    [false, 0, 0, { error: expect.stringContaining('Push is off') }],
  ])('enabled %s, %i installs, %i accepted', (enabled, installs, accepted, want) => {
    expect(deliveryResult({ enabled, installs, accepted })).toEqual(want)
  })
})
