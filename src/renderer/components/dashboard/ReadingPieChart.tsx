import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer } from 'recharts'

const STATUS_COLORS: Record<string, string> = {
  unread: '#6B8F71',
  reading: '#C9A84C',
  read: '#1B2A4A',
  reviewed: '#B85450'
}

interface ReadingPieChartProps {
  byReadStatus: Record<string, number>
}

export default function ReadingPieChart({ byReadStatus }: ReadingPieChartProps) {
  const data = Object.entries(byReadStatus)
    .filter(([, count]) => count > 0)
    .map(([status, count]) => ({ name: status, value: count }))

  if (data.length === 0) {
    return (
      <div className="scholar-card p-4">
        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-3">
          Reading Status
        </p>
        <p className="text-xs text-gray-400 italic text-center py-8">No papers yet</p>
      </div>
    )
  }

  return (
    <div className="scholar-card p-4">
      <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-3">
        Reading Status
      </p>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie
              data={data}
              cx="50%"
              cy="45%"
              outerRadius={60}
              dataKey="value"
              label={({ name, percent }) =>
                percent > 0.05 ? `${Math.round(percent * 100)}%` : ''
              }
              labelLine={false}
            >
              {data.map((entry) => (
                <Cell key={entry.name} fill={STATUS_COLORS[entry.name] || '#9CA3AF'} />
              ))}
            </Pie>
            <Tooltip
              contentStyle={{ fontSize: 11 }}
              formatter={(value: number, name: string) => [value, name]}
            />
            <Legend
              iconSize={8}
              iconType="circle"
              wrapperStyle={{ fontSize: 10, paddingTop: 4 }}
            />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
