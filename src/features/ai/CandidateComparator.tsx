import { Badge, Box, Button, Dialog, Portal, SimpleGrid, Spinner, Text, VStack } from '@chakra-ui/react'
import { useEffect, useState } from 'react'
import { generateCandidates, type LayoutCandidate } from '@/engine/candidates'
import { getSurfaceContour, getSurfaceObstacles } from '@/engine/surfaceLayout'
import { GroqError, selectCandidatesWithAI, type AICandidatePick } from '@/lib/groqClient'
import { RoomSvg } from '@/features/rooms/RoomSvg'
import { useGroqSettingsStore } from '@/store/groqSettingsStore'
import type { PatternSpec, Room, Surface } from '@/types/project'

const materialLabel = (surface: Surface) => (surface.material.type === 'tile' ? 'Carrelage' : 'Parquet / stratifié')
const patternLabel = (surface: Surface) =>
  ({ straight: 'Droit', brick: 'Quinconce', diagonal: 'Diagonal' })[surface.pattern.pattern]

interface CandidateComparatorProps {
  onOpenChange: (open: boolean) => void
  surface: Surface
  room: Room
  onApply: (patch: Partial<PatternSpec>) => void
}

/** Monté uniquement quand le dialogue est ouvert : les candidats et l'appel IA
 * se calculent une fois au montage, sans effet de resynchronisation. */
export function CandidateComparator({ onOpenChange, surface, room, onApply }: CandidateComparatorProps) {
  const apiKey = useGroqSettingsStore((s) => s.apiKey)
  const contour = getSurfaceContour(surface, room)

  const [candidates] = useState<LayoutCandidate[]>(() =>
    contour ? generateCandidates(contour, getSurfaceObstacles(surface, room), surface.material, surface.pattern) : [],
  )
  const [picks, setPicks] = useState<AICandidatePick[]>([])
  const [aiState, setAiState] = useState<'idle' | 'loading' | 'error' | 'done'>(apiKey && candidates.length > 0 ? 'loading' : 'idle')
  const [aiError, setAiError] = useState('')

  useEffect(() => {
    if (!apiKey || candidates.length === 0) return
    let cancelled = false
    selectCandidatesWithAI(apiKey, candidates, {
      roomName: room.name,
      surfaceName: surface.name,
      materialLabel: materialLabel(surface),
      patternLabel: patternLabel(surface),
    })
      .then((result) => {
        if (cancelled) return
        setPicks(result)
        setAiState('done')
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setAiError(err instanceof GroqError ? err.message : "Erreur inattendue lors de l'appel à Groq.")
        setAiState('error')
      })
    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!contour) return null

  return (
    <Dialog.Root open onOpenChange={(d) => onOpenChange(d.open)} size="cover" scrollBehavior="inside">
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content bg="bg.surface" maxW="70rem" maxH="min(90vh, 56rem)" display="flex" flexDirection="column" overflow="hidden">
            <Dialog.Header flexShrink={0}>
              <Dialog.Title>Comparer des calepinages — {surface.name}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body overflowY="auto" minH={0}>
              {!apiKey && (
                <Text fontSize="sm" color="fg.muted" mb={4}>
                  Classement géométrique uniquement (nombre de découpes, chute). Configure une clé API Groq (icône ✨
                  en haut de l'écran) pour obtenir une explication argumentée de chaque proposition.
                </Text>
              )}
              {aiState === 'loading' && (
                <Text fontSize="sm" color="fg.muted" mb={4}>
                  <Spinner size="xs" mr={2} />
                  L'IA analyse les candidats...
                </Text>
              )}
              {aiState === 'error' && (
                <Text fontSize="sm" color="red.500" mb={4}>
                  {aiError} — affichage du classement géométrique seul.
                </Text>
              )}

              <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={4}>
                {candidates.map((candidate, i) => {
                  const pick = picks.find((p) => p.candidateIndex === i)
                  const totalCuts = candidate.result.cutGroups.reduce((n, g) => n + g.count, 0)
                  return (
                    <VStack key={i} align="stretch" gap={2} borderWidth="1px" borderColor="border.default" borderRadius="md" p={3}>
                      <Box borderRadius="md" overflow="hidden" bg="bg.subtle">
                        <RoomSvg contour={contour} layout={candidate.result} materialColor={surface.material.color} />
                      </Box>
                      <Text fontWeight="600" color="fg.default" fontFamily="heading">
                        {pick?.title ?? `Candidat ${i + 1}`}
                      </Text>
                      {pick && (
                        <Text fontSize="sm" color="fg.muted">
                          {pick.explanation}
                        </Text>
                      )}
                      <Box>
                        {candidate.tags.map((tag) => (
                          <Badge key={tag} bg={tag === 'Recommandé' ? 'accent.default' : 'accent.subtle'} color={tag === 'Recommandé' ? 'accent.contrast' : 'accent.emphasized'} mr={1} mb={1}>
                            {tag}
                          </Badge>
                        ))}
                        <Badge bg="bg.subtle" color="fg.muted" mr={1} mb={1}>
                          {candidate.result.fullCount} entiers
                        </Badge>
                        <Badge bg="bg.subtle" color="fg.muted" mr={1} mb={1}>
                          {totalCuts} découpes
                        </Badge>
                        {candidate.result.minCutViolationCount > 0 && (
                          <Badge bg="red.100" color="red.700" mb={1}>
                            {candidate.result.minCutViolationCount} sous le seuil mini
                          </Badge>
                        )}
                      </Box>
                      <Button
                        size="sm"
                        bg="accent.default"
                        color="accent.contrast"
                        _hover={{ bg: 'accent.emphasized' }}
                        onClick={() => {
                          onApply({ startPoint: candidate.pattern.startPoint, orientationDeg: candidate.pattern.orientationDeg })
                          onOpenChange(false)
                        }}
                      >
                        Utiliser ce calepinage
                      </Button>
                    </VStack>
                  )
                })}
              </SimpleGrid>
            </Dialog.Body>
            <Dialog.Footer flexShrink={0}>
              <Dialog.ActionTrigger asChild>
                <Button variant="ghost">Fermer</Button>
              </Dialog.ActionTrigger>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
