import { describe, expect, it } from 'vitest'
import { cmToMm, formatCm, formatM2, mmToCm } from './units'

describe('units', () => {
  it('converts mm to cm and back', () => {
    expect(mmToCm(600)).toBe(60)
    expect(cmToMm(60)).toBe(600)
  })

  it('formats a length in cm', () => {
    expect(formatCm(605)).toBe('60.5 cm')
  })

  it('formats an area in m²', () => {
    expect(formatM2(12_340_000)).toBe('12.34 m²')
  })
})
