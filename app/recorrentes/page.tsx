'use client'

import { useState, useEffect } from 'react'
import {
  Repeat,
  TrendingUp,
  TrendingDown,
  Minus,
  Building2,
  User,
  CreditCard,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  Search,
  X,
} from 'lucide-react'
import { useToast } from '@/components/Toast'

// === Types ===
interface RecurringExpense {
  descricao_normalizada: string
  descricao_original: string
  categoria: string
  tipo: 'PJ' | 'PF'
  meses: string[]
  valores: number[]
  valor_medio: number
  valor_ultimo: number
  total_acumulado: number
  frequencia: number
  cartoes: string[]
  primeira_ocorrencia: string
  ultima_ocorrencia: string
  variacao_percentual: number | null
  status: 'ativa' | 'cancelada' | 'irregular'
}

interface Resumo {
  total: number
  ativas: number
  canceladas: number
  irregulares: number
  custo_mensal_estimado: number
  custo_mensal_pj: number
  custo_mensal_pf: number
  total_acumulado_geral: number
}

// === Category colors (matching rest of app) ===
const CATEGORY_COLORS: Record<string, string> = {
  'Marketing Digital': 'bg-blue-50 text-blue-700',
  'Pagamento Fornecedores': 'bg-violet-50 text-violet-700',
  'Fretes': 'bg-cyan-50 text-cyan-700',
  'Taxas Checkout': 'bg-amber-50 text-amber-700',
  'IA e Automacao': 'bg-indigo-50 text-indigo-700',
  'Design/Ferramentas': 'bg-purple-50 text-purple-700',
  'Telefonia': 'bg-pink-50 text-pink-700',
  'ERP': 'bg-orange-50 text-orange-700',
  'Gestao': 'bg-teal-50 text-teal-700',
  'IOF': 'bg-red-50 text-red-700',
  'Pessoal': 'bg-rose-50 text-rose-600',
  'Outros': 'bg-neutral-100 text-neutral-600',
}

const STATUS_CONFIG = {
  ativa: { label: 'Ativa', color: 'bg-emerald-50 text-emerald-700', icon: CheckCircle2 },
  cancelada: { label: 'Cancelada', color: 'bg-neutral-100 text-neutral-500', icon: XCircle },
  irregular: { label: 'Irregular', color: 'bg-amber-50 text-amber-700', icon: AlertCircle },
}

