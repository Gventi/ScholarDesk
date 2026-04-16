import { useEffect, useState, useCallback } from 'react'
import { useLibraryStore } from './stores/library-store'
import { useProjectStore } from './stores/project-store'
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts'
import CommandPalette from './components/common/CommandPalette'
import Sidebar from './components/layout/Sidebar'
import Toolbar from './components/layout/Toolbar'
import PaperTable from './components/library/PaperTable'
import PaperDetail from './components/detail/PaperDetail'
import StatusBar from './components/layout/StatusBar'
import ImportOverlay from './components/import/ImportOverlay'
import SettingsDialog from './components/settings/SettingsDialog'
import ProjectHeader from './components/projects/ProjectHeader'
import CreateProjectDialog from './components/projects/CreateProjectDialog'
import AddPapersDialog from './components/projects/AddPapersDialog'
import MatrixView from './components/matrix/MatrixView'
import ProjectNotesPanel from './components/projects/ProjectNotesPanel'
import DashboardView from './components/dashboard/DashboardView'
import AnalysisView from './components/analysis/AnalysisView'
import LibrarianDialog from './components/librarian/LibrarianDialog'

export default function App() {
  const { loadPapers, loadCollections, loadTags, importFiles, importPdfs, isImporting, papers, selectPaper } = useLibraryStore()
  const { loadProjects, projects, activeProjectId, viewMode, setActiveProject, setDashboardView } = useProjectStore()
  const [showSettings, setShowSettings] = useState(false)
  const [showCreateProject, setShowCreateProject] = useState(false)
  const [showAddPapers, setShowAddPapers] = useState(false)
  const [showLibrarian, setShowLibrarian] = useState(false)
  const [showPalette, setShowPalette] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)

  useKeyboardShortcuts({
    onOpenPalette: () => setShowPalette(true),
    onImport: () => importPdfs(),
    onNewProject: () => setShowCreateProject(true),
    onClosePalette: () => setShowPalette(false)
  })

  useEffect(() => {
    loadPapers()
    loadCollections()
    loadTags()
    loadProjects()
  }, [loadPapers, loadCollections, loadTags, loadProjects])

  useEffect(() => {
    window.api.on.restoreComplete(() => {
      window.location.reload()
    })
  }, [])

  // Reload papers when active project changes
  useEffect(() => {
    if (activeProjectId) {
      loadPapers(activeProjectId)
    } else {
      loadPapers()
    }
  }, [activeProjectId, loadPapers])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }, [])

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragOver(false)

      const files = Array.from(e.dataTransfer.files)
      const pdfFiles = files
        .filter((f) => f.name.toLowerCase().endsWith('.pdf'))
        .map((f) => f.path)

      if (pdfFiles.length > 0) {
        importFiles(pdfFiles)
      }
    },
    [importFiles]
  )

  return (
    <div
      className="h-screen flex flex-col bg-scholar-cream dark:bg-scholar-dark-bg overflow-hidden"
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      {/* Top toolbar */}
      <Toolbar onOpenSettings={() => setShowSettings(true)} />

      {/* Main content: three-pane layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <Sidebar onCreateProject={() => setShowCreateProject(true)} onOpenLibrarian={() => setShowLibrarian(true)} />

        {/* Center content */}
        <div className="flex-1 flex flex-col overflow-hidden border-x border-scholar-border dark:border-scholar-dark-border">
          {/* Project header when project is active */}
          {activeProjectId && (
            <ProjectHeader onAddPapers={() => setShowAddPapers(true)} />
          )}

          {/* Project notes panel (library view only) */}
          {activeProjectId && viewMode === 'library' && (() => {
            const project = projects.find(p => p.id === activeProjectId)
            return project ? (
              <ProjectNotesPanel
                projectId={activeProjectId}
                notes={project.project_notes || ''}
              />
            ) : null
          })()}

          {/* View content */}
          {viewMode === 'dashboard' ? (
            <DashboardView />
          ) : viewMode === 'analysis' && activeProjectId ? (
            <AnalysisView projectId={activeProjectId} />
          ) : viewMode === 'matrix' && activeProjectId ? (
            <MatrixView projectId={activeProjectId} />
          ) : (
            <PaperTable />
          )}
        </div>

        {/* Detail panel */}
        <PaperDetail />
      </div>

      {/* Status bar */}
      <StatusBar />

      {/* Drag overlay */}
      {isDragOver && (
        <div className="fixed inset-0 z-50 bg-scholar-navy/20 dark:bg-scholar-navy-light/20 backdrop-blur-sm flex items-center justify-center pointer-events-none">
          <div className="scholar-card p-12 text-center">
            <div className="text-5xl mb-4">+</div>
            <h2 className="text-2xl font-serif text-scholar-navy dark:text-scholar-navy-light">
              Drop PDFs to import
            </h2>
            <p className="text-gray-500 mt-2">
              Files will be extracted, analyzed, and organized
            </p>
          </div>
        </div>
      )}

      {/* Import progress overlay */}
      {isImporting && <ImportOverlay />}

      {/* Settings dialog */}
      {showSettings && <SettingsDialog onClose={() => setShowSettings(false)} />}

      {/* Create project dialog */}
      {showCreateProject && <CreateProjectDialog onClose={() => setShowCreateProject(false)} />}

      {/* Add papers dialog */}
      {showAddPapers && activeProjectId && (
        <AddPapersDialog
          projectId={activeProjectId}
          onClose={() => { setShowAddPapers(false); loadPapers(activeProjectId) }}
        />
      )}

      {/* Librarian dialog */}
      {showLibrarian && (
        <LibrarianDialog
          onClose={() => setShowLibrarian(false)}
          onProjectCreated={(projectId) => {
            setShowLibrarian(false)
            setActiveProject(projectId)
          }}
        />
      )}

      {/* Command palette */}
      {showPalette && (
        <CommandPalette
          papers={papers}
          projects={projects}
          actions={[
            { label: 'Import PDFs', onSelect: importPdfs },
            { label: 'New Project', onSelect: () => setShowCreateProject(true) },
            { label: 'Dashboard', onSelect: setDashboardView },
            { label: 'AI Librarian — Find Relevant Papers', onSelect: () => setShowLibrarian(true) },
            { label: 'Settings', onSelect: () => setShowSettings(true) }
          ]}
          onSelectPaper={(id) => {
            setActiveProject(null)
            selectPaper(id)
          }}
          onSelectProject={(id) => setActiveProject(id)}
          onClose={() => setShowPalette(false)}
        />
      )}
    </div>
  )
}
