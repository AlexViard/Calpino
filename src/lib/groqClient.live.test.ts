import { describe, expect, it } from 'vitest'
import { generateCandidates } from '@/engine/candidates'
import { rectangleContour } from '@/lib/geometry'
import type { MaterialSpec, PatternSpec } from '@/types/project'
import { selectCandidatesWithAI } from './groqClient'

// Test d'intégration optionnel contre la vraie API Groq — jamais exécuté en CI/local
// normal (skip silencieux sans clé). Pour le lancer : GROQ_LIVE_TEST_KEY=gsk_... npx vitest run src/lib/groqClient.live.test.ts
const apiKey = process.env.GROQ_LIVE_TEST_KEY

describe.skipIf(!apiKey)('selectCandidatesWithAI (live Groq call)', () => {
  it('gets real picks back from the Groq API', async () => {
    const material: MaterialSpec = {
      type: 'tile',
      unitWidth: 600,
      unitLength: 600,
      groutWidth: 3,
      expansionGap: 0,
      wasteMarginPct: 10,
      minCutSize: 50,
      color: '#F2EDE4',
    }
    const pattern: PatternSpec = { pattern: 'straight', brickOffsetPct: 50, orientationDeg: 0, startPoint: { x: 0, y: 0 } }
    const candidates = generateCandidates(rectangleContour(4300, 3200), [], material, pattern)

    const picks = await selectCandidatesWithAI(apiKey!, candidates, {
      roomName: 'Salle de bain',
      surfaceName: 'Sol',
      materialLabel: 'Carrelage',
      patternLabel: 'Droit',
    })

    console.log('LIVE GROQ PICKS', JSON.stringify(picks, null, 2))
    expect(picks.length).toBeGreaterThan(0)
    for (const pick of picks) {
      expect(pick.title.length).toBeGreaterThan(0)
      expect(pick.explanation.length).toBeGreaterThan(0)
    }
  }, 30000)
})
