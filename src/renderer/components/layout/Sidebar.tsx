import { useLibraryStore, Collection } from '../../stores/library-store'
import { useProjectStore } from '../../stores/project-store'
import ProjectList from '../projects/ProjectList'
import { Library, Star, BookOpen, LayoutDashboard, SearchCheck } from 'lucide-react'

const FILTERS = [
  { id: 'all', label: 'All Papers', Icon: Library },
  { id: 'favorites', label: 'Favorites', Icon: Star },
  { id: 'unread', label: 'Unread', Icon: BookOpen }
] as const

interface SidebarProps {
  onCreateProject: () => void
  onOpenLibrarian: () => void
}

export default function Sidebar({ onCreateProject, onOpenLibrarian }: SidebarProps) {
  const { collections, activeFilter, activeCollectionId, setActiveFilter, setActiveCollection } =
    useLibraryStore()
  const { activeProjectId, viewMode, setActiveProject, setDashboardView } = useProjectStore()

  const handleFilterClick = (filterId: string) => {
    setActiveProject(null)
    setActiveFilter(filterId as 'all' | 'favorites' | 'unread')
  }

  const handleCollectionClick = (id: string) => {
    setActiveProject(null)
    setActiveCollection(id)
  }

  return (
    <div className="w-56 shrink-0 bg-white dark:bg-scholar-dark-surface overflow-y-auto">
      {/* Dashboard button */}
      <div className="px-3 pt-3 pb-1">
        <button
          onClick={setDashboardView}
          className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm transition-colors ${
            viewMode === 'dashboard'
              ? 'bg-scholar-navy/10 dark:bg-scholar-navy-light/15 text-scholar-navy dark:text-scholar-navy-light font-medium'
              : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
          }`}
        >
          <LayoutDashboard className="w-4 h-4 shrink-0" strokeWidth={1.5} />
          Dashboard
        </button>
        <button
          onClick={onOpenLibrarian}
          className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm transition-colors text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800"
        >
          <SearchCheck className="w-4 h-4 shrink-0" strokeWidth={1.5} />
          AI Librarian
        </button>
      </div>

      {/* Projects */}
      <ProjectList onCreateProject={onCreateProject} />

      <div className="mx-3 border-t border-scholar-border dark:border-scholar-dark-border" />

      {/* Quick filters */}
      <div className="p-3">
        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-2 px-2">
          Library
        </p>
        {FILTERS.map((filter) => (
          <button
            key={filter.id}
            onClick={() => handleFilterClick(filter.id)}
            className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm transition-colors ${
              activeFilter === filter.id && !activeCollectionId && !activeProjectId
                ? 'bg-scholar-navy/10 dark:bg-scholar-navy-light/15 text-scholar-navy dark:text-scholar-navy-light font-medium'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
          >
            <filter.Icon className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            {filter.label}
          </button>
        ))}
      </div>

      {/* Collections */}
      <div className="p-3 pt-2">
        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-2 px-2">
          Collections
        </p>
        {collections.map((collection: Collection) => (
          <button
            key={collection.id}
            onClick={() => handleCollectionClick(collection.id)}
            className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-md text-sm transition-colors ${
              activeCollectionId === collection.id && !activeProjectId
                ? 'bg-scholar-navy/10 dark:bg-scholar-navy-light/15 text-scholar-navy dark:text-scholar-navy-light font-medium'
                : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800'
            }`}
          >
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: collection.color || '#6B7280' }}
            />
            <span className="truncate">{collection.name}</span>
            {collection.paper_count != null && collection.paper_count > 0 && (
              <span className="ml-auto text-xs text-gray-400">{collection.paper_count}</span>
            )}
          </button>
        ))}
      </div>
    </div>
  )
}
