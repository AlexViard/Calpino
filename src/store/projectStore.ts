import { create } from 'zustand'
import { immer } from 'zustand/middleware/immer'
import { db } from '@/db/db'
import { debounce } from '@/lib/debounce'
import { rectangleContour, rectangleSize } from '@/lib/geometry'
import { slugify } from '@/lib/slug'
import {
  createDefaultProject,
  createDefaultSurface,
  isProject,
  type Obstacle,
  type Opening,
  type Point,
  type Project,
  type Surface,
  type SurfaceType,
} from '@/types/project'

export interface ProjectSummary {
  id: string
  name: string
  updatedAt: string
  width: number
  length: number
}

function toSummary(project: Project): ProjectSummary {
  const { width, length } = rectangleSize(project.room.contour)
  return { id: project.id, name: project.name, updatedAt: project.updatedAt, width, length }
}

const persistActiveProject = debounce((project: Project) => {
  void db.projects.put(project)
}, 400)

interface ProjectStoreState {
  projects: ProjectSummary[]
  activeProject: Project | null
  isLoading: boolean

  loadProjects: () => Promise<void>
  createProject: (name: string) => Promise<string>
  openProject: (id: string) => Promise<void>
  closeProject: () => void
  renameActiveProject: (name: string) => void
  updateRoom: (patch: { name?: string; width?: number; length?: number; ceilingHeight?: number }) => void
  setRoomContour: (contour: Point[]) => void
  toggleOpenSegment: (index: number) => void
  addOpening: (opening: Omit<Opening, 'id'>) => void
  updateOpening: (id: string, patch: Partial<Omit<Opening, 'id'>>) => void
  removeOpening: (id: string) => void
  addObstacle: (obstacle: Omit<Obstacle, 'id'>) => void
  updateObstacle: (id: string, patch: Partial<Omit<Obstacle, 'id'>>) => void
  removeObstacle: (id: string) => void
  addSurface: (type: SurfaceType) => void
  updateSurface: (id: string, patch: Partial<Omit<Surface, 'id' | 'roomId' | 'type'>>) => void
  removeSurface: (id: string) => void
  toggleCutCompleted: (surfaceId: string, cutKey: string) => void
  duplicateProject: (id: string) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  exportProject: (id: string) => Promise<void>
  importProject: (file: File) => Promise<Project>
}