export default function RecorrentesPage() {
  const { error: toastError } = useToast()

  const [recorrentes, setRecorrentes] = useState<RecurringExpense[]>([])
  const [resumo, setResumo] = useState<Resumo | null>(null)
  const [loading, setLoading] = useState(true)

  // Filters
  const [filtroTipo, setFiltroTipo] = useState('')
  const [filtroStatus, setFiltroStatus] = useState('')
  const [busca, setBusca] = useState('')

  // Expanded rows
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  useEffect(() => {
    carregarDados()
  }, [filtroTipo, filtroStatus])

  const carregarDados = async () => {
    setLoading(true)
    try {
      let url = '/api/recorrentes?min_meses=2'
      if (filtroTipo) url += `&tipo=${filtroTipo}`
      if (filtroStatus) url += `&status=${filtroStatus}`

      const res = await fetch(url)
      const data = await res.json()

      if (data.error) throw new Error(data.error)

      setRecorrentes(data.recorrentes || [])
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

  const formatMes = (mes: string) => {
    const [ano, mesNum] = mes.split('-')
    const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
    return `${meses[parseInt(mesNum) - 1]}/${ano.slice(2)}`
  }

  const toggleRow = (key: string) => {
    const newSet = new Set(expandedRows)
    if (newSet.has(key)) newSet.delete(key)
    else newSet.add(key)
    setExpandedRows(newSet)
  }

  // Apply search filter client-side
  const filtrados = recorrentes.filter(r => {
    if (!busca) return true
    const searchLower = busca.toLowerCase()
    return (
      r.descricao_original.toLowerCase().includes(searchLower) ||
      r.descricao_normalizada.toLowerCase().includes(searchLower) ||
      r.categoria.toLowerCase().includes(searchLower)
    )
  })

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
      <div>
        <h1 className="text-2xl font-semibold text-neutral-900">Gastos Recorrentes</h1>
        <p className="text-neutral-500 text-sm mt-0.5">
          Assinaturas e despesas que se repetem mensalmente
        </p>
      </div>

      {/* KPI Cards */}
      {resumo && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-neutral-500">Custo Mensal Estimado</p>
              <Repeat size={16} strokeWidth={1.5} className="text-neutral-400" />
            </div>
            <p className="text-2xl font-semibold text-neutral-900 mt-1">
              R$ {formatCurrency(resumo.custo_mensal_estimado)}
            </p>
            <p className="text-xs text-neutral-400 mt-0.5">
              {resumo.ativas} assinaturas ativas
            </p>
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <p className="text-xs font-medium text-neutral-500">Recorrentes PJ</p>
              </div>
              <Building2 size={16} strokeWidth={1.5} className="text-neutral-400" />
            </div>
            <p className="text-2xl font-semibold text-neutral-900 mt-1">
              R$ {formatCurrency(resumo.custo_mensal_pj)}
            </p>
            <p className="text-xs text-neutral-400 mt-0.5">por mes (reembolsavel)</p>
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                <p className="text-xs font-medium text-neutral-500">Recorrentes PF</p>
              </div>
              <User size={16} strokeWidth={1.5} className="text-neutral-400" />
            </div>
            <p className="text-2xl font-semibold text-neutral-900 mt-1">
              R$ {formatCurrency(resumo.custo_mensal_pf)}
            </p>
            <p className="text-xs text-neutral-400 mt-0.5">por mes (pessoal)</p>
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-neutral-500">Total Acumulado</p>
              <CreditCard size={16} strokeWidth={1.5} className="text-neutral-400" />
            </div>
            <p className="text-2xl font-semibold text-neutral-900 mt-1">
              R$ {formatCurrency(resumo.total_acumulado_geral)}
            </p>
            <p className="text-xs text-neutral-400 mt-0.5">
              {resumo.total} gastos identificados
            </p>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg border border-neutral-200 p-4 flex flex-wrap gap-4 items-center">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" size={18} />
          <input
            type="text"
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar assinatura..."
            className="w-full pl-10 pr-4 py-2 border border-neutral-200 rounded-lg text-sm focus:border-neutral-400 focus:ring-2 focus:ring-neutral-100 outline-none"
          />
          {busca && (
            <button onClick={() => setBusca('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-neutral-600">
              <X size={16} />
            </button>
          )}
        </div>
        <select
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value)}
          className="px-3 py-2 border border-neutral-200 rounded-lg text-sm bg-white focus:border-neutral-400 outline-none"
        >
          <option value="">Todos os tipos</option>
          <option value="PJ">PJ (empresarial)</option>
          <option value="PF">PF (pessoal)</option>
        </select>
        <select
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value)}
          className="px-3 py-2 border border-neutral-200 rounded-lg text-sm bg-white focus:border-neutral-400 outline-none"
        >
          <option value="">Todos os status</option>
          <option value="ativa">Ativas</option>
          <option value="cancelada">Canceladas</option>
          <option value="irregular">Irregulares</option>
        </select>
      </div>

      {/* Results */}
      {filtrados.length === 0 ? (
        <div className="bg-white rounded-lg border border-neutral-200 p-12 text-center">
          <Repeat size={32} strokeWidth={1.5} className="mx-auto text-neutral-300 mb-3" />
          <h3 className="text-sm font-medium text-neutral-900 mb-1">Nenhum gasto recorrente encontrado</h3>
          <p className="text-xs text-neutral-500">
            Gastos que aparecem em 2 ou mais meses diferentes serao detectados automaticamente.
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtrados.map((r) => {
            const isExpanded = expandedRows.has(r.descricao_normalizada)
            const StatusIcon = STATUS_CONFIG[r.status].icon

            return (
              <div
                key={r.descricao_normalizada}
                className="bg-white rounded-lg border border-neutral-200 overflow-hidden"
              >
                {/* Main row */}
                <button
                  onClick={() => toggleRow(r.descricao_normalizada)}
                  className="w-full flex items-center gap-3 p-4 text-left hover:bg-neutral-50 transition-colors"
                >
                  {/* Status indicator */}
                  <div className={`shrink-0 w-1.5 h-10 rounded-full ${
                    r.status === 'ativa' ? 'bg-emerald-400' :
                    r.status === 'cancelada' ? 'bg-neutral-300' :
                    'bg-amber-400'
                  }`} />

                  {/* Description & category */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-neutral-900 truncate">
                        {r.descricao_original}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        r.tipo === 'PJ' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                      }`}>
                        {r.tipo}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${STATUS_CONFIG[r.status].color}`}>
                        <StatusIcon size={10} className="inline mr-0.5 -mt-px" />
                        {STATUS_CONFIG[r.status].label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${CATEGORY_COLORS[r.categoria] || 'bg-neutral-100 text-neutral-600'}`}>
                        {r.categoria}
                      </span>
                      <span className="text-[11px] text-neutral-400">
                        {r.frequencia} meses
                        {r.cartoes.length > 0 && ` · ${r.cartoes.join(', ')}`}
                      </span>
                    </div>
                  </div>

                  {/* Valor medio */}
                  <div className="text-right shrink-0">
                    <p className="text-sm font-mono font-semibold text-neutral-900">
                      R$ {formatCurrency(r.valor_medio)}
                    </p>
                    <p className="text-[11px] text-neutral-400">por mes</p>
                  </div>

                  {/* Trend */}
                  <div className="shrink-0 w-14 text-center">
                    {r.variacao_percentual !== null ? (
                      <div className={`flex items-center justify-center gap-0.5 text-[11px] font-medium ${
                        r.variacao_percentual > 5 ? 'text-rose-600' :
                        r.variacao_percentual < -5 ? 'text-emerald-600' :
                        'text-neutral-400'
                      }`}>
                        {r.variacao_percentual > 5 ? <TrendingUp size={12} /> :
                         r.variacao_percentual < -5 ? <TrendingDown size={12} /> :
                         <Minus size={12} />}
                        {Math.abs(r.variacao_percentual).toFixed(0)}%
                      </div>
                    ) : (
                      <span className="text-[11px] text-neutral-300">-</span>
                    )}
                  </div>

                  {/* Expand icon */}
                  <div className="shrink-0 text-neutral-400">
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </button>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="border-t border-neutral-100 px-4 py-3 bg-neutral-50/50">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">Valor Ultimo</p>
                        <p className="text-sm font-mono font-medium text-neutral-900 mt-0.5">
                          R$ {formatCurrency(r.valor_ultimo)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">Total Acumulado</p>
                        <p className="text-sm font-mono font-medium text-neutral-900 mt-0.5">
                          R$ {formatCurrency(r.total_acumulado)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">Primeira Vez</p>
                        <p className="text-sm text-neutral-900 mt-0.5">{formatMes(r.primeira_ocorrencia)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">Ultima Vez</p>
                        <p className="text-sm text-neutral-900 mt-0.5">{formatMes(r.ultima_ocorrencia)}</p>
                      </div>
                    </div>

                    {/* Monthly values bar chart */}
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium mb-2">Historico Mensal</p>
                      <div className="flex items-end gap-1 h-16">
                        {r.meses.map((mes, i) => {
                          const valor = r.valores[i]
                          const maxValor = Math.max(...r.valores)
                          const height = maxValor > 0 ? (valor / maxValor) * 100 : 0

                          return (
                            <div
                              key={mes}
                              className="flex flex-col items-center flex-1 min-w-0"
                              title={`${formatMes(mes)}: R$ ${formatCurrency(valor)}`}
                            >
                              <div
                                className={`w-full max-w-[32px] rounded-t transition-all ${
                                  r.tipo === 'PJ' ? 'bg-emerald-400' : 'bg-rose-400'
                                }`}
                                style={{ height: `${Math.max(height, 4)}%` }}
                              />
                              <span className="text-[9px] text-neutral-400 mt-1 truncate w-full text-center">
                                {formatMes(mes)}
                              </span>
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
