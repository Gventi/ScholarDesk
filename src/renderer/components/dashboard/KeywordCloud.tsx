interface KeywordCloudProps {
  keywords: Array<{ word: string; count: number }>
}

export default function KeywordCloud({ keywords }: KeywordCloudProps) {
  if (keywords.length === 0) {
    return (
      <div className="scholar-card p-4">
        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-3">
          Keyword Cloud
        </p>
        <p className="text-xs text-gray-400 italic">
          Summarize papers to see keywords
        </p>
      </div>
    )
  }

  const maxCount = Math.max(...keywords.map(k => k.count))

  const fontSize = (count: number): string => {
    const ratio = count / maxCount
    if (ratio > 0.75) return 'text-lg'
    if (ratio > 0.5) return 'text-base'
    if (ratio > 0.25) return 'text-sm'
    return 'text-xs'
  }

  const opacity = (count: number): string => {
    const ratio = count / maxCount
    if (ratio > 0.75) return 'opacity-100'
    if (ratio > 0.5) return 'opacity-80'
    if (ratio > 0.25) return 'opacity-60'
    return 'opacity-50'
  }

  return (
    <div className="scholar-card p-4">
      <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-3">
        Keyword Cloud
      </p>
      <div className="flex flex-wrap gap-2">
        {keywords.map(kw => (
          <span
            key={kw.word}
            className={`${fontSize(kw.count)} ${opacity(kw.count)} text-scholar-navy dark:text-scholar-navy-light font-medium`}
            title={`${kw.count} paper${kw.count !== 1 ? 's' : ''}`}
          >
            {kw.word}
          </span>
        ))}
      </div>
    </div>
  )
}
