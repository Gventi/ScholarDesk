import { useState } from 'react'
import { X, Save } from 'lucide-react'
import { useMatrixStore, MatrixCell } from '../../stores/matrix-store'

interface CellSourceDialogProps {
  projectId: string
  paperId: string
  columnId: string
  columnName: string
  cell?: MatrixCell
  onClose: () => void
}

export default function CellSourceDialog({
  projectId, paperId, columnId, columnName, cell, onClose
}: CellSourceDialogProps) {
  const { upsertCell } = useMatrixStore()
  const [quote, setQuote] = useState(cell?.source_quote || '')
  const [page, setPage] = useState(cell?.source_page ? String(cell.source_page) : '')

  const handleSave = async () => {
    await upsertCell(projectId, paperId, columnId, {
      source_quote: quote.trim() || undefined,
      source_page: page ? parseInt(page) : undefined
    })
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="scholar-card w-[440px] p-0 overflow-hidden" onClick={e => e.stopPropagation()}>
        <div className="flex items-center justify-between px-4 py-3 border-b border-scholar-border dark:border-scholar-dark-border">
          <h3 className="text-sm font-serif font-semibold text-scholar-navy dark:text-scholar-navy-light">
            Source — {columnName}
          </h3>
          <button
            onClick={onClose}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
          >
            <X className="w-4 h-4 text-gray-400" />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Source Quote</label>
            <textarea
              autoFocus
              value={quote}
              onChange={e => setQuote(e.target.value)}
              placeholder="Paste the relevant quote from the paper..."
              rows={4}
              className="w-full text-xs px-3 py-2 border border-scholar-border dark:border-scholar-dark-border rounded bg-white dark:bg-scholar-dark-bg focus:outline-none focus:border-scholar-gold resize-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-gray-500 mb-1.5">Page Number</label>
            <input
              type="number"
              value={page}
              onChange={e => setPage(e.target.value)}
              placeholder="e.g. 42"
              className="w-28 text-xs px-3 py-2 border border-scholar-border dark:border-scholar-dark-border rounded bg-white dark:bg-scholar-dark-bg focus:outline-none focus:border-scholar-gold"
            />
          </div>
        </div>

        <div className="flex justify-end gap-2 px-4 py-3 border-t border-scholar-border dark:border-scholar-dark-border">
          <button onClick={onClose} className="scholar-btn-secondary !py-1.5 !px-3 !text-xs">
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="scholar-btn-primary !py-1.5 !px-3 !text-xs flex items-center gap-1"
          >
            <Save className="w-3 h-3" /> Save
          </button>
        </div>
      </div>
    </div>
  )
}
