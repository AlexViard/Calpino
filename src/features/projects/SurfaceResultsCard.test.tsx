import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { computeLayout } from '@/engine/layout'
import { rectangleContour } from '@/lib/geometry'
import { Provider } from '@/theme/provider'
import { createDefaultRoom } from '@/types/project'
import type { MaterialSpec, PatternSpec } from '@/types/project'
import { SurfaceResultsCard } from './SurfaceResultsCard'

beforeEach(() => {
  URL.createObjectURL = vi.fn(() => 'blob:mock')
  URL.revokeObjectURL = vi.fn()
})

describe('SurfaceResultsCard', () => {
  it('shows the computed quantities and exports a CSV without throwing', async () => {
    const material: MaterialSpec = {
      type: 'tile',
      unitWidth: 1000,
      unitLength: 1000,
      groutWidth: 0,
      expansionGap: 0,
      wasteMarginPct: 10,
      minCutSize: 50,
      color: '#F2EDE4',
    }
    const pattern: PatternSpec = { pattern: 'straight', brickOffsetPct: 50, orientationDeg: 0, startPoint: { x: 0, y: 0 } }
    const layout = computeLayout(rectangleContour(2500, 1000), [], material, pattern)
    const surface = { id: 's1', roomId: 'r1', type: 'floor' as const, name: 'Sol', material, pattern }

    const room = { ...createDefaultRoom(), contour: rectangleContour(2500, 1000) }

    const user = userEvent.setup()
    render(
      <Provider>
        <SurfaceResultsCard
          surface={surface}
          layout={layout}
          projectName="Salle de bain"
          room={room}
          onApplyPattern={() => {}}
          onToggleCut={() => {}}
        />
      </Provider>,
    )

    expect(screen.getByText('Sol')).toBeTruthy()
    expect(screen.getByText('2')).toBeTruthy() // entiers
    expect(screen.getByText(/50\.0 cm × 100\.0 cm/)).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /Exporter les découpes/ }))
    expect(URL.createObjectURL).toHaveBeenCalled()
  })
})
