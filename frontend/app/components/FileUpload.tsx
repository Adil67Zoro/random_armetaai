'use client'

import { useCallback, useState } from 'react'

interface FileUploadProps {
  onFileSelect: (files: File[]) => void
  disabled?: boolean
}

export default function FileUpload({ onFileSelect, disabled }: FileUploadProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  const MAX_FILES = 20

  const validateFiles = useCallback((files: File[]): File[] => {
    return files.filter(file => 
      file.type.startsWith('image/') || file.type === 'application/pdf'
    ).slice(0, MAX_FILES)
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }, [])

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)

    if (disabled) return

    const files = Array.from(e.dataTransfer.files)
    const validFiles = validateFiles(files)
    
    if (validFiles.length > 0) {
      setSelectedFiles(validFiles)
      onFileSelect(validFiles)
    }
  }, [onFileSelect, disabled, validateFiles])

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : []
    const validFiles = validateFiles(files)
    
    if (validFiles.length > 0) {
      setSelectedFiles(validFiles)
      onFileSelect(validFiles)
    }
  }, [onFileSelect, validateFiles])

  return (
    <div
      className={`
        relative border-2 border-dashed rounded-2xl p-12 transition-all duration-300
        ${isDragging 
          ? 'border-blue-400 bg-blue-500/10 scale-[1.02]' 
          : 'border-slate-600 bg-slate-800/30 hover:border-slate-500 hover:bg-slate-800/50'
        }
        ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      `}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => !disabled && document.getElementById('file-input')?.click()}
    >
      <input
        id="file-input"
        type="file"
        accept=".pdf,.png,.jpg,.jpeg"
        onChange={handleFileInput}
        className="hidden"
        disabled={disabled}
        multiple
      />
      
      <div className="flex flex-col items-center justify-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
          <svg
            className="w-8 h-8 text-white"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12"
            />
          </svg>
        </div>
        
        <div className="text-center space-y-2">
          <p className="text-xl font-semibold text-slate-200">
            {isDragging ? 'Drop your files here' : 'Drop or Upload Files'}
          </p>
          <p className="text-sm text-slate-400">
            Supports PDF, PNG, JPG, JPEG • Up to {MAX_FILES} files
          </p>
        </div>
      </div>

      {/* Selected Files List */}
      {selectedFiles.length > 0 && (
        <div className="mt-6 pt-6 border-t border-slate-700">
          <p className="text-sm font-semibold text-slate-300 mb-3">
            Selected Files ({selectedFiles.length}/{MAX_FILES})
          </p>
          <div className="space-y-2 max-h-40 overflow-y-auto">
            {selectedFiles.map((file, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between bg-slate-700/30 rounded-lg p-2 text-sm"
              >
                <span className="text-slate-300 truncate flex-1">{file.name}</span>
                <span className="text-slate-500 ml-2">
                  {(file.size / 1024 / 1024).toFixed(2)} MB
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

