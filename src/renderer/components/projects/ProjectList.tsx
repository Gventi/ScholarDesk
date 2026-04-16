import { useState } from 'react'
import { useProjectStore, Project } from '../../stores/project-store'
import { Plus, FolderOpen, Archive, ChevronRight } from 'lucide-react'

interface ProjectListProps {
  onCreateProject: () => void
}

export default function ProjectList({ onCreateProject }: ProjectListProps) {
  const { projects, activeProjectId, setActiveProject } = useProjectStore()
  const [showArchived, setShowArchived] = useState(false)

  const activeProjects = projects.filter(p => !p.is_archived)
  const archivedProjects = projects.filter(p => p.is_archived)

  return (
    <div className="p-3 pb-1">
      <div className="flex items-center justify-between mb-2 px-2">
        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium">
          Projects
        </p>
        <button
          onClick={onCreateProject}
          className="text-gray-400 hover:text-scholar-navy dark:hover:text-scholar-navy-light transition-colors"
          title="New Project"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      {activeProjects.map((project: Project) => (
        <button
          key={project.id}
          onClick={() => setActiveProject(project.id)}
          className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm transition-colors ${
            activeProjectId === project.id
              ? 'bg-scholar-gold/15 text-scholar-gold-dark dark:text-scholar-gold font-medium'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
          }`}
        >
          <FolderOpen className="w-4 h-4 shrink-0" strokeWidth={1.5} />
          <span className="truncate">{project.name}</span>
          {project.paper_count != null && project.paper_count > 0 && (
            <span className="ml-auto text-xs text-gray-400">{project.paper_count}</span>
          )}
        </button>
      ))}

      {activeProjects.length === 0 && (
        <p className="px-2 py-1.5 text-xs text-gray-400 italic">No projects yet</p>
      )}

      {archivedProjects.length > 0 && (
        <button
          onClick={() => setShowArchived(!showArchived)}
          className="w-full flex items-center gap-2 px-2 py-1 mt-1 text-xs text-gray-400 hover:text-gray-600 transition-colors"
        >
          <ChevronRight className={`w-3 h-3 transition-transform ${showArchived ? 'rotate-90' : ''}`} />
          Archived ({archivedProjects.length})
        </button>
      )}

      {showArchived && archivedProjects.map((project: Project) => (
        <button
          key={project.id}
          onClick={() => setActiveProject(project.id)}
          className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
        >
          <Archive className="w-4 h-4 shrink-0" strokeWidth={1.5} />
          <span className="truncate opacity-60">{project.name}</span>
        </button>
      ))}
    </div>
  )
}
