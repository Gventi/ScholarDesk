import { LucideIcon } from 'lucide-react'

interface StatCardProps {
  label: string
  value: string | number
  icon?: LucideIcon
  sub?: string
}

export default function StatCard({ label, value, icon: Icon, sub }: StatCardProps) {
  return (
    <div className="scholar-card p-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-1">
            {label}
          </p>
          <p className="text-3xl font-serif font-semibold text-scholar-navy dark:text-scholar-navy-light">
            {value}
          </p>
          {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
        </div>
        {Icon && (
          <Icon className="w-6 h-6 text-gray-300 dark:text-gray-600 mt-1" strokeWidth={1.5} />
        )}
      </div>
    </div>
  )
}
