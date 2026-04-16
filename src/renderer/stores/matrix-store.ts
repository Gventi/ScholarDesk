import { create } from 'zustand'

export interface MatrixColumn {
  id: string
  project_id: string
  name: string
  column_type: string
  description?: string
  ai_extraction_prompt?: string
  options?: string
  sort_order: number
  is_default: number
}

export interface MatrixCell {
  id: string
  project_id: string
  paper_id: string
  column_id: string
  value?: string
  source_quote?: string
  source_page?: number
  color?: string
}

export interface MatrixRow {
  paper_id: string
  paper_title: string
  paper_authors: string
  paper_year: string
  cells: Record<string, MatrixCell>
}

export interface CompletionStats {
  totalCells: number
  filledCells: number
  byColumn: Record<string, { total: number; filled: number }>
  byPaper: Record<string, { total: number; filled: number }>
}

interface MatrixState {
  columns: MatrixColumn[]
  rows: MatrixRow[]
  stats: CompletionStats | null
  editingCell: { paperId: string; columnId: string } | null
  aiFillingColumn: string | null
  batchProgress: { done: number; total: number } | null
  isLoading: boolean

  loadMatrix: (projectId: string) => Promise<void>
  loadStats: (projectId: string) => Promise<void>
  createColumn: (projectId: string, data: {
    name: string; column_type?: string; description?: string;
    ai_extraction_prompt?: string; options?: string
  }) => Promise<void>
  updateColumn: (id: string, data: Partial<MatrixColumn>) => Promise<void>
  deleteColumn: (projectId: string, id: string) => Promise<void>
  reorderColumns: (projectId: string, columnIds: string[]) => Promise<void>
  upsertCell: (projectId: string, paperId: string, columnId: string, data: {
    value?: string; source_quote?: string; source_page?: number; color?: string
  }) => Promise<void>
  setEditingCell: (cell: { paperId: string; columnId: string } | null) => void
  aiExtractCell: (projectId: string, paperId: string, columnId: string) => Promise<void>
  startBatchFill: (projectId: string, columnId: string) => Promise<void>
  cancelBatchFill: (projectId: string, columnId: string) => Promise<void>
  applyBatchProgress: (columnId: string, done: number, total: number) => void
}

export const useMatrixStore = create<MatrixState>((set, get) => ({
  columns: [],
  rows: [],
  stats: null,
  editingCell: null,
  aiFillingColumn: null,
  batchProgress: null,
  isLoading: false,

  loadMatrix: async (projectId) => {
    set({ isLoading: true })
    try {
      const data = (await window.api.matrix.getData(projectId)) as {
        columns: MatrixColumn[]; rows: MatrixRow[]
      }
      set({ columns: data.columns, rows: data.rows })
    } finally {
      set({ isLoading: false })
    }
  },

  loadStats: async (projectId) => {
    const stats = (await window.api.matrix.getCompletionStats(projectId)) as CompletionStats
    set({ stats })
  },

  createColumn: async (projectId, data) => {
    await window.api.matrix.createColumn(projectId, data)
    await get().loadMatrix(projectId)
  },

  updateColumn: async (id, data) => {
    const col = get().columns.find(c => c.id === id)
    if (!col) return
    await window.api.matrix.updateColumn(id, data)
    await get().loadMatrix(col.project_id)
  },

  deleteColumn: async (projectId, id) => {
    await window.api.matrix.deleteColumn(id)
    await get().loadMatrix(projectId)
  },

  reorderColumns: async (projectId, columnIds) => {
    await window.api.matrix.reorderColumns(projectId, columnIds)
    await get().loadMatrix(projectId)
  },

  upsertCell: async (projectId, paperId, columnId, data) => {
    const cell = (await window.api.matrix.upsertCell(projectId, paperId, columnId, data)) as MatrixCell
    set(state => {
      const rows = state.rows.map(row => {
        if (row.paper_id !== paperId) return row
        return {
          ...row,
          cells: { ...row.cells, [columnId]: cell }
        }
      })
      return { rows }
    })
  },

  setEditingCell: (cell) => set({ editingCell: cell }),

  aiExtractCell: async (projectId, paperId, columnId) => {
    const cell = (await window.api.matrix.aiExtractCell(projectId, paperId, columnId)) as MatrixCell | null
    if (!cell) return
    set(state => ({
      rows: state.rows.map(row => {
        if (row.paper_id !== paperId) return row
        return { ...row, cells: { ...row.cells, [columnId]: cell } }
      })
    }))
  },

  startBatchFill: async (projectId, columnId) => {
    set({ aiFillingColumn: columnId, batchProgress: { done: 0, total: 0 } })
    await window.api.matrix.aiExtractColumn(projectId, columnId)
  },

  cancelBatchFill: async (projectId, columnId) => {
    await window.api.matrix.cancelBatchFill(projectId, columnId)
    set({ aiFillingColumn: null, batchProgress: null })
  },

  applyBatchProgress: (columnId, done, total) => {
    if (done === -1) {
      set({ aiFillingColumn: null, batchProgress: null })
    } else {
      set({ aiFillingColumn: columnId, batchProgress: { done, total } })
    }
  }
}))
