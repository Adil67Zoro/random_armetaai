interface StatBlockProps {
  label: string
  value: number
  percentage: number
  color: 'green' | 'blue' | 'purple' | 'red' | 'yellow'
}

export default function StatBlock({ label, value, percentage, color }: StatBlockProps) {
  const colorClasses = {
    green: 'bg-green-500/20 text-green-400 border-green-500/50',
    blue: 'bg-blue-500/20 text-blue-400 border-blue-500/50',
    purple: 'bg-purple-500/20 text-purple-400 border-purple-500/50',
    red: 'bg-red-500/20 text-red-400 border-red-500/50',
    yellow: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/50',
  }

  return (
    <div className={`${colorClasses[color]} rounded-lg p-4 border`}>
      <p className="text-sm text-slate-300 mb-2">{label}</p>
      <p className="text-3xl font-bold mb-1">{value}</p>
      <p className="text-sm opacity-75">{percentage}% of total</p>
    </div>
  )
}

