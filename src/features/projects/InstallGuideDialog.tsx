import { Badge, Box, Button, Checkbox, Dialog, Flex, NativeSelect, Portal, Text, VStack } from '@chakra-ui/react'
import { useState } from 'react'
import type { LayoutResult } from '@/engine/layout'
import { RoomSvg } from '@/features/rooms/RoomSvg'
import { estimateAdhesive, suggestTrowel, TROWEL_OPTIONS } from '@/lib/adhesive'
import { cutFragmentLabels } from '@/lib/cutLabels'
import { formatCm } from '@/lib/units'
import type { Point, Surface } from '@/types/project'

interface InstallGuideDialogProps {
  onOpenChange: (open: boolean) => void
  surface: Surface
  contour: Point[]
  layout: LayoutResult
  completedCuts: string[]
  onToggleCut: (cutKey: string) => void
}

function cutKey(width: number, length: number): string {
  return `${width}x${length}`
}

function StepHeading({ n, title, meta }: { n: number; title: string; meta?: string }) {
  return (
    <Flex align="center" gap={2} justify="space-between" wrap="wrap">
      <Flex align="center" gap={2}>
        <Flex
          align="center"
          justify="center"
          w="1.6rem"
          h="1.6rem"
          borderRadius="full"
          bg="accent.default"
          color="accent.contrast"
          fontSize="sm"
          fontWeight="700"
          flexShrink={0}
        >
          {n}
        </Flex>
        <Text fontWeight="700" color="fg.default" fontFamily="heading">
          {title}
        </Text>
      </Flex>
      {meta && (
        <Text fontSize="xs" color="fg.muted">
          {meta}
        </Text>
      )}
    </Flex>
  )
}

