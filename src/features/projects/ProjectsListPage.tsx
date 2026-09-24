import {
  Badge,
  Button,
  Card,
  Container,
  EmptyState,
  Flex,
  Heading,
  IconButton,
  Menu,
  Portal,
  SimpleGrid,
  Text,
  VStack,
} from '@chakra-ui/react'
import { useRef, useState } from 'react'
import { LogoMark } from '@/components/brand/Logo'
import { ConfirmDialog } from '@/components/form/ConfirmDialog'
import { formatCm } from '@/lib/units'
import { useProjectStore } from '@/store/projectStore'
import { toaster } from '@/theme/toaster'
import { NewProjectDialog } from './NewProjectDialog'

function MoreIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
      <circle cx="12" cy="5" r="1.8" />
      <circle cx="12" cy="12" r="1.8" />
      <circle cx="12" cy="19" r="1.8" />
    </svg>
  )
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function ProjectsListPage({ onOpen }: { onOpen: (id: string) => void }) {
  const { projects, isLoading, createProject, duplicateProject, deleteProject, importProject } = useProjectStore()
  const [newProjectOpen, setNewProjectOpen] = useState(false)
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null)
  const importInputRef = useRef<HTMLInputElement>(null)

  const handleCreate = async (name: string) => {
    // createProject already opens the project in memory — no need to re-fetch
    // it from Dexie via onOpen, which could race a fresh edit with a stale read.
    await createProject(name)
  }

  const handleImportFile = async (file: File) => {
    try {
      const project = await importProject(file)
      toaster.create({ type: 'success', title: 'Projet importé', description: project.name })
    } catch {
      toaster.create({ type: 'error', title: "Échec de l'import", description: 'Le fichier JSON est invalide.' })
    }
  }

  return (
    <Container maxW="4xl" py={{ base: 10, md: 16 }}>
      <input
        ref={importInputRef}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) void handleImportFile(file)
          e.target.value = ''
        }}
      />

      {!isLoading && projects.length === 0 ? (
        <EmptyState.Root size="lg">
          <EmptyState.Content>
            <EmptyState.Indicator>
              <LogoMark size={56} />
            </EmptyState.Indicator>
            <VStack textAlign="center" gap={1}>
              <EmptyState.Title>Aucun projet pour l'instant</EmptyState.Title>
              <EmptyState.Description maxW="sm">
                Crée un projet pour modéliser une pièce et générer son plan de pose : quantités, découpes et rendu
                3D.
              </EmptyState.Description>
            </VStack>
            <Flex gap={3}>
              <Button
                bg="accent.default"
                color="accent.contrast"
                _hover={{ bg: 'accent.emphasized' }}
                onClick={() => setNewProjectOpen(true)}
              >
                Nouveau projet
              </Button>
              <Button variant="outline" onClick={() => importInputRef.current?.click()}>
                Importer un JSON
              </Button>
            </Flex>
          </EmptyState.Content>
        </EmptyState.Root>
      ) : (
        <VStack align="stretch" gap={6}>
          <Flex justify="space-between" align="center" wrap="wrap" gap={3}>
            <Heading size="lg" color="fg.default">
              Vos projets
            </Heading>
            <Flex gap={3}>
              <Button variant="outline" onClick={() => importInputRef.current?.click()}>
                Importer un JSON
              </Button>
              <Button
                bg="accent.default"
                color="accent.contrast"
                _hover={{ bg: 'accent.emphasized' }}
                onClick={() => setNewProjectOpen(true)}
              >
                Nouveau projet
              </Button>
            </Flex>
          </Flex>

          <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
            {projects.map((project) => (
              <Card.Root
                key={project.id}
                bg="bg.surface"
                borderWidth="1px"
                borderColor="border.default"
                cursor="pointer"
                transition="border-color 0.15s, transform 0.15s"
                _hover={{ borderColor: 'accent.default', transform: 'translateY(-2px)' }}
                onClick={() => onOpen(project.id)}
              >
                <Card.Body>
                  <Flex justify="space-between" align="start">
                    <Card.Title color="fg.default">{project.name}</Card.Title>
                    <Menu.Root
                      onSelect={(details) => {
                        if (details.value === 'duplicate') void duplicateProject(project.id)
                        if (details.value === 'delete') setPendingDeleteId(project.id)
                      }}
                    >
                      <Menu.Trigger asChild>
                        <IconButton
                          aria-label="Actions du projet"
                          variant="ghost"
                          size="xs"
                          color="fg.muted"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MoreIcon />
                        </IconButton>
                      </Menu.Trigger>
                      <Portal>
                        <Menu.Positioner>
                          <Menu.Content bg="bg.surface" onClick={(e) => e.stopPropagation()}>
                            <Menu.Item value="duplicate">Dupliquer</Menu.Item>
                            <Menu.Item value="delete" color="red.500">
                              Supprimer
                            </Menu.Item>
                          </Menu.Content>
                        </Menu.Positioner>
                      </Portal>
                    </Menu.Root>
                  </Flex>
                  <Text color="fg.muted" fontSize="sm" mt={1}>
                    {formatCm(project.width)} × {formatCm(project.length)}
                  </Text>
                  <Badge mt={3} variant="subtle" bg="bg.subtle" color="fg.muted">
                    Modifié le {formatDate(project.updatedAt)}
                  </Badge>
                </Card.Body>
              </Card.Root>
            ))}
          </SimpleGrid>
        </VStack>
      )}

      <NewProjectDialog open={newProjectOpen} onOpenChange={setNewProjectOpen} onCreate={handleCreate} />
      <ConfirmDialog
        open={pendingDeleteId !== null}
        onOpenChange={(open) => !open && setPendingDeleteId(null)}
        title="Supprimer ce projet ?"
        description="Cette action est définitive. Le projet et son plan de pose seront supprimés de cet appareil."
        confirmLabel="Supprimer"
        onConfirm={() => {
          if (pendingDeleteId) void deleteProject(pendingDeleteId)
        }}
      />
    </Container>
  )
}
