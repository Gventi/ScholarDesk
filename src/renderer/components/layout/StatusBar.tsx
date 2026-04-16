import { useLibraryStore } from '../../stores/library-store'

export default function StatusBar() {
  const { papers, isImporting } = useLibraryStore()

  return (
    <div className="h-7 flex items-center px-4 text-xs text-gray-500 dark:text-gray-400 bg-white dark:bg-scholar-dark-surface border-t border-scholar-border dark:border-scholar-dark-border shrink-0 select-none">
      <span>
        {papers.length} {papers.length === 1 ? 'paper' : 'papers'}
      </span>
      {isImporting && (
        <span className="ml-4 flex items-center gap-1.5">
          <span className="w-2 h-2 bg-scholar-gold rounded-full animate-pulse" />
          Importing...
        </span>
      )}
      <span className="ml-auto text-gray-400">ScholarDesk v1.0.0</span>
    </div>
  )
}
