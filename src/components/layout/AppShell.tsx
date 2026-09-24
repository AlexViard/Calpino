import { Box, Flex, Heading, IconButton, Text } from '@chakra-ui/react'
import { useState, type ReactNode } from 'react'
import { LogoMark } from '@/components/brand/Logo'
import { GroqSettingsDialog } from '@/features/ai/GroqSettingsDialog'
import { useGroqSettingsStore } from '@/store/groqSettingsStore'
import { ColorModeButton } from '@/theme/color-mode'

function SparkleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M18 6l-2.5 2.5M8.5 15.5 6 18" />
    </svg>
  )
}

export function AppShell({ children }: { children: ReactNode }) {
  const [groqOpen, setGroqOpen] = useState(false)
  const hasGroqKey = useGroqSettingsStore((s) => Boolean(s.apiKey))

  return (
    <Flex direction="column" minH="100dvh" bg="bg.canvas">
      <Flex
        as="header"
        align="center"
        justify="space-between"
        px={{ base: 4, md: 8 }}
        py={4}
        borderBottomWidth="1px"
        borderColor="border.default"
        bg="bg.surface"
      >
        <Flex align="center" gap={3}>
          <LogoMark />
          <Box>
            <Heading as="h1" size="md" color="fg.default" letterSpacing="-0.01em">
              Calpino
            </Heading>
            <Text fontSize="xs" color="fg.muted" mt="-2px">
              Plan de pose carrelage &amp; parquet
            </Text>
          </Box>
        </Flex>
        <Flex gap={1} align="center">
          <IconButton
            aria-label="Clé API Groq"
            variant="ghost"
            size="sm"
            color={hasGroqKey ? 'accent.default' : 'fg.muted'}
            onClick={() => setGroqOpen(true)}
          >
            <SparkleIcon />
          </IconButton>
          <ColorModeButton />
        </Flex>
      </Flex>
      <Box as="main" flex="1">
        {children}
      </Box>
      {groqOpen && <GroqSettingsDialog onOpenChange={setGroqOpen} />}
    </Flex>
  )
}
