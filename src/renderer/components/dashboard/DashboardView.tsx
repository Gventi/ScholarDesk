import { useEffect, useState } from 'react'
import { Library, Star, Calendar, TrendingUp, RefreshCw } from 'lucide-react'
import StatCard from './StatCard'
import CategoryChart from './CategoryChart'
import YearHistogram from './YearHistogram'
import ReadingPieChart from './ReadingPieChart'
import AuthorList from './AuthorList'
import KeywordCloud from './KeywordCloud'
interface LibraryStats {
  total: number
  byReadStatus: Record<string, number>
  byCategory: Array<{ category: string; count: number }>
  byYear: Array<{ year: string; count: number }>
  topAuthors: Array<{ name: string; count: number }>
  topKeywords: Array<{ word: string; count: number }>
  importedThisMonth: number
  averageRating: number
}

export default function DashboardView() {
  const [stats, setStats] = useState<LibraryStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  const loadStats = async () => {
    setIsLoading(true)
    try {
      const data = (await window.api.stats.getLibrary()) as LibraryStats
      setStats(data)
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    loadStats()
  }, [])

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-sm text-gray-400">Loading dashboard…</p>
      </div>
    )
  }

  if (!stats) return null

  const readCount = stats.byReadStatus['read'] || 0
  const reviewedCount = stats.byReadStatus['reviewed'] || 0
  const ratedPapers = Object.values(stats.byReadStatus).reduce((a, b) => a + b, 0)

  return (
    <div className="flex-1 overflow-y-auto bg-scholar-cream dark:bg-scholar-dark-bg">
      <div className="p-6 max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-serif font-semibold text-gray-900 dark:text-gray-100">
            Library Dashboard
          </h1>
          <button
            onClick={loadStats}
            className="flex items-center gap-1.5 text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            <RefreshCw className="w-3 h-3" /> Refresh
          </button>
        </div>

        {/* Stat cards — 2×2 grid */}
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Total Papers"
            value={stats.total}
            icon={Library}
          />
          <StatCard
            label="Read / Reviewed"
            value={readCount + reviewedCount}
            icon={TrendingUp}
            sub={`of ${stats.total} total`}
          />
          <StatCard
            label="Added This Month"
            value={stats.importedThisMonth}
            icon={Calendar}
          />
          <StatCard
            label="Avg Rating"
            value={stats.averageRating > 0 ? `${stats.averageRating}/5` : '—'}
            icon={Star}
            sub={stats.averageRating > 0 ? `${ratedPapers} rated` : 'No ratings yet'}
          />
        </div>

        {/* Row: Category chart + Reading pie */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <CategoryChart data={stats.byCategory} />
          <ReadingPieChart byReadStatus={stats.byReadStatus} />
        </div>

        {/* Year histogram — full width */}
        <YearHistogram data={stats.byYear} />

        {/* Row: Author list + Keyword cloud */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <AuthorList authors={stats.topAuthors} />
          <KeywordCloud keywords={stats.topKeywords} />
        </div>
      </div>
    </div>
  )
}
