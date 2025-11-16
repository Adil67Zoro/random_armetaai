interface BarChartData {
  label: string
  value: number
  color: string
}

interface BarChartProps {
  data: BarChartData[]
  maxValue: number
}

export default function BarChart({ data, maxValue }: BarChartProps) {
  return (
    <div className="space-y-4">
      {data.map((item, idx) => {
        const percentage = maxValue > 0 ? (item.value / maxValue) * 100 : 0
        return (
          <div key={idx} className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-300">{item.label}</span>
              <span className="text-slate-400">{item.value} detections</span>
            </div>
            <div className="w-full bg-slate-700 rounded-full h-3 overflow-hidden">
              <div
                className={`${item.color} h-full rounded-full transition-all duration-500`}
                style={{ width: `${percentage}%` }}
              />
            </div>
          </div>
        )
      })}
    </div>
  )
}

