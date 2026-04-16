import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, BarChart, Bar, XAxis, YAxis } from 'recharts'
import { AnalysisData } from './AnalysisCard'

const DESIGN_COLORS: Record<string, string> = {
  'Quantitative': '#1B2A4A',
  'Qualitative': '#6B8F71',
  'Mixed Methods': '#C9A84C',
  'Theoretical': '#8B5CF6',
  'Meta-Analysis': '#EF4444',
  'Systematic Review': '#3B82F6',
  'Unknown': '#9CA3AF'
}

interface AnalysisSummaryChartsProps {
  analyses: AnalysisData[]
}

export default function AnalysisSummaryCharts({ analyses }: AnalysisSummaryChartsProps) {
  const extracted = analyses.filter(a => a.is_extracted)
  if (extracted.length === 0) return null

  // Study design distribution
  const designCounts: Record<string, number> = {}
  for (const a of extracted) {
    const design = a.study_design || 'Unknown'
    designCounts[design] = (designCounts[design] || 0) + 1
  }
  const designData = Object.entries(designCounts).map(([name, value]) => ({ name, value }))

  // Relevance rating distribution
  const relevanceCounts = [1, 2, 3, 4, 5].map(r => ({
    rating: `${r}`,
    count: extracted.filter(a => a.relevance_rating === r).length
  }))

  // Theoretical frameworks frequency
  const frameworkCounts: Record<string, number> = {}
  for (const a of extracted) {
    if (a.theoretical_framework && a.theoretical_framework !== 'Not identified') {
      const key = a.theoretical_framework.length > 50
        ? a.theoretical_framework.substring(0, 47) + '...'
        : a.theoretical_framework
      frameworkCounts[key] = (frameworkCounts[key] || 0) + 1
    }
  }
  const topFrameworks = Object.entries(frameworkCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6)

  return (
    <div className="grid grid-cols-3 gap-4 mb-6">
      {/* Study Design Pie */}
      <div className="scholar-card p-4">
        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-3">
          Study Design
        </p>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={designData}
                cx="50%"
                cy="45%"
                outerRadius={55}
                dataKey="value"
                label={({ name, percent }) =>
                  percent > 0.08 ? `${Math.round(percent * 100)}%` : ''
                }
                labelLine={false}
              >
                {designData.map((entry) => (
                  <Cell key={entry.name} fill={DESIGN_COLORS[entry.name] || '#9CA3AF'} />
                ))}
              </Pie>
              <Tooltip contentStyle={{ fontSize: 11 }} />
              <Legend iconSize={8} iconType="circle" wrapperStyle={{ fontSize: 10, paddingTop: 4 }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Relevance Rating Bar */}
      <div className="scholar-card p-4">
        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-3">
          Relevance Ratings
        </p>
        <div className="h-44">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={relevanceCounts} margin={{ top: 5, right: 10, left: -20, bottom: 0 }}>
              <XAxis dataKey="rating" tick={{ fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
              <Tooltip contentStyle={{ fontSize: 11 }} />
              <Bar dataKey="count" fill="#C9A84C" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Theoretical Frameworks */}
      <div className="scholar-card p-4">
        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-3">
          Theoretical Frameworks
        </p>
        {topFrameworks.length === 0 ? (
          <p className="text-xs text-gray-400 italic text-center py-8">No frameworks identified</p>
        ) : (
          <div className="space-y-2">
            {topFrameworks.map(([name, count]) => (
              <div key={name} className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-700 dark:text-gray-300 truncate" title={name}>{name}</p>
                </div>
                <span className="text-xs font-mono text-gray-400 shrink-0">{count}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
