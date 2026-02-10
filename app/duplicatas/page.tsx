'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Copy,
  AlertTriangle,
  Shield,
  Trash2,
  CreditCard,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from 'lucide-react'
import { useToast } from '@/components/Toast'
import MonthPicker from '@/components/MonthPicker'
import ConfirmModal from '@/components/ConfirmModal'

// === Types ===
interface DuplicataTransacao {
  id: string
  fatura_id: string
  cartao_nome: string
  cartao_id: string
  mes_referencia: string
  data: string
  descricao: string
  valor: number
}

interface DuplicataGrupo {
  chave: string
  descricao: string
  valor: number
  data: string
  categoria: string
  tipo: 'PJ' | 'PF'
  transacoes: DuplicataTransacao[]
  confianca: 'alta' | 'media'
  motivo: string
}

interface Resumo {
  total_grupos: number
  total_transacoes: number
  valor_total_duplicado: number
  alta_confianca: number
  media_confianca: number
}

interface DeleteModalState {
  open: boolean
  ids: string[]
  descricao: string
}

export default function DuplicatasPage() {
  const { success: toastSuccess, error: toastError } = useToast()

  const [duplicatas, setDuplicatas] = useState<DuplicataGrupo[]>([])
  const [resumo, setResumo] = useState<Resumo | null>(null)
  const [loading, setLoading] = useState(true)
  const [mesSelecionado, setMesSelecionado] = useState('')
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())
  const [deleteModal, setDeleteModal] = useState<DeleteModalState>({ open: false, ids: [], descricao: '' })
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    carregarDados()
  }, [mesSelecionado])

  const carregarDados = async () => {
    setLoading(true)
    try {
      let url = '/api/duplicatas-cruzadas'
      if (mesSelecionado) url += `?mes_referencia=${mesSelecionado}`

      const res = await fetch(url)
      const data = await res.json()

      if (data.error) throw new Error(data.error)

      setDuplicatas(data.duplicatas || [])
      setResumo(data.resumo || null)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar'
      toastError(message)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  const formatDate = (date: string) => {
    if (!date) return '-'
    return new Date(date + 'T12:00:00').toLocaleDateString('pt-BR')
  }

  const toggleRow = (key: string) => {
    const newSet = new Set(expandedRows)
    if (newSet.has(key)) newSet.delete(key)
    else newSet.add(key)
    setExpandedRows(newSet)
  }

  const handleDeleteDuplicates = (grupo: DuplicataGrupo) => {
    // Keep the first transaction (original), delete the rest
    const idsToDelete = grupo.transacoes.slice(1).map(t => t.id)
    setDeleteModal({
      open: true,
      ids: idsToDelete,
      descricao: `${idsToDelete.length} transacao(oes) duplicada(s) de "${grupo.descricao}"`,
    })
  }

  const handleConfirmDelete = async () => {
    if (deleteModal.ids.length === 0) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/transacoes?ids=${deleteModal.ids.join(',')}`, { method: 'DELETE' })
      const result = await res.json()
      if (result.error) throw new Error(result.error)
      toastSuccess(`${deleteModal.ids.length} duplicata(s) removida(s)`)
      setDeleteModal({ open: false, ids: [], descricao: '' })
      // Refresh data
      carregarDados()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao remover'
      toastError(message)
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-neutral-300 border-t-neutral-900" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Duplicatas entre Cartoes</h1>
          <p className="text-neutral-500 text-sm mt-0.5">
            Transacoes identicas cobradas em cartoes diferentes
          </p>
        </div>
        <div className="flex items-center gap-3">
          <MonthPicker
            value={mesSelecionado}
            onChange={(v: string) => setMesSelecionado(v)}
            placeholder="Todos os meses"
            allowClear={true}
            label=""
          />
          <button
            onClick={carregarDados}
            className="p-2 text-neutral-500 hover:text-neutral-900 border border-neutral-200 rounded-lg hover:bg-neutral-50 transition-colors"
            title="Recarregar"
          >
            <RefreshCw size={16} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      {resumo && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-neutral-500">Grupos Duplicados</p>
              <Copy size={16} strokeWidth={1.5} className="text-neutral-400" />
            </div>
            <p className="text-2xl font-semibold text-neutral-900 mt-1">{resumo.total_grupos}</p>
            <p className="text-xs text-neutral-400 mt-0.5">
              {resumo.total_transacoes} transacoes envolvidas
            </p>
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-neutral-500">Valor Potencialmente Duplicado</p>
              <AlertTriangle size={16} strokeWidth={1.5} className="text-amber-400" />
            </div>
            <p className="text-2xl font-semibold text-amber-600 mt-1">
              R$ {formatCurrency(resumo.valor_total_duplicado)}
            </p>
            <p className="text-xs text-neutral-400 mt-0.5">valor excedente estimado</p>
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-neutral-500">Alta Confianca</p>
              <Shield size={16} strokeWidth={1.5} className="text-rose-400" />
            </div>
            <p className="text-2xl font-semibold text-neutral-900 mt-1">{resumo.alta_confianca}</p>
            <p className="text-xs text-neutral-400 mt-0.5">mesma data e valor</p>
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-neutral-500">Media Confianca</p>
              <Shield size={16} strokeWidth={1.5} className="text-amber-400" />
            </div>
            <p className="text-2xl font-semibold text-neutral-900 mt-1">{resumo.media_confianca}</p>
            <p className="text-xs text-neutral-400 mt-0.5">datas proximas</p>
          </div>
        </div>
      )}

      {/* Results */}
      {duplicatas.length === 0 ? (
        <div className="bg-white rounded-lg border border-neutral-200 p-12 text-center">
          <Shield size={32} strokeWidth={1.5} className="mx-auto text-emerald-300 mb-3" />
          <h3 className="text-sm font-medium text-neutral-900 mb-1">Nenhuma duplicata entre cartoes encontrada</h3>
          <p className="text-xs text-neutral-500">
            Suas transacoes parecem estar corretas. Nenhuma cobranca duplicada foi detectada entre cartoes diferentes.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {duplicatas.map((grupo) => {
            const isExpanded = expandedRows.has(grupo.chave)

            return (
              <div
                key={grupo.chave}
                className="bg-white rounded-lg border border-neutral-200 overflow-hidden"
              >
                {/* Main row */}
                <button
                  onClick={() => toggleRow(grupo.chave)}
                  className="w-full flex items-center gap-3 p-4 text-left hover:bg-neutral-50 transition-colors"
                >
                  {/* Confidence indicator */}
                  <div className={`shrink-0 p-1.5 rounded-lg ${
                    grupo.confianca === 'alta' ? 'bg-rose-50' : 'bg-amber-50'
                  }`}>
                    <AlertTriangle size={16} strokeWidth={1.5} className={
                      grupo.confianca === 'alta' ? 'text-rose-500' : 'text-amber-500'
                    } />
                  </div>

                  {/* Description */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-neutral-900 truncate">
                        {grupo.descricao}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        grupo.tipo === 'PJ' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                      }`}>
                        {grupo.tipo}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        grupo.confianca === 'alta' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
                      }`}>
                        {grupo.confianca === 'alta' ? 'Alta confianca' : 'Media confianca'}
                      </span>
                    </div>
                    <p className="text-[11px] text-neutral-400 mt-0.5">
                      {grupo.motivo}
                    </p>
                  </div>

                  {/* Value */}
                  <div className="text-right shrink-0">
                    <p className="text-sm font-mono font-semibold text-neutral-900">
                      R$ {formatCurrency(grupo.valor)}
                    </p>
                    <p className="text-[11px] text-neutral-400">
                      {grupo.transacoes.length} ocorrencias
                    </p>
                  </div>

                  {/* Expand icon */}
                  <div className="shrink-0 text-neutral-400">
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </button>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="border-t border-neutral-100 bg-neutral-50/50">
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-neutral-100">
                            <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider font-medium text-neutral-400">Cartao</th>
                            <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider font-medium text-neutral-400">Data</th>
                            <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider font-medium text-neutral-400">Descricao</th>
                            <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">Valor</th>
                            <th className="px-4 py-2 text-center text-[10px] uppercase tracking-wider font-medium text-neutral-400">Fatura</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100">
                          {grupo.transacoes.map((t, idx) => (
                            <tr key={t.id} className={idx === 0 ? 'bg-white' : 'bg-rose-50/30'}>
                              <td className="px-4 py-2">
                                <div className="flex items-center gap-1.5">
                                  <CreditCard size={12} strokeWidth={1.5} className="text-neutral-400" />
                                  <span className="text-xs font-medium text-neutral-700">{t.cartao_nome}</span>
                                  {idx === 0 && (
                                    <span className="px-1 py-0.5 rounded text-[9px] font-medium bg-emerald-50 text-emerald-600">
                                      ORIGINAL
                                    </span>
                                  )}
                                  {idx > 0 && (
                                    <span className="px-1 py-0.5 rounded text-[9px] font-medium bg-rose-50 text-rose-600">
                                      DUPLICATA
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="px-4 py-2 text-xs font-mono text-neutral-600">
                                {formatDate(t.data)}
                              </td>
                              <td className="px-4 py-2 text-xs text-neutral-700 max-w-[200px] truncate">
                                {t.descricao}
                              </td>
                              <td className="px-4 py-2 text-right text-xs font-mono font-medium text-neutral-900">
                                R$ {formatCurrency(t.valor)}
                              </td>
                              <td className="px-4 py-2 text-center">
                                <Link
                                  href={`/faturas/${t.fatura_id}`}
                                  className="inline-flex items-center gap-1 text-[10px] text-neutral-500 hover:text-neutral-900 transition-colors"
                                >
                                  Ver <ExternalLink size={10} />
                                </Link>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Actions */}
                    <div className="px-4 py-3 border-t border-neutral-100 flex justify-end">
                      <button
                        onClick={() => handleDeleteDuplicates(grupo)}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-rose-500 text-white rounded-lg hover:bg-rose-600 text-xs font-medium transition-colors"
                      >
                        <Trash2 size={12} strokeWidth={1.5} />
                        Remover {grupo.transacoes.length - 1} duplicata(s)
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <ConfirmModal
        isOpen={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, ids: [], descricao: '' })}
        onConfirm={handleConfirmDelete}
        title="Remover duplicatas"
        message={`Tem certeza que deseja remover ${deleteModal.descricao}? A primeira ocorrencia (original) sera mantida. Esta acao nao pode ser desfeita.`}
        confirmText="Remover duplicatas"
        variant="danger"
        loading={deleting}
      />
    </div>
  )
}
