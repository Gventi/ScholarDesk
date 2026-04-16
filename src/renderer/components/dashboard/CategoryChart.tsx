import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

interface CategoryChartProps {
  data: Array<{ category: string; count: number }>
}

export default function CategoryChart({ data }: CategoryChartProps) {
  if (data.length === 0) {
    return (
      <div className="scholar-card p-4">
        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-3">
          By Category
        </p>
        <p className="text-xs text-gray-400 italic text-center py-8">
          Summarize papers to see categories
        </p>
      </div>
    )
  }

  return (
    <div className="scholar-card p-4">
      <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-3">
        By Category
      </p>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ left: 8, right: 16, top: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#E5E7EB" />
            <XAxis type="number" tick={{ fontSize: 10 }} />
            <YAxis
              type="category"
              dataKey="category"
              tick={{ fontSize: 10 }}
              width={110}
              tickFormatter={v => v.length > 14 ? v.substring(0, 14) + '…' : v}
            />
            <Tooltip
              contentStyle={{ fontSize: 11 }}
              formatter={(value: number) => [value, 'Papers']}
            />
            <Bar dataKey="count" fill="#C9A84C" radius={[0, 3, 3, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
