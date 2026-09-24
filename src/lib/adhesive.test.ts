import { describe, expect, it } from 'vitest'
import { estimateAdhesive, suggestTrowel } from './adhesive'

describe('suggestTrowel', () => {
  it('suggests a small notch for small tiles', () => {
    expect(suggestTrowel(100, 100).notchMm).toBe(6)
  })

  it('suggests a large notch for large format tiles', () => {
    expect(suggestTrowel(800, 800).notchMm).toBe(12)
  })

  it('uses the largest side of a rectangular tile', () => {
    expect(suggestTrowel(300, 600).notchMm).toBe(10)
  })
})

describe('estimateAdhesive', () => {
  it('applies the margin and rounds up to whole bags', () => {
    // 10 m² * 3.5 kg/m² * 1.1 = 38.5 kg -> 2 sacs de 25kg
    const result = estimateAdhesive(10, 3.5)
    expect(result.kgNeeded).toBeCloseTo(38.5)
    expect(result.bags).toBe(2)
  })

  it('rounds up even for a tiny excess over a bag boundary', () => {
    const result = estimateAdhesive(1, 2.5, 25, 0) // 2.5kg needed
    expect(result.bags).toBe(1)
  })
})
