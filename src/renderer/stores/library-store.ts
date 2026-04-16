import { create } from 'zustand'

export interface Author {
  id: string
  given_name: string
  family_name: string
  suffix?: string
  position: number
}

export interface Paper {
  id: string
  file_path: string
  file_hash: string
  file_size: number
  page_count?: number
  title?: string
  abstract?: string
  doi?: string
  journal?: string
  volume?: string
  issue?: string
  pages?: string
  publisher?: string
  publication_date?: string
  url?: string
  summary?: string
  ai_category?: string
  ai_keywords?: string
  notes?: string
  rating?: number
  read_status: 'unread' | 'reading' | 'read' | 'reviewed'
  favorite: number
  date_added: string
  date_modified: string
  source_type?: string
  edition?: string
  editors?: string
  book_title?: string
  conference_name?: string
  institution?: string
  access_date?: string
  ai_key_findings?: string
  ai_methodology?: string
  ai_limitations?: string
  authors?: Author[]
}

export interface Collection {
  id: string
  name: string
  description?: string
  color?: string
  parent_id?: string
  sort_order: number
  paper_count?: number
}

export interface Tag {
  id: string
  name: string
  color?: string
  paper_count?: number
}

interface LibraryState {
  papers: Paper[]
  collections: Collection[]
  tags: Tag[]
  selectedPaperId: string | null
  activeCollectionId: string | null
  activeFilter: 'all' | 'favorites' | 'unread' | 'reading' | 'read'
  searchQuery: string
  isImporting: boolean
  importProgress: { file: string; step: string }[]
  sortField: string
  sortDirection: 'asc' | 'desc'

  loadPapers: (projectId?: string) => Promise<void>
  loadCollections: () => Promise<void>
  loadTags: () => Promise<void>
  selectPaper: (id: string | null) => void
  setActiveCollection: (id: string | null) => void
  setActiveFilter: (filter: 'all' | 'favorites' | 'unread' | 'reading' | 'read') => void
  setSearchQuery: (query: string) => void
  importPdfs: () => Promise<void>
  importFiles: (paths: string[]) => Promise<void>
  deletePapers: (ids: string[]) => Promise<void>
  updatePaper: (id: string, data: Partial<Paper>) => Promise<void>
  setSort: (field: string, direction: 'asc' | 'desc') => void
  selectedPaperIds: string[]
  toggleSelectPaper: (id: string) => void
  selectAllPapers: () => void
  clearSelection: () => void
  setSelectedPaperIds: (ids: string[]) => void
}

export const useLibraryStore = create<LibraryState>((set, get) => ({
  papers: [],
  collections: [],
  tags: [],
  selectedPaperId: null,
  activeCollectionId: null,
  activeFilter: 'all',
  searchQuery: '',
  isImporting: false,
  importProgress: [],
  sortField: 'date_added',
  sortDirection: 'desc',
  selectedPaperIds: [],

  loadPapers: async (projectId?: string) => {
    const state = get()

    // If a project is active, load project-scoped papers
    if (projectId) {
      const papers = (await window.api.projects.getPapers(projectId)) as Paper[]
      set({ papers })
      return
    }

    let filter: Record<string, unknown> = {}

    if (state.activeCollectionId) {
      filter.collection_id = state.activeCollectionId
    }
    if (state.activeFilter === 'favorites') {
      filter.favorite = true
    } else if (state.activeFilter !== 'all') {
      filter.read_status = state.activeFilter
    }

    let papers: Paper[]
    if (state.searchQuery.trim()) {
      papers = (await window.api.papers.search(state.searchQuery)) as Paper[]
    } else {
      papers = (await window.api.papers.getAll(filter)) as Paper[]
    }

    set({ papers })
  },

  loadCollections: async () => {
    const collections = (await window.api.collections.getAll()) as Collection[]
    set({ collections })
  },

  loadTags: async () => {
    const tags = (await window.api.tags.getAll()) as Tag[]
    set({ tags })
  },

  selectPaper: (id) => set({ selectedPaperId: id }),

  setActiveCollection: (id) => {
    set({ activeCollectionId: id, activeFilter: 'all' })
    get().loadPapers()
  },

  setActiveFilter: (filter) => {
    set({ activeFilter: filter, activeCollectionId: null })
    get().loadPapers()
  },

  setSearchQuery: (query) => {
    set({ searchQuery: query })
    get().loadPapers()
  },

  importPdfs: async () => {
    set({ isImporting: true, importProgress: [] })
    window.api.on.importProgress((progress: unknown) => {
      const p = progress as { file: string; step: string }
      set((state) => ({
        importProgress: [...state.importProgress, p]
      }))
    })
    await window.api.papers.import()
    set({ isImporting: false })
    get().loadPapers()
    get().loadCollections()
  },

  importFiles: async (paths) => {
    set({ isImporting: true, importProgress: [] })
    window.api.on.importProgress((progress: unknown) => {
      const p = progress as { file: string; step: string }
      set((state) => ({
        importProgress: [...state.importProgress, p]
      }))
    })
    await window.api.papers.importFiles(paths)
    set({ isImporting: false })
    get().loadPapers()
    get().loadCollections()
  },

  deletePapers: async (ids) => {
    await window.api.papers.delete(ids)
    set((state) => ({
      papers: state.papers.filter((p) => !ids.includes(p.id)),
      selectedPaperId:
        state.selectedPaperId && ids.includes(state.selectedPaperId) ? null : state.selectedPaperId
    }))
  },

  updatePaper: async (id, data) => {
    await window.api.papers.update(id, data)
    get().loadPapers()
  },

  setSort: (field, direction) => {
    set({ sortField: field, sortDirection: direction })
  },

  toggleSelectPaper: (id) => {
    set((state) => {
      const idx = state.selectedPaperIds.indexOf(id)
      if (idx >= 0) {
        return { selectedPaperIds: state.selectedPaperIds.filter(i => i !== id) }
      }
      return { selectedPaperIds: [...state.selectedPaperIds, id] }
    })
  },

  selectAllPapers: () => {
    set((state) => ({ selectedPaperIds: state.papers.map(p => p.id) }))
  },

  clearSelection: () => set({ selectedPaperIds: [] }),

  setSelectedPaperIds: (ids) => set({ selectedPaperIds: ids })
}))
