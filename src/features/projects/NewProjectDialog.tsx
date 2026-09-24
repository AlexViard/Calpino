import { Button, Dialog, Field, Input, Portal } from '@chakra-ui/react'
import { useState } from 'react'

interface NewProjectDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreate: (name: string) => void
}

export function NewProjectDialog({ open, onOpenChange, onCreate }: NewProjectDialogProps) {
  const [name, setName] = useState('')

  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    onCreate(trimmed)
    setName('')
    onOpenChange(false)
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(details) => {
        onOpenChange(details.open)
        if (!details.open) setName('')
      }}
      initialFocusEl={() => document.getElementById('new-project-name')}
    >
      <Portal>
        <Dialog.Backdrop />
        <Dialog.Positioner>
          <Dialog.Content bg="bg.surface">
            <Dialog.Header>
              <Dialog.Title>Nouveau projet</Dialog.Title>
            </Dialog.Header>
            <Dialog.Body>
              <Field.Root>
                <Field.Label>Nom du projet</Field.Label>
                <Input
                  id="new-project-name"
                  placeholder="Ex. Salle de bain rue des Lilas"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') submit()
                  }}
                />
              </Field.Root>
            </Dialog.Body>
            <Dialog.Footer gap={2}>
              <Dialog.ActionTrigger asChild>
                <Button variant="ghost">Annuler</Button>
              </Dialog.ActionTrigger>
              <Button
                bg="accent.default"
                color="accent.contrast"
                _hover={{ bg: 'accent.emphasized' }}
                onClick={submit}
                disabled={!name.trim()}
              >
                Créer
              </Button>
            </Dialog.Footer>
          </Dialog.Content>
        </Dialog.Positioner>
      </Portal>
    </Dialog.Root>
  )
}
