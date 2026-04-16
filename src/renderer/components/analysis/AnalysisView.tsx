import { useState, useEffect, useCallback } from 'react'
import { Sparkles, X, Loader2 } from 'lucide-react'
import AnalysisCard, { AnalysisData } from './AnalysisCard'
import AnalysisSummaryCharts from './AnalysisSummaryCharts'
import { useLibraryStore } from '../../stores/library-store'

interface AnalysisViewProps {
  projectId: string
}

export default function AnalysisView({ projectId }: AnalysisViewProps) {
  const { papers } = useLibraryStore()
  const [analyses, setAnalyses] = useState<AnalysisData[]>([])
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null)
  const [extractingPaperId, setExtractingPaperId] = useState<string | null>(null)

  const loadData = useCallback(async () => {
    const data = (await window.api.analysis.getData(projectId)) as AnalysisData[]
    // Merge in papers that don't have analyses yet
    const analyzedPaperIds = new Set(data.map(a => a.paper_id))
    const unanalyzed: AnalysisData[] = papers
      .filter(p => !analyzedPaperIds.has(p.id))
      .map(p => ({
        id: '',
        project_id: projectId,
        paper_id: p.id,
        is_extracted: 0,
        paper_title: p.title,
        paper_authors: p.authors?.map(a => a.family_name).join(', '),
        publication_date: p.publication_date
      }))
    setAnalyses([...data, ...unanalyzed])
  }, [projectId, papers])

  useEffect(() => {
    loadData()
  }, [loadData])

  useEffect(() => {
    window.api.on.analysisProgress((payload) => {
      if (payload.projectId !== projectId) return
      if (payload.done === -1) {
        // Batch complete
        setBatchProgress(null)
        loadData()
      } else {
        setBatchProgress({ done: payload.done, total: payload.total })
        // Reload data periodically to show results
        if (payload.done % 2 === 0 || payload.done === payload.total) {
          loadData()
        }
      }
    })
  }, [projectId, loadData])

  const handleAnalyzeAll = async () => {
    setBatchProgress({ done: 0, total: papers.length })
    await window.api.analysis.extractAll(projectId)
  }

  const handleCancel = async () => {
    await window.api.analysis.cancelExtract(projectId)
    setBatchProgress(null)
  }

  const handleExtractSingle = async (paperId: string) => {
    setExtractingPaperId(paperId)
    try {
      await window.api.analysis.extract(projectId, paperId)
      await loadData()
    } finally {
      setExtractingPaperId(null)
    }
  }

  const extractedCount = analyses.filter(a => a.is_extracted).length
  const extracted = analyses.filter(a => a.is_extracted)

  return (
    <div className="flex-1 overflow-auto p-4">
      {/* Toolbar */}
      <div className="flex items-center gap-3 mb-4">
        <h3 className="text-sm font-semibold text-scholar-navy dark:text-scholar-navy-light">
          Analysis
        </h3>
        <span className="text-xs text-gray-400">
          {extractedCount} of {analyses.length} papers analyzed
        </span>
        <div className="flex-1" />

        {batchProgress ? (
          <div className="flex items-center gap-3">
            <Loader2 className="w-4 h-4 animate-spin text-scholar-gold" />
            <span className="text-xs text-gray-500">
              Analyzing {batchProgress.done}/{batchProgress.total}...
            </span>
            <div className="w-32 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
              <div
                className="h-full bg-scholar-gold rounded-full transition-all"
                style={{ width: `${(batchProgress.done / batchProgress.total) * 100}%` }}
              />
            </div>
            <button onClick={handleCancel} className="text-gray-400 hover:text-red-500 transition-colors">
              <X className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={handleAnalyzeAll}
            disabled={analyses.length === 0}
            className="scholar-btn-primary !py-1.5 !px-3 !text-xs flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Analyze All
          </button>
        )}
      </div>

      {/* Summary Charts */}
      <AnalysisSummaryCharts analyses={extracted} />

      {/* Analysis Cards */}
      {analyses.length === 0 ? (
        <div className="text-center py-12 text-gray-400">
          <Sparkles className="w-12 h-12 mx-auto mb-3" strokeWidth={1} />
          <p className="text-sm">No papers in this project yet.</p>
          <p className="text-xs mt-1">Add papers to get started with analysis.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {analyses
            .sort((a, b) => {
              // Extracted first, then by relevance rating desc
              if (a.is_extracted !== b.is_extracted) return b.is_extracted - a.is_extracted
              return (b.relevance_rating || 0) - (a.relevance_rating || 0)
            })
            .map(analysis => (
              <AnalysisCard
                key={analysis.paper_id}
                analysis={analysis}
                onExtract={handleExtractSingle}
                isExtracting={extractingPaperId === analysis.paper_id || !!batchProgress}
              />
            ))}
        </div>
      )}
    </div>
  )
}
