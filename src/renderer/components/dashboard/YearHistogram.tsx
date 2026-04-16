import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts'

interface YearHistogramProps {
  data: Array<{ year: string; count: number }>
}

export default function YearHistogram({ data }: YearHistogramProps) {
  if (data.length === 0) {
    return (
      <div className="scholar-card p-4">
        <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-3">
          By Year
        </p>
        <p className="text-xs text-gray-400 italic text-center py-8">
          No publication year data yet
        </p>
      </div>
    )
  }

  return (
    <div className="scholar-card p-4">
      <p className="text-[10px] uppercase tracking-widest text-gray-400 font-medium mb-3">
        By Year
      </p>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ left: 0, right: 8, top: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
            <XAxis
              dataKey="year"
              tick={{ fontSize: 9 }}
              interval="preserveStartEnd"
            />
            <YAxis tick={{ fontSize: 10 }} width={24} />
            <Tooltip
              contentStyle={{ fontSize: 11 }}
              formatter={(value: number) => [value, 'Papers']}
            />
            <Bar dataKey="count" fill="#1B2A4A" radius={[3, 3, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  )
}
