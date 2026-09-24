import type { LayoutCandidate } from '@/engine/candidates'
import { mmToCm } from './units'

const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions'
const GROQ_MODEL = 'openai/gpt-oss-120b'

export interface AICandidatePick {
  candidateIndex: number
  title: string
  explanation: string
}

export class GroqError extends Error {}

interface CandidateContext {
  roomName: string
  surfaceName: string
  materialLabel: string
  patternLabel: string
}

function describeCandidate(c: LayoutCandidate, i: number): string {
  const totalCuts = c.result.cutGroups.reduce((n, g) => n + g.count, 0)
  const start = c.pattern.startPoint
  return [
    `Candidat ${i} :`,
    `- point de départ : x=${start ? mmToCm(start.x).toFixed(0) : 0}cm, y=${start ? mmToCm(start.y).toFixed(0) : 0}cm`,
    `- orientation : ${c.pattern.orientationDeg}°`,
    `- carreaux entiers : ${c.result.fullCount}`,
    `- carreaux découpés : ${totalCuts}`,
    `- découpes sous le seuil minimal : ${c.result.minCutViolationCount}`,
    `- carreaux à acheter (marge incluse) : ${c.result.tilesToBuy}`,
    `- coupes de bordure symétriques (même largeur de chaque côté) : ${c.centered ? 'oui' : 'non'}`,
    `- déjà repéré géométriquement comme : ${c.tags.length > 0 ? c.tags.join(', ') : 'aucune particularité notable'}`,
  ].join('\n')
}

function buildPrompt(candidates: LayoutCandidate[], context: CandidateContext): string {
  const list = candidates.map((c, i) => describeCandidate(c, i)).join('\n\n')
  return `Tu es un carreleur expérimenté qui conseille un particulier sur le calepinage de "${context.surfaceName}" dans la pièce "${context.roomName}".
Matériau : ${context.materialLabel}. Motif : ${context.patternLabel}.

Voici ${candidates.length} candidats calculés géométriquement, chacun déjà repéré pour ce qu'il a de particulier (moins de découpes, plus simple, plus économique, plus esthétique...) — le calcul des dimensions et ce repérage sont déjà fiables, ne les remets pas en cause :

${list}

Choisis les 2 ou 3 meilleurs candidats parmi ceux-ci (par leur index, en commençant à 0), en variant si possible ce qu'ils apportent (pas 3 fois le même point fort). Pour chacun, donne un titre court (5 mots max) et une explication en une phrase, en français, orientée bon sens de pose (compromis chute/esthétique/simplicité de pose, découpes évitées). Réponds uniquement en JSON avec la forme exacte :
{"picks": [{"candidateIndex": 0, "title": "...", "explanation": "..."}]}`
}

export async function selectCandidatesWithAI(
  apiKey: string,
  candidates: LayoutCandidate[],
  context: CandidateContext,
): Promise<AICandidatePick[]> {
  if (!apiKey.trim()) throw new GroqError('Aucune clé API Groq configurée.')
  if (candidates.length === 0) return []

  const response = await fetch(GROQ_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: GROQ_MODEL,
      messages: [{ role: 'user', content: buildPrompt(candidates, context) }],
      response_format: { type: 'json_object' },
      temperature: 0.4,
    }),
  })

  if (!response.ok) {
    const body = await response.text().catch(() => '')
    throw new GroqError(`Groq a répondu ${response.status} : ${body.slice(0, 200)}`)
  }

  const data = await response.json()
  const content = data.choices?.[0]?.message?.content
  if (typeof content !== 'string') throw new GroqError('Réponse Groq inattendue.')

  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch {
    throw new GroqError('Réponse Groq non-JSON.')
  }

  const picks = (parsed as { picks?: unknown }).picks
  if (!Array.isArray(picks)) throw new GroqError('Réponse Groq sans sélection valide.')

  return picks
    .filter(
      (p): p is AICandidatePick =>
        typeof p === 'object' &&
        p !== null &&
        typeof (p as AICandidatePick).candidateIndex === 'number' &&
        typeof (p as AICandidatePick).title === 'string' &&
        typeof (p as AICandidatePick).explanation === 'string',
    )
    .filter((p) => p.candidateIndex >= 0 && p.candidateIndex < candidates.length)
}
