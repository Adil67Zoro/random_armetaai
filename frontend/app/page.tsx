'use client'

import { useState, useCallback } from 'react'
import FileUpload from './components/FileUpload'
import ResultsDisplay from './components/ResultsDisplay'

interface Detection {
  label: string
  bbox: [number, number, number, number]
  confidence: number
}

interface PageResult {
  file_name: string
  file_index: number
  page_number: number
  image_with_boxes: string
  detections: Detection[]
}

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

interface ApiResponse {
  formatted: Record<string, any>  // New template format
  pages: PageResult[]  // Old format for frontend display
  metrics?: Metrics  // Metrics for dashboard
}

export default function Home() {
  const [results, setResults] = useState<ApiResponse | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [uploadProgress, setUploadProgress] = useState<string>('')

  const handleFileUpload = useCallback(async (files: File[]) => {
    setLoading(true)
    setError(null)
    setResults(null)
    setUploadProgress(`Processing ${files.length} file${files.length > 1 ? 's' : ''}...`)

    try {
      const formData = new FormData()
      files.forEach((file) => {
        formData.append('files', file)
      })

      const response = await fetch('http://localhost:8000/detect', {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.detail || 'Failed to process files')
      }

      const data: ApiResponse = await response.json()
      setResults(data)
      
      // Save metrics to localStorage for dashboard
      if (data.metrics) {
        localStorage.setItem('latest_metrics', JSON.stringify(data.metrics))
        
        // Also save recent files history
        const recentFiles = JSON.parse(localStorage.getItem('recent_files') || '[]')
        const fileNames = data.pages.map(p => p.file_name)
        const uniqueFiles = [...new Set(fileNames)]
        const newEntry = {
          timestamp: new Date().toISOString(),
          files: uniqueFiles,
          metrics: data.metrics
        }
        recentFiles.unshift(newEntry)
        // Keep only last 10 entries
        localStorage.setItem('recent_files', JSON.stringify(recentFiles.slice(0, 10)))
      }
      
      setUploadProgress('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unknown error occurred')
      setUploadProgress('')
    } finally {
      setLoading(false)
    }
  }, [])

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8">
      <div className="w-full max-w-6xl space-y-8">
        {/* Header */}
        <div className="text-center space-y-4">
          <div className="flex items-center justify-center gap-4 mb-2">
            <h1 className="text-5xl font-bold bg-gradient-to-r from-blue-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
              Document Detection
            </h1>
            <a
              href="/dashboard"
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors text-sm font-medium text-slate-200"
            >
              Dashboard
            </a>
          </div>
          <p className="text-slate-400 text-lg">
            AI-powered detection of signatures, stamps, and QR codes
          </p>
        </div>

        {/* File Upload */}
        <FileUpload onFileSelect={handleFileUpload} disabled={loading} />

        {/* Loading State */}
        {loading && (
          <div className="flex flex-col justify-center items-center py-12 space-y-4">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-slate-700 border-t-blue-500 rounded-full animate-spin"></div>
            </div>
            {uploadProgress && (
              <p className="text-slate-400 text-sm">{uploadProgress}</p>
            )}
          </div>
        )}

        {/* Error State */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/50 rounded-lg p-4 text-red-400">
            <p className="font-semibold">Error</p>
            <p>{error}</p>
          </div>
        )}

        {/* Results */}
        {results && <ResultsDisplay results={results} />}
      </div>
    </main>
  )
}

