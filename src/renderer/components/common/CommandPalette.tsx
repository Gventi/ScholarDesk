import { useState, useEffect, useRef } from 'react'
import ReactDOM from 'react-dom'
import { Search } from 'lucide-react'
import { Paper } from '../../stores/library-store'
import { Project } from '../../stores/project-store'

interface Action {
  label: string
  onSelect: () => void
}

interface CommandPaletteProps {
  papers: Paper[]
  projects: Project[]
  actions: Action[]
  onSelectPaper: (id: string) => void
  onSelectProject: (id: string) => void
  onClose: () => void
}

interface ResultItem {
  type: 'paper' | 'project' | 'action'
  id: string
  label: string
  sub?: string
  onSelect: () => void
}

export default function CommandPalette({
  papers, projects, actions, onSelectPaper, onSelectProject, onClose
}: CommandPaletteProps) {
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(-1)
  const inputRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const lower = query.toLowerCase()

  const matchedPapers: ResultItem[] = !lower ? [] : papers
    .filter(p => p.title?.toLowerCase().includes(lower) ||
                 p.authors?.some(a => a.family_name.toLowerCase().includes(lower)))
    .slice(0, 5)
    .map(p => ({
      type: 'paper' as const,
      id: p.id,
      label: p.title || 'Untitled',
      sub: p.authors?.map(a => a.family_name).join(', '),
      onSelect: () => { onSelectPaper(p.id); onClose() }
    }))

  const matchedProjects: ResultItem[] = !lower ? [] : projects
    .filter(p => !p.is_archived && p.name.toLowerCase().includes(lower))
    .slice(0, 3)
    .map(p => ({
      type: 'project' as const,
      id: p.id,
      label: p.name,
      sub: p.description,
      onSelect: () => { onSelectProject(p.id); onClose() }
    }))

  const matchedActions: ResultItem[] = actions
    .filter(a => !lower || a.label.toLowerCase().includes(lower))
    .map(a => ({
      type: 'action' as const,
      id: a.label,
      label: a.label,
      onSelect: () => { a.onSelect(); onClose() }
    }))

  const results: ResultItem[] = [...matchedPapers, ...matchedProjects, ...matchedActions]

  useEffect(() => {
    setSelectedIndex(-1)
  }, [query])

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex(i => Math.min(i + 1, results.length - 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex(i => Math.max(i - 1, -1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const item = selectedIndex >= 0 ? results[selectedIndex] : results[0]
      if (item) item.onSelect()
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  const groups: Array<{ title: string; type: ResultItem['type'] }> = [
    { title: 'Papers', type: 'paper' },
    { title: 'Projects', type: 'project' },
    { title: 'Actions', type: 'action' }
  ]

  const content = (
    <div
      className="fixed inset-0 z-[100] flex items-start justify-center pt-20 bg-black/30 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-[600px] scholar-card overflow-hidden shadow-2xl"
        onClick={e => e.stopPropagation()}
      >
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-scholar-border dark:border-scholar-dark-border">
          <Search className="w-4 h-4 text-gray-400 shrink-0" />
          <input
            ref={inputRef}
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search papers, projects, or actions…"
            className="flex-1 text-sm bg-transparent outline-none text-gray-800 dark:text-gray-200 placeholder:text-gray-400"
          />
          <kbd className="text-[10px] text-gray-400 border border-gray-200 dark:border-gray-700 rounded px-1.5 py-0.5 font-mono">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div ref={listRef} className="max-h-[400px] overflow-y-auto">
          {results.length === 0 && query ? (
            <p className="text-sm text-gray-400 text-center py-8">No results for "{query}"</p>
          ) : (
            groups.map(group => {
              const groupItems = results.filter(r => r.type === group.type)
              if (groupItems.length === 0) return null
              return (
                <div key={group.type}>
                  <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium px-4 py-2 bg-gray-50 dark:bg-gray-800/40">
                    {group.title}
                  </p>
                  {groupItems.map((item, localIdx) => {
                    const globalIdx = results.indexOf(item)
                    const isSelected = globalIdx === selectedIndex
                    return (
                      <button
                        key={item.id}
                        onClick={item.onSelect}
                        onMouseEnter={() => setSelectedIndex(globalIdx)}
                        className={`w-full text-left px-4 py-2.5 flex flex-col transition-colors ${
                          isSelected
                            ? 'bg-scholar-navy/10 dark:bg-scholar-navy/20'
                            : 'hover:bg-gray-50 dark:hover:bg-gray-800/40'
                        }`}
                      >
                        <span className="text-sm text-gray-800 dark:text-gray-200 truncate">{item.label}</span>
                        {item.sub && (
                          <span className="text-xs text-gray-400 truncate mt-0.5">{item.sub}</span>
                        )}
                      </button>
                    )
                  })}
                </div>
              )
            })
          )}

          {!query && (
            <div className="px-4 py-6 text-center">
              <p className="text-sm text-gray-400">Start typing to search…</p>
              <p className="text-xs text-gray-300 dark:text-gray-600 mt-1">
                Ctrl+K to open • Ctrl+I to import • Ctrl+Shift+N new project
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )

  return ReactDOM.createPortal(content, document.body)
}
