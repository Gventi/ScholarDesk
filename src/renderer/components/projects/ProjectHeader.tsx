import { useState } from 'react'
import { useProjectStore, Project } from '../../stores/project-store'
import { ChevronLeft, Plus, MoreVertical, Download } from 'lucide-react'

interface ProjectHeaderProps {
  onAddPapers: () => void
}

export default function ProjectHeader({ onAddPapers }: ProjectHeaderProps) {
  const {
    projects, activeProjectId, setActiveProject, setViewMode,
    viewMode, archiveProject, deleteProject, unarchiveProject
  } = useProjectStore()
  const [showMenu, setShowMenu] = useState(false)
  const [showExport, setShowExport] = useState(false)

  const project = projects.find((p: Project) => p.id === activeProjectId)
  if (!project) return null

  const handleBack = () => {
    setActiveProject(null)
  }

  const handleOpenMatrix = () => {
    setViewMode('matrix')
  }

  const handleBackToLibrary = () => {
    setViewMode('library')
  }

  return (
    <div className="h-12 flex items-center px-4 gap-3 bg-scholar-gold/5 dark:bg-scholar-gold/[0.03] border-b border-scholar-gold/20 dark:border-scholar-gold/10 shrink-0">
      {/* Back button */}
      <button
        onClick={handleBack}
        className="text-gray-500 hover:text-scholar-navy dark:hover:text-scholar-navy-light transition-colors"
        title="Back to Library"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      {/* Project info */}
      <div className="flex-1 min-w-0">
        <h2 className="text-sm font-semibold text-scholar-navy dark:text-scholar-navy-light truncate">
          {project.name}
        </h2>
        {project.research_focus ? (
          <p className="text-xs text-gray-500 dark:text-gray-400 italic truncate" title={project.research_focus}>
            {project.research_focus}
          </p>
        ) : project.course ? (
          <span className="text-xs text-gray-500">{project.course}</span>
        ) : null}
      </div>

      {/* Due date badge */}
      {project.due_date && (
        <span className="text-xs px-2 py-0.5 rounded-full bg-scholar-gold/15 text-scholar-gold-dark dark:text-scholar-gold">
          Due {new Date(project.due_date).toLocaleDateString()}
        </span>
      )}

      {/* View toggle */}
      <div className="flex rounded-md border border-scholar-border dark:border-scholar-dark-border overflow-hidden">
        <button
          onClick={handleBackToLibrary}
          className={`px-3 py-1 text-xs transition-colors ${
            viewMode === 'library'
              ? 'bg-scholar-navy text-white dark:bg-scholar-navy-light dark:text-scholar-dark-bg'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
          }`}
        >
          Papers
        </button>
        <button
          onClick={handleOpenMatrix}
          className={`px-3 py-1 text-xs transition-colors ${
            viewMode === 'matrix'
              ? 'bg-scholar-navy text-white dark:bg-scholar-navy-light dark:text-scholar-dark-bg'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
          }`}
        >
          Matrix
        </button>
        <button
          onClick={() => setViewMode('analysis')}
          className={`px-3 py-1 text-xs transition-colors ${
            viewMode === 'analysis'
              ? 'bg-scholar-navy text-white dark:bg-scholar-navy-light dark:text-scholar-dark-bg'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
          }`}
        >
          Analysis
        </button>
      </div>

      {/* Export dropdown */}
      <div className="relative">
        <button
          onClick={() => setShowExport(!showExport)}
          className="scholar-btn-secondary !py-1 !px-2.5 !text-xs flex items-center gap-1"
        >
          <Download className="w-3 h-3" /> Export
        </button>
        {showExport && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setShowExport(false)} />
            <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-scholar-dark-surface rounded-lg shadow-lg border border-scholar-border dark:border-scholar-dark-border py-1 z-20">
              {[
                { label: 'Matrix CSV', action: () => window.api.exports.matrixCsv(project.id) },
                { label: 'Matrix XLSX', action: () => window.api.exports.matrixXlsx(project.id) },
                { label: 'Project Report (.docx)', action: () => window.api.exports.projectReport(project.id) }
              ].map(item => (
                <button
                  key={item.label}
                  onClick={() => { item.action(); setShowExport(false) }}
                  className="w-full text-left px-3 py-1.5 text-xs text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Add papers */}
      <button onClick={onAddPapers} className="scholar-btn-secondary !py-1 !px-3 !text-xs">
        <Plus className="w-3.5 h-3.5" />
        Add Papers
      </button>

      {/* Menu */}
      <div className="relative">
        <button
          onClick={() => setShowMenu(!showMenu)}
          className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors p-1"
        >
          <MoreVertical className="w-4 h-4" />
        </button>

        {showMenu && (
          <>
            <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
            <div className="absolute right-0 top-full mt-1 w-44 bg-white dark:bg-scholar-dark-surface rounded-lg shadow-lg border border-scholar-border dark:border-scholar-dark-border py-1 z-20">
              {project.is_archived ? (
                <button
                  onClick={() => { unarchiveProject(project.id); setShowMenu(false) }}
                  className="w-full text-left px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  Unarchive
                </button>
              ) : (
                <button
                  onClick={() => { archiveProject(project.id); setShowMenu(false) }}
                  className="w-full text-left px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800"
                >
                  Archive
                </button>
              )}
              <button
                onClick={() => {
                  if (confirm('Delete this project? Papers will not be removed from your library.')) {
                    deleteProject(project.id)
                  }
                  setShowMenu(false)
                }}
                className="w-full text-left px-3 py-1.5 text-sm text-red-600 dark:text-red-400 hover:bg-gray-50 dark:hover:bg-gray-800"
              >
                Delete Project
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
