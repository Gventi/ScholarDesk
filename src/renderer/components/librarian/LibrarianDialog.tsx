import { useState, useEffect, useCallback } from 'react'
import { Search, Loader2, X, Check, Copy, ArrowRight, BookOpen } from 'lucide-react'
import { useProjectStore } from '../../stores/project-store'

interface RelevanceResult {
  paperId: string
  score: number
  rationale: string
  title?: string
}

interface SearchStrings {
  pubmed: string
  psycinfo: string
  googleScholar: string
  concepts: string[]
}

interface LibrarianDialogProps {
  onClose: () => void
  onProjectCreated: (projectId: string) => void
}

type Phase = 'input' | 'scanning' | 'results' | 'done'

function ScoreBadge({ score }: { score: number }) {
  const colors = {
    5: 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400',
    4: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400',
    3: 'bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400',
    2: 'bg-gray-100 text-gray-500 dark:bg-gray-800 dark:text-gray-400',
    1: 'bg-gray-100 text-gray-400 dark:bg-gray-800 dark:text-gray-500'
  }
  return (
    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${colors[score as keyof typeof colors] || colors[1]}`}>
      {score}/5
    </span>
  )
}

function CopyBlock({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false)

  const handleCopy = () => {
    navigator.clipboard.writeText(value)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (!value) return null

  return (
    <div className="mb-3">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs font-medium text-gray-600 dark:text-gray-300">{label}</span>
        <button
          onClick={handleCopy}
          className="text-xs text-gray-400 hover:text-scholar-navy dark:hover:text-scholar-navy-light flex items-center gap-1 transition-colors"
        >
          {copied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="text-xs bg-gray-50 dark:bg-gray-800/50 border border-scholar-border dark:border-scholar-dark-border rounded-md p-2.5 whitespace-pre-wrap break-words font-mono leading-relaxed">
        {value}
      </pre>
    </div>
  )
}

export default function LibrarianDialog({ onClose, onProjectCreated }: LibrarianDialogProps) {
  const { loadProjects } = useProjectStore()
  const [phase, setPhase] = useState<Phase>('input')
  const [question, setQuestion] = useState('')
  const [scanId, setScanId] = useState<string | null>(null)
  const [progress, setProgress] = useState({ done: 0, total: 0 })
  const [totalPapers, setTotalPapers] = useState(0)
  const [results, setResults] = useState<RelevanceResult[]>([])
  const [searchStrings, setSearchStrings] = useState<SearchStrings>({ pubmed: '', psycinfo: '', googleScholar: '', concepts: [] })
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [projectName, setProjectName] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null)

  // Register listeners
  useEffect(() => {
    window.api.on.librarianScanProgress((payload) => {
      setProgress({ done: payload.done, total: payload.total })
    })
    window.api.on.librarianScanComplete((payload) => {
      const r = payload.results as RelevanceResult[]
      const ss = payload.searchStrings as SearchStrings
      setResults(r)
      setSearchStrings(ss)
      // Auto-select papers with score >= 3
      const matched = new Set(r.filter(p => p.score >= 3).map(p => p.paperId))
      setSelectedIds(matched)
      setPhase('results')
    })
  }, [])

  const handleScan = useCallback(async () => {
    if (!question.trim()) return

    const aiConfigured = await window.api.ai.isConfigured()
    if (!aiConfigured) {
      alert('Please configure your AI API key in Settings first.')
      return
    }

    setPhase('scanning')
    setProjectName(question.trim().substring(0, 60))
    const { scanId: id, totalPapers: total } = await window.api.librarian.scan(question.trim())
    setScanId(id)
    setTotalPapers(total)
  }, [question])

  const handleCancel = useCallback(() => {
    if (scanId) {
      window.api.librarian.cancelScan(scanId)
    }
    setPhase('input')
  }, [scanId])

  const togglePaper = (paperId: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev)
      if (next.has(paperId)) next.delete(paperId)
      else next.add(paperId)
      return next
    })
  }

  const handleCreateProject = async () => {
    if (!projectName.trim()) return
    setIsCreating(true)
    try {
      const project = await window.api.librarian.createProjectWithPapers({
        name: projectName.trim(),
        researchFocus: question.trim(),
        paperIds: [...selectedIds],
        searchStrings: {
          pubmed: searchStrings.pubmed,
          psycinfo: searchStrings.psycinfo,
          googleScholar: searchStrings.googleScholar
        }
      }) as { id: string }
      await loadProjects()
      setCreatedProjectId(project.id)
      setPhase('done')
    } finally {
      setIsCreating(false)
    }
  }

  const matchedCount = results.filter(r => r.score >= 3).length

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="scholar-card w-full max-w-3xl max-h-[85vh] flex flex-col mx-4">
        {/* Header */}
        <div className="flex items-center justify-between p-5 pb-3">
          <div className="flex items-center gap-2.5">
            <Search className="w-5 h-5 text-scholar-navy dark:text-scholar-navy-light" />
            <h2 className="text-lg font-serif font-semibold text-scholar-navy dark:text-scholar-navy-light">
              AI Librarian
            </h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-5 pb-5">
          {/* Phase 1: Input */}
          {phase === 'input' && (
            <div className="space-y-4">
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Enter a research question and the AI will scan your entire library to find relevant papers
                and generate search strings for finding new ones.
              </p>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Research Question
                </label>
                <textarea
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  placeholder="e.g., What is the relationship between social media use and adolescent mental health?"
                  className="scholar-input w-full h-24 resize-none"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) handleScan()
                  }}
                />
              </div>
              <div className="flex justify-end">
                <button
                  onClick={handleScan}
                  disabled={!question.trim()}
                  className="scholar-btn-primary disabled:opacity-50 flex items-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  Scan Library
                </button>
              </div>
            </div>
          )}

          {/* Phase 2: Scanning */}
          {phase === 'scanning' && (
            <div className="flex flex-col items-center justify-center py-12">
              <Loader2 className="w-10 h-10 animate-spin text-scholar-navy dark:text-scholar-navy-light mb-4" />
              <p className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                Scanning {totalPapers} papers...
              </p>
              <p className="text-xs text-gray-400 mb-4">
                Batch {progress.done} of {progress.total || '...'}
              </p>
              <div className="w-64 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-scholar-navy dark:bg-scholar-navy-light rounded-full transition-all"
                  style={{ width: progress.total ? `${(progress.done / progress.total) * 100}%` : '0%' }}
                />
              </div>
              <button
                onClick={handleCancel}
                className="mt-4 text-xs text-gray-400 hover:text-red-500 transition-colors"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Phase 3: Results */}
          {phase === 'results' && (
            <div className="space-y-5">
              {/* Summary */}
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Found <strong className="text-scholar-navy dark:text-scholar-navy-light">{matchedCount}</strong> relevant
                papers out of {results.length} scanned.
              </div>

              {/* Project name */}
              <div>
                <label className="block text-xs font-medium text-gray-500 dark:text-gray-400 mb-1">
                  Project Name
                </label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="scholar-input w-full"
                />
              </div>

              {/* Papers list */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    Matched Papers ({selectedIds.size} selected)
                  </p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setSelectedIds(new Set(results.filter(r => r.score >= 3).map(r => r.paperId)))}
                      className="text-[10px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      Select Relevant
                    </button>
                    <button
                      onClick={() => setSelectedIds(new Set())}
                      className="text-[10px] text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <div className="max-h-56 overflow-y-auto border border-scholar-border dark:border-scholar-dark-border rounded-lg divide-y divide-scholar-border/50 dark:divide-scholar-dark-border/50">
                  {results.filter(r => r.score >= 2).map((r) => (
                    <label
                      key={r.paperId}
                      className="flex items-start gap-3 px-3 py-2 hover:bg-gray-50 dark:hover:bg-gray-800/30 cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={selectedIds.has(r.paperId)}
                        onChange={() => togglePaper(r.paperId)}
                        className="mt-0.5 rounded border-gray-300 text-scholar-navy focus:ring-scholar-navy"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm text-gray-800 dark:text-gray-200 truncate">
                            {r.title || 'Untitled'}
                          </span>
                          <ScoreBadge score={r.score} />
                        </div>
                        <p className="text-xs text-gray-400 mt-0.5">{r.rationale}</p>
                      </div>
                    </label>
                  ))}
                  {results.filter(r => r.score >= 2).length === 0 && (
                    <p className="text-xs text-gray-400 italic text-center py-4">
                      No relevant papers found in your library.
                    </p>
                  )}
                </div>
              </div>

              {/* Search strings */}
              {(searchStrings.pubmed || searchStrings.psycinfo || searchStrings.googleScholar) && (
                <div>
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-2">
                    Search Strings for Finding New Papers
                  </p>
                  <CopyBlock label="PubMed" value={searchStrings.pubmed} />
                  <CopyBlock label="PsycINFO" value={searchStrings.psycinfo} />
                  <CopyBlock label="Google Scholar" value={searchStrings.googleScholar} />
                  {searchStrings.concepts.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {searchStrings.concepts.map((c, i) => (
                        <span key={i} className="text-[10px] px-2 py-0.5 rounded-full bg-scholar-gold/10 text-scholar-gold-dark dark:text-scholar-gold border border-scholar-gold/20">
                          {c}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Create button */}
              <div className="flex justify-end gap-3 pt-2">
                <button onClick={onClose} className="scholar-btn-secondary">
                  Cancel
                </button>
                <button
                  onClick={handleCreateProject}
                  disabled={!projectName.trim() || isCreating}
                  className="scholar-btn-primary disabled:opacity-50 flex items-center gap-2"
                >
                  {isCreating ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <ArrowRight className="w-4 h-4" />
                  )}
                  {isCreating ? 'Creating...' : `Create Project (${selectedIds.size} papers)`}
                </button>
              </div>
            </div>
          )}

          {/* Phase 4: Done */}
          {phase === 'done' && (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center mb-4">
                <Check className="w-6 h-6 text-green-600 dark:text-green-400" />
              </div>
              <h3 className="text-lg font-serif font-semibold text-scholar-navy dark:text-scholar-navy-light mb-1">
                Project Created
              </h3>
              <p className="text-sm text-gray-500 mb-6">
                {selectedIds.size} papers added to "{projectName}"
              </p>
              <button
                onClick={() => {
                  if (createdProjectId) onProjectCreated(createdProjectId)
                  onClose()
                }}
                className="scholar-btn-primary flex items-center gap-2"
              >
                <BookOpen className="w-4 h-4" />
                Open Project
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
