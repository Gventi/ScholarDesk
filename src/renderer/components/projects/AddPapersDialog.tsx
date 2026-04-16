import { useState, useEffect, useCallback } from 'react'
import { useProjectStore } from '../../stores/project-store'
import { Paper } from '../../stores/library-store'

interface AddPapersDialogProps {
  projectId: string
  onClose: () => void
}

export default function AddPapersDialog({ projectId, onClose }: AddPapersDialogProps) {
  const { addPapersToProject } = useProjectStore()
  const [allPapers, setAllPapers] = useState<Paper[]>([])
  const [projectPaperIds, setProjectPaperIds] = useState<Set<string>>(new Set())
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [searchQuery, setSearchQuery] = useState('')
  const [isAdding, setIsAdding] = useState(false)

  useEffect(() => {
    const load = async () => {
      const papers = (await window.api.papers.getAll()) as Paper[]
      setAllPapers(papers)

      const existing = (await window.api.projects.getPapers(projectId)) as Paper[]
      setProjectPaperIds(new Set(existing.map(p => p.id)))
    }
    load()
  }, [projectId])

  const filteredPapers = allPapers.filter(p => {
    if (projectPaperIds.has(p.id)) return false
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      (p.title?.toLowerCase().includes(q)) ||
      (p.authors?.some(a => a.family_name.toLowerCase().includes(q)))
    )
  })

  const togglePaper = useCallback((id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }, [])

  const handleAdd = async () => {
    if (selectedIds.size === 0) return
    setIsAdding(true)
    await addPapersToProject(projectId, Array.from(selectedIds))
    onClose()
  }

  const formatAuthors = (paper: Paper) => {
    if (!paper.authors || paper.authors.length === 0) return 'Unknown'
    if (paper.authors.length === 1) return paper.authors[0].family_name
    if (paper.authors.length === 2) {
      return `${paper.authors[0].family_name} & ${paper.authors[1].family_name}`
    }
    return `${paper.authors[0].family_name} et al.`
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="scholar-card w-full max-w-xl p-6 mx-4 max-h-[80vh] flex flex-col">
        <h2 className="text-lg font-serif font-semibold text-scholar-navy dark:text-scholar-navy-light mb-3">
          Add Papers to Project
        </h2>

        {/* Search */}
        <div className="relative mb-3">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"
            fill="none" stroke="currentColor" viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
              d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search papers by title or author..."
            className="scholar-input w-full pl-10"
            autoFocus
          />
        </div>

        {/* Paper list */}
        <div className="flex-1 overflow-y-auto border rounded-lg border-scholar-border dark:border-scholar-dark-border divide-y divide-scholar-border dark:divide-scholar-dark-border">
          {filteredPapers.length === 0 ? (
            <p className="p-4 text-sm text-gray-400 text-center">
              {searchQuery ? 'No matching papers found' : 'All papers are already in this project'}
            </p>
          ) : (
            filteredPapers.map(paper => (
              <label
                key={paper.id}
                className={`flex items-start gap-3 p-3 cursor-pointer transition-colors ${
                  selectedIds.has(paper.id)
                    ? 'bg-scholar-gold/5'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-800/50'
                }`}
              >
                <input
                  type="checkbox"
                  checked={selectedIds.has(paper.id)}
                  onChange={() => togglePaper(paper.id)}
                  className="mt-0.5 rounded border-gray-300 text-scholar-gold focus:ring-scholar-gold"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
                    {paper.title || 'Untitled'}
                  </p>
                  <p className="text-xs text-gray-500 mt-0.5">
                    {formatAuthors(paper)}
                    {paper.publication_date && ` (${paper.publication_date.substring(0, 4)})`}
                  </p>
                </div>
              </label>
            ))
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between mt-4">
          <span className="text-xs text-gray-500">
            {selectedIds.size} paper{selectedIds.size !== 1 ? 's' : ''} selected
          </span>
          <div className="flex gap-3">
            <button onClick={onClose} className="scholar-btn-secondary">
              Cancel
            </button>
            <button
              onClick={handleAdd}
              disabled={selectedIds.size === 0 || isAdding}
              className="scholar-btn-primary disabled:opacity-50"
            >
              {isAdding ? 'Adding...' : `Add ${selectedIds.size > 0 ? selectedIds.size : ''} Paper${selectedIds.size !== 1 ? 's' : ''}`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
