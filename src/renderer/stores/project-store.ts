import { create } from 'zustand'

export interface Project {
  id: string
  name: string
  description?: string
  course?: string
  due_date?: string
  template_name?: string
  research_focus?: string
  project_notes?: string
  is_archived: number
  sort_order: number
  date_created: string
  date_modified: string
  paper_count?: number
}

export interface ProjectTemplate {
  id: string
  name: string
  description?: string
  default_columns: string
  default_tags: string
}

type ViewMode = 'library' | 'matrix' | 'dashboard' | 'analysis'

interface ProjectState {
  projects: Project[]
  templates: ProjectTemplate[]
  activeProjectId: string | null
  viewMode: ViewMode

  loadProjects: () => Promise<void>
  loadTemplates: () => Promise<void>
  setActiveProject: (id: string | null) => void
  setViewMode: (mode: ViewMode) => void
  setDashboardView: () => void
  createProject: (data: {
    name: string
    description?: string
    course?: string
    due_date?: string
    template_name?: string
    research_focus?: string
  }) => Promise<Project>
  updateProject: (id: string, data: Partial<Project>) => Promise<void>
  deleteProject: (id: string) => Promise<void>
  archiveProject: (id: string) => Promise<void>
  unarchiveProject: (id: string) => Promise<void>
  addPapersToProject: (projectId: string, paperIds: string[]) => Promise<void>
  removePapersFromProject: (projectId: string, paperIds: string[]) => Promise<void>
  updateProjectNotes: (projectId: string, notes: string) => Promise<void>
}

export const useProjectStore = create<ProjectState>((set, get) => ({
  projects: [],
  templates: [],
  activeProjectId: null,
  viewMode: 'library',

  loadProjects: async () => {
    const projects = (await window.api.projects.getAll(true)) as Project[]
    set({ projects })
  },

  loadTemplates: async () => {
    const templates = (await window.api.templates.getAll()) as ProjectTemplate[]
    set({ templates })
  },

  setActiveProject: (id) => {
    set({ activeProjectId: id, viewMode: 'library' })
  },

  setViewMode: (mode) => {
    set({ viewMode: mode })
  },

  setDashboardView: () => {
    set({ activeProjectId: null, viewMode: 'dashboard' })
  },

  createProject: async (data) => {
    const project = (await window.api.projects.create(data)) as Project

    // If a template was selected, initialize default matrix columns
    if (data.template_name) {
      const templates = get().templates
      const tpl = templates.find(t => t.name === data.template_name)
      if (tpl) {
        try {
          const cols = JSON.parse(tpl.default_columns) as string[]
          if (cols.length > 0) {
            await window.api.matrix.initColumns(project.id, cols)
          }
        } catch { /* ignore parse errors */ }
      }
    }

    await get().loadProjects()
    return project
  },

  updateProject: async (id, data) => {
    await window.api.projects.update(id, data)
    await get().loadProjects()
  },

  deleteProject: async (id) => {
    await window.api.projects.delete(id)
    if (get().activeProjectId === id) {
      set({ activeProjectId: null, viewMode: 'library' })
    }
    await get().loadProjects()
  },

  archiveProject: async (id) => {
    await window.api.projects.archive(id)
    if (get().activeProjectId === id) {
      set({ activeProjectId: null, viewMode: 'library' })
    }
    await get().loadProjects()
  },

  unarchiveProject: async (id) => {
    await window.api.projects.unarchive(id)
    await get().loadProjects()
  },

  addPapersToProject: async (projectId, paperIds) => {
    await window.api.projects.addPapers(projectId, paperIds)
    await get().loadProjects()
  },

  removePapersFromProject: async (projectId, paperIds) => {
    await window.api.projects.removePapers(projectId, paperIds)
    await get().loadProjects()
  },

  updateProjectNotes: async (projectId, notes) => {
    await window.api.projects.updateNotes(projectId, notes)
  }
}))
