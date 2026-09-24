import { Flex, Text } from '@chakra-ui/react'
import { Component, type ReactNode } from 'react'

interface Props {
  children: ReactNode
}

interface State {
  hasError: boolean
}

export class Scene3DErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false }

  static getDerivedStateFromError(): State {
    return { hasError: true }
  }

  componentDidCatch(error: unknown) {
    console.error('Scène 3D indisponible :', error)
  }

  render() {
    if (this.state.hasError) {
      return (
        <Flex h="full" align="center" justify="center" p={4} textAlign="center">
          <Text fontSize="sm" color="fg.muted">
            La vue 3D n'a pas pu s'afficher sur cet appareil (WebGL indisponible). Le reste du projet reste
            utilisable normalement.
          </Text>
        </Flex>
      )
    }
    return this.props.children
  }
}
