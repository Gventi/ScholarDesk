import { useState, useCallback } from 'react'
import { useLibraryStore } from '../../stores/library-store'
import { Search, X, Plus, Settings } from 'lucide-react'

interface ToolbarProps {
  onOpenSettings: () => void
}

export default function Toolbar({ onOpenSettings }: ToolbarProps) {
  const { searchQuery, setSearchQuery, importPdfs } = useLibraryStore()
  const [localSearch, setLocalSearch] = useState(searchQuery)

  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setLocalSearch(e.target.value)
    },
    []
  )

  const handleSearchSubmit = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        setSearchQuery(localSearch)
      }
    },
    [localSearch, setSearchQuery]
  )

  const handleClearSearch = useCallback(() => {
    setLocalSearch('')
    setSearchQuery('')
  }, [setSearchQuery])

  return (
    <div className="h-14 flex items-center px-4 gap-4 bg-white dark:bg-scholar-dark-surface border-b border-scholar-border dark:border-scholar-dark-border shrink-0">
      {/* App name */}
      <h1 className="text-lg font-serif font-semibold text-scholar-navy dark:text-scholar-navy-light tracking-tight select-none">
        ScholarDesk
      </h1>

      {/* Search */}
      <div className="flex-1 max-w-xl relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={localSearch}
          onChange={handleSearchChange}
          onKeyDown={handleSearchSubmit}
          placeholder="Search papers, authors, content..."
          className="scholar-input w-full pl-10 pr-8"
        />
        {localSearch && (
          <button
            onClick={handleClearSearch}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Actions */}
      <button onClick={importPdfs} className="scholar-btn-primary">
        <Plus className="w-4 h-4" />
        Import
      </button>

      <button onClick={onOpenSettings} className="scholar-btn-secondary !px-3">
        <Settings className="w-4 h-4" />
      </button>
    </div>
  )
}
