import { describe, expect, it } from 'vitest'
import { createDefaultRoom, createDefaultSurface } from './project'

describe('createDefaultSurface', () => {
  it('defaults a wall surface to the first wall segment', () => {
    const room = createDefaultRoom()
    const wall = createDefaultSurface('wall', room)
    expect(wall.segmentIndex).toBe(0)
  })

  it('skips open segments when picking the default wall segment', () => {
    const room = { ...createDefaultRoom(), openSegments: [0, 1] }
    const wall = createDefaultSurface('wall', room)
    expect(wall.segmentIndex).toBe(2)
  })

  it('falls back to segment 0 if every segment happens to be open', () => {
    const room = { ...createDefaultRoom(), openSegments: [0, 1, 2, 3] }
    const wall = createDefaultSurface('wall', room)
    expect(wall.segmentIndex).toBe(0)
  })
})
