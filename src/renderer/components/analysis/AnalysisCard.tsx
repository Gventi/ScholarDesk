import { Sparkles, Star } from 'lucide-react'

export interface AnalysisData {
  id: string
  project_id: string
  paper_id: string
  study_design?: string
  sample_description?: string
  key_statistics?: string
  qualitative_findings?: string
  theoretical_framework?: string
  relevance_assessment?: string
  relevance_rating?: number
  is_extracted: number
  date_extracted?: string
  paper_title?: string
  paper_authors?: string
  publication_date?: string
}

interface AnalysisCardProps {
  analysis: AnalysisData
  onExtract: (paperId: string) => void
  isExtracting: boolean
}

function RelevanceStars({ rating }: { rating: number }) {
  return (
    <span className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <Star
          key={i}
          className={`w-3.5 h-3.5 ${i <= rating ? 'fill-scholar-gold text-scholar-gold' : 'text-gray-300 dark:text-gray-600'}`}
        />
      ))}
    </span>
  )
}

function FieldRow({ label, value }: { label: string; value?: string }) {
  if (!value || value === 'N/A') return null
  return (
    <div className="flex gap-3 text-sm">
      <span className="text-gray-500 dark:text-gray-400 font-medium w-36 shrink-0">{label}</span>
      <span className="text-gray-700 dark:text-gray-300">{value}</span>
    </div>
  )
}

export default function AnalysisCard({ analysis, onExtract, isExtracting }: AnalysisCardProps) {
  const year = analysis.publication_date?.substring(0, 4)
  const authorDisplay = analysis.paper_authors || 'Unknown'
  const titleSuffix = year ? ` (${year})` : ''

  if (!analysis.is_extracted) {
    return (
      <div className="scholar-card p-4 opacity-60">
        <div className="flex items-center justify-between">
          <div className="min-w-0">
            <h4 className="text-sm font-medium text-gray-800 dark:text-gray-200 truncate">
              {authorDisplay}{titleSuffix}
            </h4>
            <p className="text-xs text-gray-500 truncate">{analysis.paper_title || 'Untitled'}</p>
          </div>
          <button
            onClick={() => onExtract(analysis.paper_id)}
            disabled={isExtracting}
            className="scholar-btn-secondary !py-1 !px-2.5 !text-xs flex items-center gap-1 shrink-0"
          >
            <Sparkles className="w-3 h-3" />
            Analyze
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="scholar-card p-4">
      <div className="flex items-start justify-between mb-3">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold text-scholar-navy dark:text-scholar-navy-light truncate">
            {authorDisplay}{titleSuffix}
          </h4>
          <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{analysis.paper_title || 'Untitled'}</p>
        </div>
        <div className="shrink-0 ml-3">
          <RelevanceStars rating={analysis.relevance_rating || 0} />
        </div>
      </div>

      <div className="space-y-2">
        <FieldRow label="Study Design" value={analysis.study_design} />
        <FieldRow label="Sample" value={analysis.sample_description} />
        <FieldRow label="Key Statistics" value={analysis.key_statistics} />
        <FieldRow label="Qualitative Findings" value={analysis.qualitative_findings} />
        <FieldRow label="Theoretical Framework" value={analysis.theoretical_framework} />
        <FieldRow label="Relevance" value={analysis.relevance_assessment} />
      </div>
    </div>
  )
}
