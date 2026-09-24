import { useEffect } from 'react'
import { AppShell } from '@/components/layout/AppShell'
import { ProjectDetailPage } from '@/features/projects/ProjectDetailPage'
import { ProjectsListPage } from '@/features/projects/ProjectsListPage'
import { useProjectStore } from '@/store/projectStore'
import { Provider } from '@/theme/provider'
import { Toaster } from '@/theme/toaster-ui'

function App() {
  const { activeProject, loadProjects, openProject, closeProject } = useProjectStore()

  useEffect(() => {
    void loadProjects()
  }, [loadProjects])

  return (
    <Provider>
      <AppShell>
        {activeProject ? (
          <ProjectDetailPage onBack={closeProject} />
        ) : (
          <ProjectsListPage onOpen={(id) => void openProject(id)} />
        )}
      </AppShell>
      <Toaster />
    </Provider>
  )
}

export default App
