import { Button, Dialog, Field, Input, Portal, Text } from '@chakra-ui/react'
import { useState } from 'react'
import { useGroqSettingsStore } from '@/store/groqSettingsStore'

interface GroqSettingsDialogProps {
  onOpenChange: (open: boolean) => void
}

/** Monté uniquement quand le dialogue est ouvert, pour que `draft` parte toujours de la clé actuelle sans effet de resynchronisation. */
export function GroqSettingsDialog({ onOpenChange }: GroqSettingsDialogProps) {
  const { apiKey, setApiKey, clearApiKey } = useGroqSettingsStore()
  const [draft, setDraft] = useState(apiKey)

  return (
    <Dialog.Root open onOpenChange={(d) => onOpenChange(d.open)}>
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content bg="bg.surface">
            <Dialog.Header>
              <Dialog.Title>Clé API Groq</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Text fontSize="sm" color="fg.muted" mb={3}>
                Utilisée uniquement pour générer des propositions de calepinage argumentées. Stockée sur cet appareil
                uniquement (localStorage), jamais envoyée ailleurs qu'à l'API Groq.
              </Text>
              <Field.Root>
                <Field.Label>Clé API</Field.Label>
                <Input type="password" placeholder="gsk_..." value={draft} onChange={(e) => setDraft(e.target.value)} />
              </Field.Root>
            </Dialog.Body>
            <Dialog.Footer gap={2}>
              {apiKey && (
                <Button
                  variant="ghost"
                  color="red.500"
                  mr="auto"
                  onClick={() => {
                    clearApiKey()
                    setDraft('')
                  }}
                >
                  Retirer la clé
                </Button>
              )}
              <Dialog.ActionTrigger asChild>
                <Button variant="ghost">Annuler</Button>
              </Dialog.ActionTrigger>
              <Button
                bg="accent.default"
                color="accent.contrast"
                _hover={{ bg: 'accent.emphasized' }}
                onClick={() => {
                  setApiKey(draft.trim())
                  onOpenChange(false)
                }}
              >
                Enregistrer
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