export const useProjectStore = create<ProjectStoreState>()(
  immer((set, get) => ({
    projects: [],
    activeProject: null,
    isLoading: false,

    loadProjects: async () => {
      set((s) => {
        s.isLoading = true
      })
      const all = await db.projects.orderBy('updatedAt').reverse().toArray()
      set((s) => {
        s.projects = all.map(toSummary)
        s.isLoading = false
      })
    },

    createProject: async (name) => {
      const project = createDefaultProject(name)
      await db.projects.put(project)
      set((s) => {
        s.projects.unshift(toSummary(project))
        s.activeProject = project
      })
      return project.id
    },

    openProject: async (id) => {
      const project = await db.projects.get(id)
      if (project) {
        set((s) => {
          s.activeProject = project
        })
      }
    },

    closeProject: () => {
      const project = get().activeProject
      if (project) void db.projects.put(project)
      set((s) => {
        if (s.activeProject) {
          const summary = toSummary(s.activeProject)
          const idx = s.projects.findIndex((p) => p.id === summary.id)
          if (idx >= 0) s.projects[idx] = summary
          else s.projects.unshift(summary)
        }
        s.activeProject = null
      })
    },

    renameActiveProject: (name) => {
      set((s) => {
        if (!s.activeProject) return
        s.activeProject.name = name
        s.activeProject.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    updateRoom: (patch) => {
      set((s) => {
        const room = s.activeProject?.room
        if (!room) return
        if (patch.name !== undefined) room.name = patch.name
        if (patch.ceilingHeight !== undefined) room.ceilingHeight = patch.ceilingHeight
        if (patch.width !== undefined || patch.length !== undefined) {
          const current = rectangleSize(room.contour)
          room.contour = rectangleContour(patch.width ?? current.width, patch.length ?? current.length)
        }
        s.activeProject!.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    setRoomContour: (contour) => {
      set((s) => {
        const room = s.activeProject?.room
        if (!room) return
        room.contour = contour
        room.openSegments = (room.openSegments ?? []).filter((i) => i < contour.length)
        s.activeProject!.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    toggleOpenSegment: (index) => {
      set((s) => {
        const room = s.activeProject?.room
        if (!room) return
        const current = room.openSegments ?? []
        room.openSegments = current.includes(index) ? current.filter((i) => i !== index) : [...current, index]
        s.activeProject!.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    addOpening: (opening) => {
      set((s) => {
        if (!s.activeProject) return
        s.activeProject.room.openings.push({ ...opening, id: crypto.randomUUID() })
        s.activeProject.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    updateOpening: (id, patch) => {
      set((s) => {
        const opening = s.activeProject?.room.openings.find((o) => o.id === id)
        if (!opening) return
        Object.assign(opening, patch)
        s.activeProject!.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    removeOpening: (id) => {
      set((s) => {
        if (!s.activeProject) return
        s.activeProject.room.openings = s.activeProject.room.openings.filter((o) => o.id !== id)
        s.activeProject.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    addObstacle: (obstacle) => {
      set((s) => {
        if (!s.activeProject) return
        s.activeProject.room.obstacles.push({ ...obstacle, id: crypto.randomUUID() })
        s.activeProject.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    updateObstacle: (id, patch) => {
      set((s) => {
        const obstacle = s.activeProject?.room.obstacles.find((o) => o.id === id)
        if (!obstacle) return
        Object.assign(obstacle, patch)
        s.activeProject!.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    removeObstacle: (id) => {
      set((s) => {
        if (!s.activeProject) return
        s.activeProject.room.obstacles = s.activeProject.room.obstacles.filter((o) => o.id !== id)
        s.activeProject.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    addSurface: (type) => {
      set((s) => {
        if (!s.activeProject) return
        s.activeProject.surfaces.push(createDefaultSurface(type, s.activeProject.room))
        s.activeProject.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    updateSurface: (id, patch) => {
      set((s) => {
        const surface = s.activeProject?.surfaces.find((sf) => sf.id === id)
        if (!surface) return
        Object.assign(surface, patch)
        s.activeProject!.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    removeSurface: (id) => {
      set((s) => {
        if (!s.activeProject) return
        s.activeProject.surfaces = s.activeProject.surfaces.filter((sf) => sf.id !== id)
        s.activeProject.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    toggleCutCompleted: (surfaceId, cutKey) => {
      set((s) => {
        const surface = s.activeProject?.surfaces.find((sf) => sf.id === surfaceId)
        if (!surface) return
        const current = surface.completedCuts ?? []
        surface.completedCuts = current.includes(cutKey) ? current.filter((k) => k !== cutKey) : [...current, cutKey]
        s.activeProject!.updatedAt = new Date().toISOString()
      })
      const project = get().activeProject
      if (project) persistActiveProject(project)
    },

    duplicateProject: async (id) => {
      const original = await db.projects.get(id)
      if (!original) return
      const now = new Date().toISOString()
      const copy: Project = { ...original, id: crypto.randomUUID(), name: `${original.name} (copie)`, createdAt: now, updatedAt: now }
      await db.projects.put(copy)
      await get().loadProjects()
    },

    deleteProject: async (id) => {
      await db.projects.delete(id)
      set((s) => {
        s.projects = s.projects.filter((p) => p.id !== id)
        if (s.activeProject?.id === id) s.activeProject = null
      })
    },

    exportProject: async (id) => {
      const project = get().activeProject?.id === id ? get().activeProject : await db.projects.get(id)
      if (!project) return
      const blob = new Blob([JSON.stringify(project, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${slugify(project.name)}.calpino.json`
      link.click()
      URL.revokeObjectURL(url)
    },

    importProject: async (file) => {
      const text = await file.text()
      const data: unknown = JSON.parse(text)
      if (!isProject(data)) throw new Error('Fichier de projet invalide.')
      const now = new Date().toISOString()
      const project: Project = { ...data, id: crypto.randomUUID(), createdAt: now, updatedAt: now }
      await db.projects.put(project)
      await get().loadProjects()
      return project
    },
  })),
)
