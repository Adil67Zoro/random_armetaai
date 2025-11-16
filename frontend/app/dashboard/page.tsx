'use client'

import { useState, useEffect } from 'react'
import MetricCard from '../components/MetricCard'
import BarChart from '../components/BarChart'
import StatBlock from '../components/StatBlock'

interface Metrics {
  pages_processed: number
  total_detections: number
  avg_confidence: number
  detection_by_category: Record<string, number>
  confidence_distribution: {
    above_90: number
    above_80: number
    above_70: number
  }
  timing: {
    pdf_conversion_ms: number
    inference_ms: number
    total_ms: number
    avg_per_page_ms: number
  }
}

export default function Dashboard() {
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [recentFiles, setRecentFiles] = useState<any[]>([])

  useEffect(() => {
    // Load metrics from localStorage (saved after each detection)
    const savedMetrics = localStorage.getItem('latest_metrics')
    const savedFiles = localStorage.getItem('recent_files')
    
    if (savedMetrics) {
      try {
        setMetrics(JSON.parse(savedMetrics))
      } catch (e) {
        console.error('Error parsing saved metrics:', e)
      }
    }
    
    if (savedFiles) {
      try {
        setRecentFiles(JSON.parse(savedFiles))
      } catch (e) {
        console.error('Error parsing saved files:', e)
      }
    }
  }, [])

  const formatTime = (ms: number): string => {
    if (ms < 1000) {
      return `${ms.toFixed(0)} ms`
    }
    return `${(ms / 1000).toFixed(2)} s`
  }

  const calculatePercentage = (value: number, total: number): number => {
    if (total === 0) return 0
    return Math.round((value / total) * 100)
  }

  if (!metrics) {
    return (
      <main className="min-h-screen flex flex-col items-center justify-center p-8">
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-bold text-slate-200">Dashboard</h1>
          <p className="text-slate-400">
            No metrics available yet. Process some files to see statistics.
          </p>
          <a
            href="/"
            className="inline-block px-6 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-white font-medium"
          >
            Go to Upload
          </a>
        </div>
      </main>
    )
  }

  const totalDetections = metrics.total_detections
  const confidenceDist = metrics.confidence_distribution

  return (
    <main className="min-h-screen p-8 bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold text-slate-100 mb-2">Dashboard</h1>
            <p className="text-slate-400">System metrics and detection statistics</p>
          </div>
          <a
            href="/"
            className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors text-sm font-medium"
          >
            ← Back to Upload
          </a>
        </div>

        {/* Main KPI */}
        <div className="bg-gradient-to-br from-blue-600/20 to-purple-600/20 backdrop-blur-sm rounded-2xl p-8 border border-blue-500/30">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm mb-2">Average Processing Speed</p>
              <p className="text-5xl font-bold text-white">
                {formatTime(metrics.timing.avg_per_page_ms)}
              </p>
              <p className="text-slate-400 text-sm mt-2">per page</p>
            </div>
            <div className="text-right">
              <p className="text-slate-400 text-sm mb-2">Total Pages Processed</p>
              <p className="text-4xl font-bold text-white">{metrics.pages_processed}</p>
            </div>
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Detection Summary */}
          <MetricCard
            title="Total Detections"
            value={metrics.total_detections}
            subtitle={`Across ${metrics.pages_processed} pages`}
            icon="🔍"
          />

          {/* Average Confidence */}
          <MetricCard
            title="Average Confidence"
            value={(metrics.avg_confidence * 100).toFixed(1) + '%'}
            subtitle="Across all detections"
            icon="📊"
          />

          {/* Detection by Category */}
          <MetricCard
            title="Detection Categories"
            value={Object.keys(metrics.detection_by_category).length}
            subtitle={Object.entries(metrics.detection_by_category)
              .map(([cat, count]) => `${count} ${cat}`)
              .join(', ')}
            icon="🏷️"
          />
        </div>

        {/* Confidence Distribution */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
          <h2 className="text-2xl font-bold text-slate-100 mb-6">Confidence Distribution</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <StatBlock
              label="≥ 90% Confidence"
              value={confidenceDist.above_90}
              percentage={calculatePercentage(confidenceDist.above_90, totalDetections)}
              color="green"
            />
            <StatBlock
              label="≥ 80% Confidence"
              value={confidenceDist.above_80}
              percentage={calculatePercentage(confidenceDist.above_80, totalDetections)}
              color="blue"
            />
            <StatBlock
              label="≥ 70% Confidence"
              value={confidenceDist.above_70}
              percentage={calculatePercentage(confidenceDist.above_70, totalDetections)}
              color="purple"
            />
          </div>
          {totalDetections > 0 && (
            <div className="mt-6">
              <BarChart
                data={[
                  { label: '≥90%', value: confidenceDist.above_90, color: 'bg-green-500' },
                  { label: '≥80%', value: confidenceDist.above_80, color: 'bg-blue-500' },
                  { label: '≥70%', value: confidenceDist.above_70, color: 'bg-purple-500' },
                ]}
                maxValue={totalDetections}
              />
            </div>
          )}
        </div>

        {/* Speed Metrics */}
        <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
          <h2 className="text-2xl font-bold text-slate-100 mb-6">Speed Metrics</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-slate-700/50 rounded-lg p-4">
              <p className="text-slate-400 text-sm mb-1">Total Processing</p>
              <p className="text-2xl font-bold text-white">{formatTime(metrics.timing.total_ms)}</p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4">
              <p className="text-slate-400 text-sm mb-1">PDF Conversion</p>
              <p className="text-2xl font-bold text-white">
                {formatTime(metrics.timing.pdf_conversion_ms)}
              </p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4">
              <p className="text-slate-400 text-sm mb-1">YOLO Inference</p>
              <p className="text-2xl font-bold text-white">
                {formatTime(metrics.timing.inference_ms)}
              </p>
            </div>
            <div className="bg-slate-700/50 rounded-lg p-4">
              <p className="text-slate-400 text-sm mb-1">Per Page Average</p>
              <p className="text-2xl font-bold text-white">
                {formatTime(metrics.timing.avg_per_page_ms)}
              </p>
            </div>
          </div>
        </div>

        {/* Detection by Category Breakdown */}
        {Object.keys(metrics.detection_by_category).length > 0 && (
          <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
            <h2 className="text-2xl font-bold text-slate-100 mb-6">Detections by Category</h2>
            <div className="space-y-3">
              {Object.entries(metrics.detection_by_category).map(([category, count]) => (
                <div key={category} className="flex items-center justify-between">
                  <span className="text-slate-300 capitalize">{category}</span>
                  <div className="flex items-center gap-4">
                    <div className="w-48 bg-slate-700 rounded-full h-2">
                      <div
                        className="bg-blue-500 h-2 rounded-full"
                        style={{
                          width: `${calculatePercentage(count, totalDetections)}%`,
                        }}
                      />
                    </div>
                    <span className="text-slate-200 font-semibold w-12 text-right">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