export function InstallGuideDialog({ onOpenChange, surface, contour, layout, completedCuts, onToggleCut }: InstallGuideDialogProps) {
  const totalCuts = layout.cutGroups.reduce((n, g) => n + g.count, 0)
  // les grandes découpes d'abord — plus simples à positionner, servent de repère pour les suivantes
  const orderedCuts = [...layout.cutGroups].sort((a, b) => b.width * b.length - a.width * a.length)
  const doneCount = orderedCuts.filter((g) => completedCuts.includes(cutKey(g.width, g.length))).length

  const isTile = surface.material.type === 'tile'
  const materialWord = isTile ? 'carreau' : 'lame'
  const materialWordPlural = isTile ? 'carreaux' : 'lames'
  const jointWord = isTile ? 'joint' : 'jeu de dilatation'
  const article = isTile ? 'le' : 'la'
  const entierSingular = isTile ? 'entier' : 'entière'
  const entierPlural = isTile ? 'entiers' : 'entières'
  const countedMaterial = (count: number) => `${count} ${count > 1 ? materialWordPlural : materialWord}`
  const countedEntier = (count: number) => `${countedMaterial(count)} ${count > 1 ? entierPlural : entierSingular}`

  const suggestedTrowel = suggestTrowel(surface.material.unitWidth, surface.material.unitLength)
  const [trowelNotch, setTrowelNotch] = useState(suggestedTrowel.notchMm)
  const trowel = TROWEL_OPTIONS.find((t) => t.notchMm === trowelNotch) ?? suggestedTrowel
  const adhesive = estimateAdhesive(layout.usableAreaMm2 / 1_000_000, trowel.kgPerM2)

  return (
    <Dialog.Root open onOpenChange={(d) => onOpenChange(d.open)} size="lg" scrollBehavior="inside">
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content bg="bg.surface" maxH="min(90vh, 48rem)" display="flex" flexDirection="column" overflow="hidden">
            <Dialog.Header flexShrink={0}>
              <Dialog.Title>Passer à la réalisation — {surface.name}</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body overflowY="auto" minH={0}>
              <VStack align="stretch" gap={5}>
                <Box borderRadius="md" overflow="hidden" bg="bg.subtle" maxH="14rem">
                  <RoomSvg contour={contour} layout={layout} materialColor={surface.material.color} cutLabels={cutFragmentLabels(layout)} />
                </Box>
                <Text fontSize="xs" color="fg.muted" mt={-3}>
                  Les numéros sur le plan correspondent aux gabarits de découpe ci-dessous.
                </Text>

                <VStack align="stretch" gap={2}>
                  <StepHeading n={1} title={`Poser les ${materialWordPlural} ${entierPlural}`} />
                  <Text fontSize="sm" color="fg.muted" pl="2.1rem">
                    Commence par poser <strong>les {countedEntier(layout.fullCount)}</strong> (en clair sur le plan
                    ci-dessus), sans rien couper. Suis le point de départ et l'orientation du calepinage
                    choisi — ça garantit que les découpes tombent au bon endroit une fois que tu y arrives. Vérifie
                    l'alignement et le {jointWord} au fur et à mesure, pas seulement à la fin.
                  </Text>
                </VStack>

                <VStack align="stretch" gap={2}>
                  <StepHeading
                    n={2}
                    title={`Préparer les découpes (${totalCuts})`}
                    meta={orderedCuts.length > 0 ? `${doneCount}/${orderedCuts.length} gabarits terminés` : undefined}
                  />
                  <Text fontSize="sm" color="fg.muted" pl="2.1rem" mb={1}>
                    Fais-les dans cet ordre — les plus grandes d'abord, c'est plus simple à positionner et ça te sert
                    de repère pour les suivantes. Coche un gabarit une fois toutes ses pièces découpées.
                  </Text>
                  <VStack align="stretch" gap={2} pl="2.1rem">
                    {orderedCuts.map((g, i) => {
                      const key = cutKey(g.width, g.length)
                      const done = completedCuts.includes(key)
                      return (
                        <Flex
                          key={i}
                          align="center"
                          gap={3}
                          p={2}
                          borderWidth="1px"
                          borderColor={g.belowMinCut ? 'red.200' : 'border.default'}
                          borderRadius="md"
                          bg={done ? 'bg.canvas' : g.belowMinCut ? 'red.50' : 'bg.subtle'}
                          opacity={done ? 0.6 : 1}
                        >
                          <Checkbox.Root checked={done} onCheckedChange={() => onToggleCut(key)} size="sm">
                            <Checkbox.HiddenInput />
                            <Checkbox.Control>
                              <Checkbox.Indicator />
                            </Checkbox.Control>
                          </Checkbox.Root>
                          <Flex
                            align="center"
                            justify="center"
                            w="1.4rem"
                            h="1.4rem"
                            borderRadius="full"
                            borderWidth="1px"
                            borderColor="fg.muted"
                            fontSize="xs"
                            fontWeight="700"
                            color="fg.default"
                            flexShrink={0}
                          >
                            {i + 1}
                          </Flex>
                          <Text fontSize="sm" color="fg.default" flex="1" textDecoration={done ? 'line-through' : undefined}>
                            Découpe {formatCm(g.width)} × {formatCm(g.length)} — {countedMaterial(g.count)} à couper à
                            cette taille
                          </Text>
                          {g.belowMinCut && (
                            <Badge bg="red.100" color="red.700" flexShrink={0}>
                              fine — vérifie avant de couper
                            </Badge>
                          )}
                        </Flex>
                      )
                    })}
                    {orderedCuts.length === 0 && (
                      <Text fontSize="sm" color="fg.muted">
                        Aucune découpe nécessaire — que des pièces entières.
                      </Text>
                    )}
                  </VStack>
                </VStack>

                <VStack align="stretch" gap={2}>
                  <StepHeading n={3} title="Poser les découpes" />
                  <Text fontSize="sm" color="fg.muted" pl="2.1rem">
                    Pour chaque découpe : place {article} {materialWord} {entierSingular} sur son emplacement final, marque au crayon
                    la ligne de coupe (en tenant compte du {jointWord}), puis coupe. Découpe tout le gabarit n°1
                    d'affilée avant de passer au suivant — c'est plus rapide et plus régulier que de recouper à
                    chaque pose.
                  </Text>
                </VStack>

                <VStack align="stretch" gap={2}>
                  <StepHeading n={4} title="Avant de commander" />
                  <Text fontSize="sm" color="fg.muted" pl="2.1rem">
                    Le total à acheter (
                    <Text as="span" fontWeight="600" color="fg.default">
                      {countedMaterial(layout.tilesToBuy)}
                    </Text>
                    ) inclut déjà une marge de chute — pas besoin d'en rajouter. Commande tout en une fois : les
                    teintes peuvent varier légèrement d'un lot à l'autre.
                  </Text>
                  {isTile && (
                    <Flex align="center" gap={3} pl="2.1rem" wrap="wrap" mt={1}>
                      <NativeSelect.Root size="sm" w="14rem">
                        <NativeSelect.Field value={trowelNotch} onChange={(e) => setTrowelNotch(Number(e.target.value))}>
                          {TROWEL_OPTIONS.map((t) => (
                            <option key={t.notchMm} value={t.notchMm}>
                              {t.label}
                            </option>
                          ))}
                        </NativeSelect.Field>
                        <NativeSelect.Indicator />
                      </NativeSelect.Root>
                      <Text fontSize="sm" color="fg.default">
                        ≈{' '}
                        <Text as="span" fontWeight="700" color="accent.emphasized">
                          {adhesive.kgNeeded.toFixed(1)} kg de mortier-colle
                        </Text>{' '}
                        — soit {adhesive.bags} sac{adhesive.bags > 1 ? 's' : ''} de 25 kg
                      </Text>
                    </Flex>
                  )}
                </VStack>
              </VStack>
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
