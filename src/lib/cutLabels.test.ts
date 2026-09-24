import { describe, expect, it } from 'vitest'
import { computeLayout } from '@/engine/layout'
import { rectangleContour } from '@/lib/geometry'
import type { MaterialSpec, Obstacle, PatternSpec } from '@/types/project'
import { cutFragmentLabels } from './cutLabels'

const straight: PatternSpec = { pattern: 'straight', brickOffsetPct: 50, orientationDeg: 0, startPoint: { x: 0, y: 0 } }

function tile(overrides: Partial<MaterialSpec> = {}): MaterialSpec {
  return {
    type: 'tile',
    unitWidth: 1000,
    unitLength: 1000,
    groutWidth: 0,
    expansionGap: 0,
    wasteMarginPct: 10,
    minCutSize: 50,
    color: '#F2EDE4',
    ...overrides,
  }
}

describe('cutFragmentLabels', () => {
  it('labels the largest cut group as 1, leaves full tiles unlabeled', () => {
    const obstacle: Obstacle = {
      id: 'o1',
      label: 'Poteau',
      mode: 'exclude',
      polygon: [
        { x: 3000, y: 0 },
        { x: 3200, y: 0 },
        { x: 3200, y: 200 },
        { x: 3000, y: 200 },
      ],
    }
    const layout = computeLayout(rectangleContour(3500, 1000), [obstacle], tile(), straight)
    const labels = cutFragmentLabels(layout)
    expect(labels).toHaveLength(layout.fragments.length)

    // les fragments entiers n'ont pas de numéro
    layout.fragments.forEach((f, i) => {
      if (f.kind === 'full') expect(labels[i]).toBeNull()
    })

    // la plus grande découpe (500mm de large) porte le numéro 1
    const biggestGroup = [...layout.cutGroups].sort((a, b) => b.width * b.length - a.width * a.length)[0]
    const biggestFragmentIndex = layout.fragments.findIndex(
      (f) => f.kind === 'cut' && f.cutSize?.width === biggestGroup.width && f.cutSize.length === biggestGroup.length,
    )
    expect(labels[biggestFragmentIndex]).toBe(1)
  })
})
