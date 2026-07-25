'use client'

import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'

interface Transaction {
  id: string
  amount: number
  created_at: string
}

interface Props {
  transactions: Transaction[]
}

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload
    return (
      <div className="bg-white/95 dark:bg-gray-900/95 border border-gray-100 dark:border-gray-800 p-3 rounded-xl shadow-lg backdrop-blur-sm text-left">
        <p className="text-[10px] font-semibold text-gray-400 uppercase tracking-wider">{data.rawDate}</p>
        <p className="text-base font-bold text-brand-500 mt-1">€{data.savings.toFixed(2)}</p>
        <p className="text-[10px] text-gray-400 font-medium">Cumulative Savings</p>
      </div>
    )
  }
  return null
}

export default function SavingsChart({ transactions }: Props) {
  // Sort chronologically and build cumulative timeline
  const sorted = [...transactions]
    .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())

  let runningTotal = 0
  const chartData = sorted.map((t) => {
    runningTotal += Number(t.amount)
    const dateObj = new Date(t.created_at)
    return {
      date: dateObj.toLocaleDateString('en-GB', { month: 'short', day: 'numeric' }),
      rawDate: dateObj.toLocaleString('en-GB', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      savings: Number(runningTotal.toFixed(2)),
    }
  })

  if (chartData.length < 1) {
    return (
      <div className="text-center py-12 text-gray-400">
        <p className="text-sm">Log some deposits to view your savings growth over time!</p>
      </div>
    )
  }

  // Handle single transaction point duplicate to show line
  const finalChartData = chartData.length === 1 
    ? [{ date: 'Start', rawDate: 'Initial State', savings: 0 }, ...chartData]
    : chartData

  // Calculate domain values
  const values = finalChartData.map(d => d.savings)
  const minVal = 0
  const maxVal = Math.max(...values, 100) * 1.1

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart
          data={finalChartData}
          margin={{ top: 15, right: 10, left: -10, bottom: 0 }}
        >
          <defs>
            <linearGradient id="savingsGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#a855f7" stopOpacity={0.2} />
              <stop offset="95%" stopColor="#a855f7" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid
            strokeDasharray="3 3"
            vertical={false}
            className="stroke-gray-100 dark:stroke-gray-800/80"
          />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            dy={8}
            className="text-[10px] fill-gray-400 font-medium"
          />
          <YAxis
            domain={[minVal, maxVal]}
            tickLine={false}
            axisLine={false}
            dx={-8}
            tickFormatter={(tick) => `€${tick}`}
            className="text-[10px] fill-gray-400 font-medium"
          />
          <Tooltip content={<CustomTooltip />} />

          <Area
            type="monotone"
            dataKey="savings"
            stroke="#a855f7"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#savingsGradient)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}
