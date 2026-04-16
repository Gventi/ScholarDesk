import { useRef } from 'react'
import { useLibraryStore, Paper } from '../../stores/library-store'
import { BookOpen, ChevronUp, ChevronDown } from 'lucide-react'
import BatchActionBar from './BatchActionBar'

function formatAuthors(paper: Paper): string {
  if (!paper.authors || paper.authors.length === 0) return 'Unknown'
  const sorted = [...paper.authors].sort((a, b) => a.position - b.position)
  if (sorted.length === 1) {
    return sorted[0].family_name
  }
  if (sorted.length === 2) {
    return `${sorted[0].family_name} & ${sorted[1].family_name}`
  }
  return `${sorted[0].family_name} et al.`
}

function formatYear(date?: string): string {
  if (!date) return '--'
  return date.substring(0, 4)
}

function ReadStatusDot({ status }: { status: string }) {
  const color =
    status === 'reviewed'
      ? 'bg-scholar-sage'
      : status === 'read'
        ? 'bg-green-400'
        : status === 'reading'
          ? 'bg-scholar-gold'
          : 'bg-gray-300 dark:bg-gray-600'
  return <span className={`w-2 h-2 rounded-full ${color}`} title={status} />
}

export default function PaperTable() {
  const { papers, selectedPaperId, selectPaper, sortField, sortDirection, setSort, selectedPaperIds, toggleSelectPaper, selectAllPapers, clearSelection, setSelectedPaperIds } =
    useLibraryStore()
  const lastClickedRef = useRef<number>(-1)

  const sortedPapers = [...papers].sort((a, b) => {
    const dir = sortDirection === 'asc' ? 1 : -1
    const aVal = (a as Record<string, unknown>)[sortField] ?? ''
    const bVal = (b as Record<string, unknown>)[sortField] ?? ''
    if (aVal < bVal) return -1 * dir
    if (aVal > bVal) return 1 * dir
    return 0
  })

  const handleSort = (field: string) => {
    if (sortField === field) {
      setSort(field, sortDirection === 'asc' ? 'desc' : 'asc')
    } else {
      setSort(field, field === 'title' ? 'asc' : 'desc')
    }
  }

  const SortIcon = ({ field }: { field: string }) => {
    if (sortField !== field) return null
    return sortDirection === 'asc'
      ? <ChevronUp className="w-3 h-3 ml-1 inline" />
      : <ChevronDown className="w-3 h-3 ml-1 inline" />
  }

  const handleCheckboxClick = (paperId: string, index: number, shiftKey: boolean) => {
    if (shiftKey && lastClickedRef.current >= 0) {
      const start = Math.min(lastClickedRef.current, index)
      const end = Math.max(lastClickedRef.current, index)
      const rangeIds = sortedPapers.slice(start, end + 1).map(p => p.id)
      const current = new Set(selectedPaperIds)
      rangeIds.forEach(id => current.add(id))
      setSelectedPaperIds([...current])
    } else {
      toggleSelectPaper(paperId)
    }
    lastClickedRef.current = index
  }

  const allSelected = papers.length > 0 && selectedPaperIds.length === papers.length

  if (papers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-gray-400 dark:text-gray-500">
        <BookOpen className="w-16 h-16 mb-4" strokeWidth={1} />
        <h3 className="font-serif text-lg mb-1">No papers yet</h3>
        <p className="text-sm">Drop PDFs here or click Import to get started</p>
      </div>
    )
  }

  return (
    <div className="h-full overflow-auto relative">
      <table className="w-full text-sm">
        <thead className="sticky top-0 bg-gray-50 dark:bg-gray-800/50 z-10">
          <tr className="text-left text-xs text-gray-500 dark:text-gray-400 uppercase tracking-wider">
            <th className="w-10 px-3 py-2.5">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={() => allSelected ? clearSelection() : selectAllPapers()}
                className="rounded border-gray-300 text-scholar-navy focus:ring-scholar-navy"
              />
            </th>
            <th className="w-6 px-3 py-2.5" />
            <th
              className="px-3 py-2.5 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none"
              onClick={() => handleSort('title')}
            >
              Title <SortIcon field="title" />
            </th>
            <th
              className="px-3 py-2.5 w-40 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none"
              onClick={() => handleSort('authors')}
            >
              Authors
            </th>
            <th
              className="px-3 py-2.5 w-16 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none"
              onClick={() => handleSort('publication_date')}
            >
              Year <SortIcon field="publication_date" />
            </th>
            <th className="px-3 py-2.5 w-36">Journal</th>
            <th
              className="px-3 py-2.5 w-28 cursor-pointer hover:text-gray-700 dark:hover:text-gray-200 select-none"
              onClick={() => handleSort('date_added')}
            >
              Added <SortIcon field="date_added" />
            </th>
          </tr>
        </thead>
        <tbody>
          {sortedPapers.map((paper, index) => (
            <tr
              key={paper.id}
              onClick={() => selectPaper(paper.id)}
              onDoubleClick={() => window.api.file.openPdf(paper.id)}
              className={`cursor-pointer border-b border-scholar-border/50 dark:border-scholar-dark-border/50 transition-colors ${
                selectedPaperIds.includes(paper.id)
                  ? 'bg-scholar-gold/5 dark:bg-scholar-gold/10'
                  : selectedPaperId === paper.id
                    ? 'bg-scholar-navy/5 dark:bg-scholar-navy-light/10'
                    : 'hover:bg-gray-50 dark:hover:bg-gray-800/30'
              }`}
            >
              <td className="px-3 py-2.5" onClick={(e) => e.stopPropagation()}>
                <input
                  type="checkbox"
                  checked={selectedPaperIds.includes(paper.id)}
                  onChange={(e) => handleCheckboxClick(paper.id, index, (e.nativeEvent as MouseEvent).shiftKey)}
                  className="rounded border-gray-300 text-scholar-navy focus:ring-scholar-navy"
                />
              </td>
              <td className="px-3 py-2.5">
                <ReadStatusDot status={paper.read_status} />
              </td>
              <td className="px-3 py-2.5">
                <div className="font-medium text-gray-900 dark:text-gray-100 truncate max-w-md">
                  {paper.title || 'Untitled'}
                </div>
                {paper.ai_category && (
                  <span className="text-[10px] text-scholar-gold dark:text-scholar-gold-light mt-0.5 block">
                    {paper.ai_category}
                  </span>
                )}
              </td>
              <td className="px-3 py-2.5 text-gray-600 dark:text-gray-400 truncate">
                {formatAuthors(paper)}
              </td>
              <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400 font-mono text-xs">
                {formatYear(paper.publication_date)}
              </td>
              <td className="px-3 py-2.5 text-gray-500 dark:text-gray-400 truncate text-xs">
                {paper.journal || '--'}
              </td>
              <td className="px-3 py-2.5 text-gray-400 text-xs">
                {paper.date_added ? new Date(paper.date_added).toLocaleDateString() : '--'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <BatchActionBar />
    </div>
  )
}
