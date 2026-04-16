import { useState, useEffect, useRef, useCallback } from 'react'
import { useMatrixStore, MatrixCell as MatrixCellType, MatrixColumn } from '../../stores/matrix-store'

interface MatrixCellProps {
  projectId: string
  paperId: string
  column: MatrixColumn
  cell?: MatrixCellType
  onOpenSource?: () => void
}

export default function MatrixCell({ projectId, paperId, column, cell, onOpenSource }: MatrixCellProps) {
  const { editingCell, setEditingCell, upsertCell } = useMatrixStore()
  const isEditing = editingCell?.paperId === paperId && editingCell?.columnId === column.id
  const [localValue, setLocalValue] = useState(cell?.value || '')
  const inputRef = useRef<HTMLTextAreaElement | HTMLInputElement | HTMLSelectElement>(null)

  useEffect(() => {
    setLocalValue(cell?.value || '')
  }, [cell?.value])

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus()
    }
  }, [isEditing])

  const handleStartEdit = () => {
    if (column.column_type === 'checkbox') {
      // Toggle directly for checkboxes
      const newVal = cell?.value === 'true' ? 'false' : 'true'
      upsertCell(projectId, paperId, column.id, { value: newVal })
      return
    }
    setEditingCell({ paperId, columnId: column.id })
  }

  const handleSave = useCallback(() => {
    const trimmed = localValue.trim()
    if (trimmed !== (cell?.value || '')) {
      upsertCell(projectId, paperId, column.id, { value: trimmed || undefined })
    }
    setEditingCell(null)
  }, [localValue, cell?.value, projectId, paperId, column.id, upsertCell, setEditingCell])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      setLocalValue(cell?.value || '')
      setEditingCell(null)
    } else if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSave()
    } else if (e.key === 'Tab') {
      e.preventDefault()
      handleSave()
    }
  }

  // Render based on column type
  if (isEditing) {
    if (column.column_type === 'dropdown' || column.column_type === 'multi_select') {
      let options: string[] = []
      try { options = JSON.parse(column.options || '[]') } catch { /* */ }
      return (
        <select
          ref={inputRef as React.RefObject<HTMLSelectElement>}
          value={localValue}
          onChange={(e) => { setLocalValue(e.target.value); }}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="w-full h-full px-2 py-1 text-xs bg-white dark:bg-scholar-dark-surface border-2 border-scholar-gold rounded focus:outline-none"
        >
          <option value="">—</option>
          {options.map(opt => (
            <option key={opt} value={opt}>{opt}</option>
          ))}
        </select>
      )
    }

    if (column.column_type === 'number') {
      return (
        <input
          ref={inputRef as React.RefObject<HTMLInputElement>}
          type="number"
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="w-full h-full px-2 py-1 text-xs bg-white dark:bg-scholar-dark-surface border-2 border-scholar-gold rounded focus:outline-none"
        />
      )
    }

    if (column.column_type === 'date') {
      return (
        <input
          ref={inputRef as React.RefObject<HTMLInputElement>}
          type="date"
          value={localValue}
          onChange={(e) => setLocalValue(e.target.value)}
          onBlur={handleSave}
          onKeyDown={handleKeyDown}
          className="w-full h-full px-2 py-1 text-xs bg-white dark:bg-scholar-dark-surface border-2 border-scholar-gold rounded focus:outline-none"
        />
      )
    }

    // Default: text / short_text
    return (
      <textarea
        ref={inputRef as React.RefObject<HTMLTextAreaElement>}
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        onBlur={handleSave}
        onKeyDown={handleKeyDown}
        className="w-full h-full px-2 py-1 text-xs bg-white dark:bg-scholar-dark-surface border-2 border-scholar-gold rounded focus:outline-none resize-none"
        rows={column.column_type === 'short_text' ? 1 : 3}
      />
    )
  }

  // Display mode
  const displayValue = cell?.value || ''

  if (column.column_type === 'checkbox') {
    return (
      <div
        className="w-full h-full flex items-center justify-center cursor-pointer"
        onClick={handleStartEdit}
      >
        <div className={`w-4 h-4 rounded border-2 flex items-center justify-center transition-colors ${
          displayValue === 'true'
            ? 'bg-scholar-navy border-scholar-navy dark:bg-scholar-navy-light dark:border-scholar-navy-light'
            : 'border-gray-300 dark:border-gray-600'
        }`}>
          {displayValue === 'true' && (
            <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
            </svg>
          )}
        </div>
      </div>
    )
  }

  if (column.column_type === 'rating') {
    const rating = parseInt(displayValue) || 0
    return (
      <div
        className="w-full h-full flex items-center gap-0.5 px-2 cursor-pointer"
        onClick={handleStartEdit}
      >
        {[1, 2, 3, 4, 5].map(star => (
          <button
            key={star}
            onClick={(e) => {
              e.stopPropagation()
              const newVal = rating === star ? '0' : String(star)
              upsertCell(projectId, paperId, column.id, { value: newVal })
            }}
            className={`text-xs ${star <= rating ? 'text-scholar-gold' : 'text-gray-300 dark:text-gray-600'}`}
          >
            ★
          </button>
        ))}
      </div>
    )
  }

  return (
    <div
      className={`w-full h-full px-2 py-1 cursor-pointer group relative ${
        displayValue ? '' : 'text-gray-300 dark:text-gray-600'
      }`}
      onClick={handleStartEdit}
      style={cell?.color ? { backgroundColor: cell.color + '20' } : undefined}
    >
      <span className="text-xs line-clamp-3 whitespace-pre-wrap">
        {displayValue || '—'}
      </span>
      <div className="absolute bottom-0.5 right-1 flex items-center gap-0.5">
        {cell?.source_quote && (
          <span className="text-[9px] text-scholar-gold" title={`Source: p.${cell.source_page || '?'}`}>
            ●
          </span>
        )}
        {onOpenSource && (
          <button
            onClick={e => { e.stopPropagation(); onOpenSource() }}
            className="opacity-0 group-hover:opacity-100 transition-opacity p-0.5 hover:text-scholar-gold text-gray-300"
            title="Add source quote"
          >
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
          </button>
        )}
      </div>
    </div>
  )
}
