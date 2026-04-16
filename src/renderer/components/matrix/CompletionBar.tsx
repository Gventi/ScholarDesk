interface CompletionBarProps {
  filled: number
  total: number
  className?: string
}

export default function CompletionBar({ filled, total, className = '' }: CompletionBarProps) {
  if (total === 0) return null
  const pct = Math.round((filled / total) * 100)

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="flex-1 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            pct === 100
              ? 'bg-green-500'
              : pct > 50
                ? 'bg-scholar-gold'
                : 'bg-scholar-navy dark:bg-scholar-navy-light'
          }`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[10px] text-gray-500 tabular-nums whitespace-nowrap">
        {filled}/{total}
      </span>
    </div>
  )
}
