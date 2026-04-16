import { useState } from 'react'
import { useLibraryStore } from '../../stores/library-store'
import { useProjectStore } from '../../stores/project-store'
import { FolderPlus, Tag, BookOpen, Trash2, X, ChevronDown } from 'lucide-react'

export default function BatchActionBar() {
  const { selectedPaperIds, clearSelection, deletePapers, collections, loadPapers } = useLibraryStore()
  const { projects, activeProjectId } = useProjectStore()
  const [openMenu, setOpenMenu] = useState<string | null>(null)

  if (selectedPaperIds.length === 0) return null

  const handleAddToProject = async (projectId: string) => {
    await window.api.projects.addPapers(projectId, selectedPaperIds)
    setOpenMenu(null)
    clearSelection()
  }

  const handleAddToCollection = async (collectionId: string) => {
    await window.api.collections.addPapers(collectionId, selectedPaperIds)
    setOpenMenu(null)
    clearSelection()
  }

  const handleSetStatus = async (status: string) => {
    for (const id of selectedPaperIds) {
      await window.api.papers.update(id, { read_status: status })
    }
    setOpenMenu(null)
    clearSelection()
    loadPapers(activeProjectId || undefined)
  }

  const handleDelete = async () => {
    if (!confirm(`Delete ${selectedPaperIds.length} paper${selectedPaperIds.length > 1 ? 's' : ''}? This cannot be undone.`)) return
    await deletePapers([...selectedPaperIds])
    clearSelection()
  }

  return (
    <div className="sticky bottom-0 left-0 right-0 z-20 px-4 pb-4 pointer-events-none">
      <div className="flex items-center gap-2 bg-scholar-navy dark:bg-scholar-navy-light text-white rounded-xl shadow-lg px-4 py-2.5 pointer-events-auto max-w-2xl mx-auto">
        <span className="text-sm font-medium mr-2">
          {selectedPaperIds.length} selected
        </span>

        <div className="h-4 w-px bg-white/20" />

        {/* Add to Project */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'project' ? null : 'project')}
            className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition-colors"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            Project
            <ChevronDown className="w-3 h-3" />
          </button>
          {openMenu === 'project' && (
            <div className="absolute bottom-full mb-1 left-0 bg-white dark:bg-scholar-dark-surface rounded-lg shadow-xl border border-scholar-border dark:border-scholar-dark-border py-1 min-w-[160px] max-h-48 overflow-y-auto">
              {projects.map(p => (
                <button
                  key={p.id}
                  onClick={() => handleAddToProject(p.id)}
                  className="w-full text-left text-xs px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300"
                >
                  {p.name}
                </button>
              ))}
              {projects.length === 0 && (
                <p className="text-xs text-gray-400 px-3 py-1.5 italic">No projects</p>
              )}
            </div>
          )}
        </div>

        {/* Add to Collection */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'collection' ? null : 'collection')}
            className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition-colors"
          >
            <Tag className="w-3.5 h-3.5" />
            Collection
            <ChevronDown className="w-3 h-3" />
          </button>
          {openMenu === 'collection' && (
            <div className="absolute bottom-full mb-1 left-0 bg-white dark:bg-scholar-dark-surface rounded-lg shadow-xl border border-scholar-border dark:border-scholar-dark-border py-1 min-w-[160px] max-h-48 overflow-y-auto">
              {collections.map(c => (
                <button
                  key={c.id}
                  onClick={() => handleAddToCollection(c.id)}
                  className="w-full text-left text-xs px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 flex items-center gap-2"
                >
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: c.color || '#6B7280' }} />
                  {c.name}
                </button>
              ))}
              {collections.length === 0 && (
                <p className="text-xs text-gray-400 px-3 py-1.5 italic">No collections</p>
              )}
            </div>
          )}
        </div>

        {/* Set Status */}
        <div className="relative">
          <button
            onClick={() => setOpenMenu(openMenu === 'status' ? null : 'status')}
            className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition-colors"
          >
            <BookOpen className="w-3.5 h-3.5" />
            Status
            <ChevronDown className="w-3 h-3" />
          </button>
          {openMenu === 'status' && (
            <div className="absolute bottom-full mb-1 left-0 bg-white dark:bg-scholar-dark-surface rounded-lg shadow-xl border border-scholar-border dark:border-scholar-dark-border py-1 min-w-[120px]">
              {['unread', 'reading', 'read', 'reviewed'].map(s => (
                <button
                  key={s}
                  onClick={() => handleSetStatus(s)}
                  className="w-full text-left text-xs px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 capitalize"
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="h-4 w-px bg-white/20" />

        {/* Delete */}
        <button
          onClick={handleDelete}
          className="flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg hover:bg-red-500/20 text-red-300 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>

        <div className="flex-1" />

        {/* Clear */}
        <button
          onClick={clearSelection}
          className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg hover:bg-white/10 transition-colors text-white/70"
        >
          <X className="w-3.5 h-3.5" />
          Clear
        </button>
      </div>
    </div>
  )
}
