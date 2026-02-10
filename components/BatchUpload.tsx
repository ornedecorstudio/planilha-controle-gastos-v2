'use client'

import { useState, useRef, useCallback } from 'react'
import { Upload, FileText, X, CheckCircle2, AlertCircle, Loader2, ChevronDown, ChevronUp } from 'lucide-react'

// === Types ===
export interface QueuedFile {
  id: string
  file: File
  status: 'pending' | 'processing' | 'done' | 'error'
  progress?: string
  result?: {
    transacoes: number
    valorTotal: number
    bancoDetectado?: string
    metodo?: string
  }
  error?: string
}

interface BatchUploadProps {
  accept?: string
  maxFiles?: number
  onProcessFile: (file: File) => Promise<{
    transacoes: number
    valorTotal: number
    bancoDetectado?: string
    metodo?: string
  }>
  onAllDone?: (results: QueuedFile[]) => void
  formats?: Array<{ ext: string; label: string; color: string }>
}

export default function BatchUpload({
  accept = '.pdf,.ofx,.qfx',
  maxFiles = 20,
  onProcessFile,
  onAllDone,
  formats = [],
}: BatchUploadProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [files, setFiles] = useState<QueuedFile[]>([])
  const [isDragOver, setIsDragOver] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)
  const [showDetails, setShowDetails] = useState(true)

  const addFiles = useCallback((newFiles: FileList | File[]) => {
    const additions: QueuedFile[] = []
    for (let i = 0; i < Math.min(newFiles.length, maxFiles - files.length); i++) {
      const file = newFiles[i]
      additions.push({
        id: `${Date.now()}_${i}_${Math.random().toString(36).substr(2, 5)}`,
        file,
        status: 'pending',
      })
    }
    if (additions.length > 0) {
      setFiles(prev => [...prev, ...additions])
    }
  }, [files.length, maxFiles])

  const removeFile = (id: string) => {
    setFiles(prev => prev.filter(f => f.id !== id))
  }

  const clearAll = () => {
    setFiles([])
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragOver(false)
    if (e.dataTransfer.files.length > 0) {
      addFiles(e.dataTransfer.files)
    }
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addFiles(e.target.files)
      e.target.value = ''
    }
  }

  const processAll = async () => {
    setIsProcessing(true)

    const updatedFiles = [...files]

    for (let i = 0; i < updatedFiles.length; i++) {
      if (updatedFiles[i].status !== 'pending') continue

      // Mark as processing
      updatedFiles[i] = { ...updatedFiles[i], status: 'processing', progress: 'Processando...' }
      setFiles([...updatedFiles])

      try {
        const result = await onProcessFile(updatedFiles[i].file)
        updatedFiles[i] = {
          ...updatedFiles[i],
          status: 'done',
          result,
          progress: undefined,
        }
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Erro desconhecido'
        updatedFiles[i] = {
          ...updatedFiles[i],
          status: 'error',
          error: message,
          progress: undefined,
        }
      }
      setFiles([...updatedFiles])
    }

    setIsProcessing(false)
    onAllDone?.(updatedFiles)
  }

  const getFileExt = (name: string) => name.split('.').pop()?.toLowerCase() || ''

  const pendingCount = files.filter(f => f.status === 'pending').length
  const doneCount = files.filter(f => f.status === 'done').length
  const errorCount = files.filter(f => f.status === 'error').length
  const totalTransacoes = files.reduce((sum, f) => sum + (f.result?.transacoes || 0), 0)

  return (
    <div className="space-y-3">
      {/* Drop zone */}
      <div
        className={`
          relative border-2 border-dashed rounded-xl py-8 px-6 text-center cursor-pointer
          transition-all duration-200
          ${isDragOver
            ? 'border-neutral-500 bg-neutral-100/80 scale-[1.01]'
            : files.length > 0
              ? 'border-neutral-300 bg-neutral-50/50'
              : 'border-neutral-300 hover:border-neutral-400 hover:bg-neutral-50/50'
          }
        `}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
      >
        <input
          type="file"
          ref={inputRef}
          className="hidden"
          accept={accept}
          multiple
          onChange={handleInputChange}
        />

        <div className="flex flex-col items-center gap-2">
          <div className="p-2.5 bg-neutral-100 rounded-xl">
            <Upload size={24} className="text-neutral-400" strokeWidth={1.5} />
          </div>
          <div>
            <p className="font-medium text-neutral-700 text-[13px]">
              {files.length > 0 ? 'Adicionar mais arquivos' : 'Arraste os arquivos aqui'}
            </p>
            <p className="text-[12px] text-neutral-400 mt-0.5">
              Suporta multiplos arquivos ({maxFiles} max)
            </p>
          </div>
        </div>
      </div>

      {/* Format badges */}
      {formats.length > 0 && files.length === 0 && (
        <div className="flex gap-2 justify-center">
          {formats.map((f, i) => (
            <span key={i} className={`px-2.5 py-1 text-xs rounded-full font-medium ${f.color}`}>
              {f.ext} {f.label && `(${f.label})`}
            </span>
          ))}
        </div>
      )}

      {/* File queue */}
      {files.length > 0 && (
        <div className="bg-white rounded-lg border border-neutral-200">
          {/* Queue header */}
          <div className="px-4 py-2.5 border-b border-neutral-100 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowDetails(!showDetails)}
                className="flex items-center gap-1.5 text-[13px] font-medium text-neutral-900"
              >
                {showDetails ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                {files.length} arquivo{files.length > 1 ? 's' : ''}
              </button>
              {doneCount > 0 && (
                <span className="text-[11px] text-emerald-600 font-medium">
                  {doneCount} processado{doneCount > 1 ? 's' : ''} ({totalTransacoes} transacoes)
                </span>
              )}
              {errorCount > 0 && (
                <span className="text-[11px] text-rose-600 font-medium">
                  {errorCount} erro{errorCount > 1 ? 's' : ''}
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {!isProcessing && (
                <button
                  onClick={clearAll}
                  className="text-[11px] text-neutral-400 hover:text-neutral-600"
                >
                  Limpar
                </button>
              )}
            </div>
          </div>

          {/* File list */}
          {showDetails && (
            <div className="divide-y divide-neutral-50">
              {files.map(f => (
                <div key={f.id} className="flex items-center gap-3 px-4 py-2">
                  {/* Status icon */}
                  <span className="shrink-0">
                    {f.status === 'pending' && <FileText size={16} className="text-neutral-400" strokeWidth={1.5} />}
                    {f.status === 'processing' && <Loader2 size={16} className="text-blue-500 animate-spin" strokeWidth={1.5} />}
                    {f.status === 'done' && <CheckCircle2 size={16} className="text-emerald-500" strokeWidth={1.5} />}
                    {f.status === 'error' && <AlertCircle size={16} className="text-rose-500" strokeWidth={1.5} />}
                  </span>

                  {/* File info */}
                  <div className="flex-1 min-w-0">
                    <p className="text-[13px] text-neutral-900 truncate">{f.file.name}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[11px] text-neutral-400">
                        {(f.file.size / 1024).toFixed(0)} KB
                      </span>
                      {/* Tipo badge */}
                      {getFileExt(f.file.name) === 'ofx' || getFileExt(f.file.name) === 'qfx' ? (
                        <span className="px-1.5 py-0.5 bg-emerald-50 text-emerald-600 text-[10px] rounded font-medium">OFX</span>
                      ) : (
                        <span className="px-1.5 py-0.5 bg-amber-50 text-amber-600 text-[10px] rounded font-medium">PDF+IA</span>
                      )}
                      {/* Result info */}
                      {f.result && (
                        <>
                          <span className="text-[11px] text-neutral-500">
                            {f.result.transacoes} transacoes
                          </span>
                          {f.result.bancoDetectado && (
                            <span className="text-[11px] text-neutral-400">
                              {f.result.bancoDetectado}
                            </span>
                          )}
                        </>
                      )}
                      {f.error && (
                        <span className="text-[11px] text-rose-500 truncate">{f.error}</span>
                      )}
                      {f.progress && (
                        <span className="text-[11px] text-blue-500">{f.progress}</span>
                      )}
                    </div>
                  </div>

                  {/* Remove */}
                  {f.status === 'pending' && !isProcessing && (
                    <button
                      onClick={() => removeFile(f.id)}
                      className="p-1 text-neutral-400 hover:text-neutral-600 rounded"
                    >
                      <X size={14} strokeWidth={1.5} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Actions */}
          {pendingCount > 0 && !isProcessing && (
            <div className="px-4 py-3 border-t border-neutral-100 flex justify-end">
              <button
                onClick={processAll}
                className="flex items-center gap-1.5 px-4 py-2 bg-neutral-900 text-white text-[13px] font-medium rounded-lg hover:bg-neutral-800"
              >
                <Upload size={14} strokeWidth={1.5} />
                Processar {pendingCount} arquivo{pendingCount > 1 ? 's' : ''}
              </button>
            </div>
          )}

          {isProcessing && (
            <div className="px-4 py-3 border-t border-neutral-100">
              <div className="flex items-center gap-2 text-[13px] text-blue-600">
                <Loader2 size={14} className="animate-spin" />
                Processando arquivos...
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
