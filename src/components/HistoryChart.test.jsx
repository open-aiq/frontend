import { describe, expect, it } from 'vitest'

import { chartSummary } from './HistoryChart'

describe('chartSummary', () => {
  it('puts the range, lowest, highest and latest into words', () => {
    const data = [{ value: 40 }, { value: null }, { value: 21 }, { value: 32 }]
    expect(chartSummary(data, 'aqi', 'daily')).toBe(
      'AQI over the last 24 hours: lowest 21, highest 40, latest 32.',
    )
  })

  it('keeps the unit', () => {
    expect(chartSummary([{ value: 18.25 }], 'temperature', 'weekly')).toBe(
      'Temperature over the last 7 days: lowest 18.3 °C, highest 18.3 °C, latest 18.3 °C.',
    )
  })

  it('says so when nothing was recorded', () => {
    expect(chartSummary([{ value: null }], 'pm2_5', 'yearly')).toBe(
      'PM2.5 over the last 12 months: no readings.',
    )
  })
})
