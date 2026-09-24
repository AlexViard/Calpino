import { describe, expect, it } from 'vitest'
import { darken } from './color'

describe('darken', () => {
  it('leaves the color unchanged at amount 0', () => {
    expect(darken('#C1704A', 0)).toBe('#c1704a')
  })

  it('mixes toward black', () => {
    expect(darken('#ffffff', 0.5)).toBe('#808080')
  })

  it('expands 3-digit hex', () => {
    expect(darken('#fff', 0)).toBe('#ffffff')
  })
})
