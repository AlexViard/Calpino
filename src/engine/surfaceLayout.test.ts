import { describe, expect, it } from 'vitest'
import { createDefaultRoom, createDefaultSurface } from '@/types/project'
import { computeSurfaceLayout } from './surfaceLayout'

describe('computeSurfaceLayout', () => {
  it('computes the floor layout against the real room contour', () => {
    const room = createDefaultRoom()
    const floor = createDefaultSurface('floor', room)
    const result = computeSurfaceLayout(floor, room)
    expect(result).not.toBeNull()
    expect(result!.usableAreaMm2).toBeGreaterThan(0)
  })

  it('computes a wall layout on its own rectangle (wall length × height span)', () => {
    const room = createDefaultRoom() // 4000×3000, segment 0 is the 4000mm wall
    const wall = createDefaultSurface('wall', room)
    const result = computeSurfaceLayout(wall, room)
    expect(result).not.toBeNull()
    const expectedArea = 4000 * (room.ceilingHeight - 0)
    expect(result!.usableAreaMm2).toBeCloseTo(expectedArea)
  })

  it('returns null for a wall surface missing a height range', () => {
    const room = createDefaultRoom()
    const wall = { ...createDefaultSurface('wall', room), heightRange: undefined }
    expect(computeSurfaceLayout(wall, room)).toBeNull()
  })
})
