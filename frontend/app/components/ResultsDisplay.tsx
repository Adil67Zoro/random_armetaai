'use client'

import { useState } from 'react'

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

interface ResultsDisplayProps {
  results: {
    formatted?: Record<string, any>  // New template format for JSON download
    pages: PageResult[]  // Old format for display
  }
}

export default function ResultsDisplay({ results }: ResultsDisplayProps) {
  const [showJson, setShowJson] = useState(false)
  const [expandedPages, setExpandedPages] = useState<Set<string>>(new Set())

  const togglePage = (pageKey: string) => {
    const newExpanded = new Set(expandedPages)
    if (newExpanded.has(pageKey)) {
      newExpanded.delete(pageKey)
    } else {
      newExpanded.add(pageKey)
    }
    setExpandedPages(newExpanded)
  }

  const totalDetections = results.pages.reduce(
    (sum, page) => sum + page.detections.length,
    0
  )

  const downloadJSON = () => {
    // Use formatted output if available, otherwise fall back to pages format
    const dataToDownload = results.formatted || results.pages
    const dataStr = JSON.stringify(dataToDownload, null, 2)
    const dataBlob = new Blob([dataStr], { type: 'application/json' })
    const url = URL.createObjectURL(dataBlob)
    const link = document.createElement('a')
    link.href = url
    link.download = `detection-results-${new Date().toISOString()}.json`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Group pages by file
  const filesMap = new Map<string, PageResult[]>()
  results.pages.forEach(page => {
    const key = `${page.file_index}_${page.file_name}`
    if (!filesMap.has(key)) {
      filesMap.set(key, [])
    }
    filesMap.get(key)!.push(page)
  })

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Summary */}
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-slate-100 mb-2">Results</h2>
            <p className="text-slate-400">
              {filesMap.size} file{filesMap.size !== 1 ? 's' : ''} • {results.pages.length} page{results.pages.length !== 1 ? 's' : ''} processed
              {' • '}
              {totalDetections} detection{totalDetections !== 1 ? 's' : ''} found
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={downloadJSON}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors text-sm font-medium flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
              </svg>
              Download JSON
            </button>
            <button
              onClick={() => setShowJson(!showJson)}
              className="px-4 py-2 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors text-sm font-medium"
            >
              {showJson ? 'Hide' : 'Show'} JSON
            </button>
          </div>
        </div>
      </div>

      {/* JSON Panel */}
      {showJson && (
        <div className="bg-slate-900/80 backdrop-blur-sm rounded-xl p-6 border border-slate-700">
          <pre className="text-xs text-slate-300 overflow-auto max-h-96">
            {JSON.stringify(results.formatted || results.pages, null, 2)}
          </pre>
        </div>
      )}

      {/* Files and Pages */}
      <div className="space-y-6">
        {Array.from(filesMap.entries()).map(([fileKey, pages]) => {
          const firstPage = pages[0]
          const fileKeyForExpansion = `file_${firstPage.file_index}`
          const isFileExpanded = expandedPages.has(fileKeyForExpansion)
          
          return (
            <div
              key={fileKey}
              className="bg-slate-800/30 backdrop-blur-sm rounded-xl border border-slate-700 overflow-hidden"
            >
              {/* File Header */}
              <button
                onClick={() => togglePage(fileKeyForExpansion)}
                className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-700/30 transition-colors bg-slate-800/50"
              >
                <div className="flex items-center space-x-3">
                  <span className="text-lg font-semibold text-slate-200">
                    {firstPage.file_name}
                  </span>
                  <span className="px-2 py-1 bg-purple-500/20 text-purple-400 rounded text-sm">
                    {pages.length} page{pages.length !== 1 ? 's' : ''}
                  </span>
                  <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-sm">
                    {pages.reduce((sum, p) => sum + p.detections.length, 0)} detection{pages.reduce((sum, p) => sum + p.detections.length, 0) !== 1 ? 's' : ''}
                  </span>
                </div>
                <svg
                  className={`w-5 h-5 text-slate-400 transition-transform ${
                    isFileExpanded ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 9l-7 7-7-7"
                  />
                </svg>
              </button>

              {/* File Pages */}
              {isFileExpanded && (
                <div className="p-6 space-y-4">
                  {pages.map((page) => {
                    const pageKey = `page_${page.file_index}_${page.page_number}`
                    const isPageExpanded = expandedPages.has(pageKey)
                    
                    return (
                      <div
                        key={pageKey}
                        className="bg-slate-800/50 backdrop-blur-sm rounded-lg border border-slate-700 overflow-hidden"
                      >
                        {/* Page Header */}
                        <button
                          onClick={() => togglePage(pageKey)}
                          className="w-full px-4 py-3 flex items-center justify-between hover:bg-slate-700/50 transition-colors"
                        >
                          <div className="flex items-center space-x-3">
                            <span className="text-md font-semibold text-slate-200">
                              Page {page.page_number}
                            </span>
                            <span className="px-2 py-1 bg-blue-500/20 text-blue-400 rounded text-xs">
                              {page.detections.length} detection{page.detections.length !== 1 ? 's' : ''}
                            </span>
                          </div>
                          <svg
                            className={`w-4 h-4 text-slate-400 transition-transform ${
                              isPageExpanded ? 'rotate-180' : ''
                            }`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 9l-7 7-7-7"
                            />
                          </svg>
                        </button>

                        {/* Page Content */}
                        {isPageExpanded && (
                          <div className="p-4 space-y-4">
                            {/* Image */}
                            <div className="bg-slate-900 rounded-lg p-4 flex justify-center">
                              <img
                                src={`data:image/png;base64,${page.image_with_boxes}`}
                                alt={`${page.file_name} - Page ${page.page_number} with detections`}
                                className="max-w-full h-auto rounded-lg shadow-lg"
                              />
                            </div>

                            {/* Detections List */}
                            {page.detections.length > 0 && (
                              <div className="space-y-2">
                                <h3 className="text-sm font-semibold text-slate-400 uppercase tracking-wide">
                                  Detections
                                </h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                                  {page.detections.map((detection, idx) => (
                                    <div
                                      key={idx}
                                      className="bg-slate-700/50 rounded-lg p-3 border border-slate-600"
                                    >
                                      <div className="flex items-center justify-between">
                                        <span className="font-medium text-slate-200 capitalize">
                                          {detection.label}
                                        </span>
                                        <span className="text-sm text-slate-400">
                                          {(detection.confidence * 100).toFixed(1)}%
                                        </span>
                                      </div>
                                      <div className="text-xs text-slate-500 mt-1">
                                        BBox: [{detection.bbox.join(', ')}]
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {page.detections.length === 0 && (
                              <div className="text-center py-8 text-slate-500">
                                No detections found on this page
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

