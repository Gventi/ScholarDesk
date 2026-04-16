import { useLibraryStore } from '../../stores/library-store'
import { Check, X, AlertTriangle } from 'lucide-react'

const STEP_LABELS: Record<string, string> = {
  copying: 'Copying file...',
  extracting: 'Extracting metadata...',
  'doi-lookup': 'Looking up DOI...',
  'ai-summary': 'Generating AI summary...',
  done: 'Complete',
  error: 'Error',
  duplicate: 'Duplicate found'
}

export default function ImportOverlay() {
  const { importProgress } = useLibraryStore()

  return (
    <div className="fixed inset-0 z-40 bg-black/30 backdrop-blur-sm flex items-center justify-center">
      <div className="scholar-card w-[480px] max-h-[400px] overflow-hidden flex flex-col">
        <div className="p-4 border-b border-scholar-border dark:border-scholar-dark-border">
          <h2 className="font-serif text-lg font-semibold text-scholar-navy dark:text-scholar-navy-light">
            Importing Papers
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Extracting metadata, looking up DOIs, and generating summaries...
          </p>
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-2">
          {importProgress.map((p, i) => (
            <div key={i} className="flex items-center gap-3 text-sm">
              {p.step === 'done' ? (
                <Check className="w-4 h-4 text-green-500 shrink-0" />
              ) : p.step === 'error' ? (
                <X className="w-4 h-4 text-red-500 shrink-0" />
              ) : p.step === 'duplicate' ? (
                <AlertTriangle className="w-4 h-4 text-yellow-500 shrink-0" />
              ) : (
                <span className="w-4 h-4 border-2 border-scholar-navy/30 border-t-scholar-navy rounded-full animate-spin shrink-0" />
              )}
              <span className="truncate text-gray-700 dark:text-gray-300 flex-1">{p.file}</span>
              <span className="text-xs text-gray-400 shrink-0">
                {STEP_LABELS[p.step] || p.step}
              </span>
            </div>
          ))}
          {importProgress.length === 0 && (
            <div className="text-center text-gray-400 py-8">
              <span className="w-6 h-6 border-2 border-scholar-navy/30 border-t-scholar-navy rounded-full animate-spin inline-block" />
              <p className="mt-3 text-sm">Preparing import...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
