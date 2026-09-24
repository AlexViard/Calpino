import { afterEach, describe, expect, it, vi } from 'vitest'
import { generateCandidates } from '@/engine/candidates'
import { rectangleContour } from '@/lib/geometry'
import type { MaterialSpec, PatternSpec } from '@/types/project'
import { GroqError, selectCandidatesWithAI } from './groqClient'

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
const candidates = generateCandidates(rectangleContour(4500, 3200), [], material, pattern)
const context = { roomName: 'Salon', surfaceName: 'Sol', materialLabel: 'Carrelage', patternLabel: 'Droit' }

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('selectCandidatesWithAI', () => {
  it('rejects immediately when no API key is configured, without calling fetch', async () => {
    const fetchSpy = vi.fn()
    vi.stubGlobal('fetch', fetchSpy)
    await expect(selectCandidatesWithAI('', candidates, context)).rejects.toThrow(GroqError)
    expect(fetchSpy).not.toHaveBeenCalled()
  })

  it('sends the key as a bearer token and parses a valid JSON pick list', async () => {
    const fetchSpy = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [
          {
            message: {
              content: JSON.stringify({
                picks: [{ candidateIndex: 0, title: 'Départ au coin', explanation: 'Évite les découpes fines.' }],
              }),
            },
          },
        ],
      }),
    })
    vi.stubGlobal('fetch', fetchSpy)

    const picks = await selectCandidatesWithAI('gsk_test123', candidates, context)

    expect(fetchSpy).toHaveBeenCalledTimes(1)
    const [url, init] = fetchSpy.mock.calls[0]
    expect(url).toContain('groq.com')
    expect(init.headers.Authorization).toBe('Bearer gsk_test123')
    expect(picks).toEqual([{ candidateIndex: 0, title: 'Départ au coin', explanation: 'Évite les découpes fines.' }])
  })

  it('throws a GroqError on a non-ok HTTP response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 401, text: async () => 'invalid api key' }),
    )
    await expect(selectCandidatesWithAI('bad-key', candidates, context)).rejects.toThrow(GroqError)
  })

  it('throws a GroqError when the model returns non-JSON content', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({ choices: [{ message: { content: 'not json' } }] }),
      }),
    )
    await expect(selectCandidatesWithAI('gsk_test123', candidates, context)).rejects.toThrow(GroqError)
  })

  it('drops out-of-range candidate indices from the response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  picks: [
                    { candidateIndex: 0, title: 'ok', explanation: 'ok' },
                    { candidateIndex: 999, title: 'bad', explanation: 'bad' },
                  ],
                }),
              },
            },
          ],
        }),
      }),
    )
    const picks = await selectCandidatesWithAI('gsk_test123', candidates, context)
    expect(picks).toHaveLength(1)
    expect(picks[0].candidateIndex).toBe(0)
  })
})
