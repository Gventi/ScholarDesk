interface AuthorListProps {
  authors: Array<{ name: string; count: number }>
}

export default function AuthorList({ authors }: AuthorListProps) {
  return (
    <div className="scholar-card p-4">
      <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-3">
        Top Authors
      </p>
      {authors.length === 0 ? (
        <p className="text-xs text-gray-400 italic">No author data yet</p>
      ) : (
        <ol className="space-y-1.5">
          {authors.map((author, i) => (
            <li key={author.name} className="flex items-center gap-2">
              <span className="text-[10px] text-gray-400 w-4 text-right shrink-0">{i + 1}</span>
              <span className="text-xs text-gray-700 dark:text-gray-300 flex-1 truncate">
                {author.name}
              </span>
              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-scholar-navy/10 dark:bg-scholar-navy/20 text-scholar-navy dark:text-scholar-navy-light font-medium shrink-0">
                {author.count}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
