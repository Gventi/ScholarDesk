import { useState } from 'react'
import { useMatrixStore, MatrixColumn } from '../../stores/matrix-store'

interface ColumnConfigDialogProps {
  projectId: string
  column?: MatrixColumn  // if editing existing
  onClose: () => void
}

const COLUMN_TYPES = [
  { value: 'text', label: 'Long Text', desc: 'Multi-line text field' },
  { value: 'short_text', label: 'Short Text', desc: 'Single-line text' },
  { value: 'dropdown', label: 'Dropdown', desc: 'Single selection from options' },
  { value: 'multi_select', label: 'Multi-Select', desc: 'Multiple selection tags' },
  { value: 'number', label: 'Number', desc: 'Numeric value' },
  { value: 'checkbox', label: 'Checkbox', desc: 'Yes/No toggle' },
  { value: 'rating', label: 'Rating', desc: '1-5 star rating' },
  { value: 'date', label: 'Date', desc: 'Date picker' }
]

export default function ColumnConfigDialog({ projectId, column, onClose }: ColumnConfigDialogProps) {
  const { createColumn, updateColumn, deleteColumn } = useMatrixStore()
  const [name, setName] = useState(column?.name || '')
  const [columnType, setColumnType] = useState(column?.column_type || 'text')
  const [description, setDescription] = useState(column?.description || '')
  const [aiPrompt, setAiPrompt] = useState(column?.ai_extraction_prompt || '')
  const [options, setOptions] = useState(() => {
    if (column?.options) {
      try { return JSON.parse(column.options).join('\n') } catch { return '' }
    }
    return ''
  })
  const [isSaving, setIsSaving] = useState(false)

  const needsOptions = columnType === 'dropdown' || columnType === 'multi_select'

  const handleSave = async () => {
    if (!name.trim()) return
    setIsSaving(true)
    try {
      const data = {
        name: name.trim(),
        column_type: columnType,
        description: description.trim() || undefined,
        ai_extraction_prompt: aiPrompt.trim() || undefined,
        options: needsOptions ? JSON.stringify(options.split('\n').map(o => o.trim()).filter(Boolean)) : undefined
      }
      if (column) {
        await updateColumn(column.id, data)
      } else {
        await createColumn(projectId, data)
      }
      onClose()
    } finally {
      setIsSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!column) return
    if (confirm('Delete this column? All data in this column will be lost.')) {
      await deleteColumn(projectId, column.id)
      onClose()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="scholar-card w-full max-w-lg p-6 mx-4">
        <h2 className="text-lg font-serif font-semibold text-scholar-navy dark:text-scholar-navy-light mb-4">
          {column ? 'Edit Column' : 'Add Column'}
        </h2>

        <div className="space-y-4">
          {/* Name */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Column Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Key Findings"
              className="scholar-input w-full"
              autoFocus
            />
          </div>

          {/* Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Column Type
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {COLUMN_TYPES.map(t => (
                <button
                  key={t.value}
                  onClick={() => setColumnType(t.value)}
                  className={`text-left px-2 py-1.5 rounded border text-xs transition-colors ${
                    columnType === t.value
                      ? 'border-scholar-gold bg-scholar-gold/10 font-medium'
                      : 'border-scholar-border dark:border-scholar-dark-border hover:border-gray-300'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Options (for dropdown/multi_select) */}
          {needsOptions && (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Options (one per line)
              </label>
              <textarea
                value={options}
                onChange={(e) => setOptions(e.target.value)}
                placeholder={"Option 1\nOption 2\nOption 3"}
                className="scholar-input w-full h-24 resize-none font-mono text-xs"
              />
            </div>
          )}

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What data should go in this column?"
              className="scholar-input w-full"
            />
          </div>

          {/* AI Extraction Prompt */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              AI Extraction Prompt
              <span className="text-xs font-normal text-gray-400 ml-1">(optional)</span>
            </label>
            <textarea
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder="Custom instruction for AI to extract this field from papers..."
              className="scholar-input w-full h-20 resize-none text-xs"
            />
            <p className="text-[10px] text-gray-400 mt-1">
              Used when AI auto-fills this column. Leave blank to use the column name + description.
            </p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex justify-between mt-6">
          <div>
            {column && (
              <button onClick={handleDelete} className="text-sm text-red-500 hover:text-red-700 transition-colors">
                Delete Column
              </button>
            )}
          </div>
          <div className="flex gap-3">
            <button onClick={onClose} className="scholar-btn-secondary">Cancel</button>
            <button
              onClick={handleSave}
              disabled={!name.trim() || isSaving}
              className="scholar-btn-primary disabled:opacity-50"
            >
              {isSaving ? 'Saving...' : column ? 'Update' : 'Add Column'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
