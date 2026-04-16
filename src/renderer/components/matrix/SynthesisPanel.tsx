import { useState, useEffect, useRef, useCallback } from 'react'
import { Sparkles, Plus, X, Loader2, Trash2 } from 'lucide-react'

interface SynthesisReport {
  id: string
  project_id: string
  title: string
  content: string
  date_created: string
  date_modified: string
}

interface SynthesisPanelProps {
  projectId: string
  onClose: () => void
}

export default function SynthesisPanel({ projectId, onClose }: SynthesisPanelProps) {
  const [reports, setReports] = useState<SynthesisReport[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [isGenerating, setIsGenerating] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [editTitle, setEditTitle] = useState('')
  const [editContent, setEditContent] = useState('')
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const selectedReport = reports.find(r => r.id === selectedId)

  const loadReports = useCallback(async () => {
    const data = (await window.api.synthesis.getReports(projectId)) as SynthesisReport[]
    setReports(data)
  }, [projectId])

  useEffect(() => {
    loadReports()
  }, [loadReports])

  useEffect(() => {
    if (selectedReport) {
      setEditTitle(selectedReport.title)
      setEditContent(selectedReport.content)
    }
  }, [selectedId]) // eslint-disable-line react-hooks/exhaustive-deps

  const scheduleSave = useCallback((id: string, title: string, content: string) => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current)
    saveTimerRef.current = setTimeout(async () => {
      await window.api.synthesis.updateReport(id, { title, content })
      await loadReports()
    }, 800)
  }, [loadReports])

  const handleTitleChange = (value: string) => {
    setEditTitle(value)
    if (selectedId) scheduleSave(selectedId, value, editContent)
  }

  const handleContentChange = (value: string) => {
    setEditContent(value)
    if (selectedId) scheduleSave(selectedId, editTitle, value)
  }

  const handleCreate = async () => {
    if (!newTitle.trim()) return
    const report = (await window.api.synthesis.createReport(projectId, newTitle.trim(), '')) as SynthesisReport
    setReports(prev => [...prev, report])
    setSelectedId(report.id)
    setNewTitle('')
    setIsCreating(false)
  }

  const handleDelete = async (id: string) => {
    await window.api.synthesis.deleteReport(id)
    setReports(prev => prev.filter(r => r.id !== id))
    if (selectedId === id) setSelectedId(null)
  }

  const handleGenerate = async () => {
    setIsGenerating(true)
    try {
      const report = (await window.api.synthesis.generateReport(projectId)) as SynthesisReport
      setReports(prev => [...prev, report])
      setSelectedId(report.id)
    } finally {
      setIsGenerating(false)
    }
  }

  return (
    <div className="w-72 flex flex-col border-l border-scholar-border dark:border-scholar-dark-border bg-white dark:bg-scholar-dark-surface shrink-0 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-scholar-border dark:border-scholar-dark-border bg-gray-50 dark:bg-gray-800/40">
        <span className="text-[10px] font-semibold uppercase tracking-widest text-gray-500">Synthesis</span>
        <button
          onClick={onClose}
          className="p-1 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
        >
          <X className="w-3 h-3 text-gray-400" />
        </button>
      </div>

      {selectedReport ? (
        /* Report editor */
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex items-center gap-1 px-2 py-1.5 border-b border-scholar-border dark:border-scholar-dark-border">
            <button
              onClick={() => setSelectedId(null)}
              className="text-[10px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 mr-1 shrink-0"
            >
              ← Back
            </button>
            <input
              value={editTitle}
              onChange={e => handleTitleChange(e.target.value)}
              className="flex-1 min-w-0 text-xs font-medium bg-transparent border-none outline-none text-gray-800 dark:text-gray-200"
              placeholder="Report title"
            />
            <button
              onClick={() => handleDelete(selectedReport.id)}
              className="p-0.5 hover:bg-red-50 dark:hover:bg-red-900/20 rounded shrink-0"
              title="Delete report"
            >
              <Trash2 className="w-3 h-3 text-gray-400 hover:text-red-500" />
            </button>
          </div>
          <textarea
            value={editContent}
            onChange={e => handleContentChange(e.target.value)}
            className="flex-1 p-3 text-xs bg-transparent resize-none focus:outline-none text-gray-700 dark:text-gray-300 font-mono leading-relaxed"
            placeholder="Report content (markdown)..."
          />
        </div>
      ) : (
        /* Report list */
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto">
            {reports.length === 0 ? (
              <div className="p-4 text-center">
                <p className="text-xs text-gray-400">No synthesis reports yet.</p>
                <p className="text-[11px] text-gray-400 mt-1">Create one or generate with AI.</p>
              </div>
            ) : (
              <ul className="divide-y divide-scholar-border dark:divide-scholar-dark-border">
                {reports.map(report => (
                  <li key={report.id}>
                    <button
                      onClick={() => setSelectedId(report.id)}
                      className="w-full text-left px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors"
                    >
                      <p className="text-xs font-medium text-gray-800 dark:text-gray-200 truncate">{report.title}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {new Date(report.date_modified).toLocaleDateString()}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Actions */}
          <div className="border-t border-scholar-border dark:border-scholar-dark-border p-2 space-y-1.5">
            {isCreating ? (
              <div className="flex gap-1">
                <input
                  autoFocus
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') handleCreate()
                    if (e.key === 'Escape') { setIsCreating(false); setNewTitle('') }
                  }}
                  placeholder="Report title..."
                  className="flex-1 text-xs px-2 py-1 border border-scholar-border dark:border-scholar-dark-border rounded bg-white dark:bg-scholar-dark-bg focus:outline-none focus:border-scholar-gold"
                />
                <button
                  onClick={handleCreate}
                  className="text-xs px-2 py-1 bg-scholar-navy text-white rounded hover:bg-scholar-navy/90"
                >
                  OK
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsCreating(true)}
                className="w-full flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 py-1 px-1 rounded hover:bg-gray-50 dark:hover:bg-gray-800/40 transition-colors"
              >
                <Plus className="w-3 h-3" /> New Report
              </button>
            )}
            <button
              onClick={handleGenerate}
              disabled={isGenerating}
              className="w-full flex items-center justify-center gap-1.5 text-xs py-1.5 px-2 bg-scholar-gold/10 hover:bg-scholar-gold/20 text-scholar-gold rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isGenerating ? (
                <><Loader2 className="w-3 h-3 animate-spin" /> Generating...</>
              ) : (
                <><Sparkles className="w-3 h-3" /> AI Generate</>
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
