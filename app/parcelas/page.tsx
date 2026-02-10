'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Layers,
  Building2,
  User,
  CreditCard,
  Calendar,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ExternalLink,
  TrendingDown,
} from 'lucide-react'
import { useToast } from '@/components/Toast'

// === Types ===
interface ParcelaItem {
  id: string
  data: string
  descricao: string
  valor: number
  parcela_num: number
  mes_referencia: string
  fatura_id: string
}

interface GrupoParcela {
  chave: string
  descricao_base: string
  categoria: string
  tipo: 'PJ' | 'PF'
  cartao_nome: string
  total_parcelas: number
  parcelas_pagas: number
  parcelas_restantes: number
  valor_parcela: number
  valor_total: number
  valor_pago: number
  valor_restante: number
  progresso: number
  primeira_parcela: string
  ultima_parcela_paga: string
  previsao_ultima: string
  parcelas: ParcelaItem[]
  status: 'em_andamento' | 'concluida' | 'atrasada'
}

interface Resumo {
  total_grupos: number
  em_andamento: number
  concluidas: number
  valor_restante_total: number
  valor_mensal_projetado: number
  valor_restante_pj: number
  valor_restante_pf: number
}

interface ProjecaoMes {
  mes: string
  valor: number
  parcelas: number
}

const STATUS_CONFIG = {
  em_andamento: { label: 'Em andamento', color: 'bg-blue-50 text-blue-700', icon: Clock },
  concluida: { label: 'Concluida', color: 'bg-emerald-50 text-emerald-700', icon: CheckCircle2 },
  atrasada: { label: 'Atrasada', color: 'bg-amber-50 text-amber-700', icon: AlertTriangle },
}

const CATEGORY_COLORS: Record<string, string> = {
  'Marketing Digital': 'bg-blue-50 text-blue-700',
  'Pagamento Fornecedores': 'bg-violet-50 text-violet-700',
  'Taxas Checkout': 'bg-amber-50 text-amber-700',
  'Design/Ferramentas': 'bg-purple-50 text-purple-700',
  'IA e Automacao': 'bg-indigo-50 text-indigo-700',
  'Pessoal': 'bg-rose-50 text-rose-600',
  'Outros': 'bg-neutral-100 text-neutral-600',
}

export default function ParcelasPage() {
  const { error: toastError } = useToast()

  const [parcelas, setParcelas] = useState<GrupoParcela[]>([])
  const [resumo, setResumo] = useState<Resumo | null>(null)
  const [projecao, setProjecao] = useState<ProjecaoMes[]>([])
  const [loading, setLoading] = useState(true)
  const [filtroStatus, setFiltroStatus] = useState('')
  const [filtroTipo, setFiltroTipo] = useState('')
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set())

  useEffect(() => {
    carregarDados()
  }, [filtroStatus, filtroTipo])

  const carregarDados = async () => {
    setLoading(true)
    try {
      let url = '/api/parcelas?'
      if (filtroStatus) url += `status=${filtroStatus}&`
      if (filtroTipo) url += `tipo=${filtroTipo}&`

      const res = await fetch(url)
      const data = await res.json()

      if (data.error) throw new Error(data.error)

      setParcelas(data.parcelas || [])
      setResumo(data.resumo || null)
      setProjecao(data.projecao_mensal || [])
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
    if (!mes) return '-'
    const [ano, mesNum] = mes.split('-')
    const meses = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
    return `${meses[parseInt(mesNum) - 1]}/${ano.slice(2)}`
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
        <h1 className="text-2xl font-semibold text-neutral-900">Parcelas</h1>
        <p className="text-neutral-500 text-sm mt-0.5">
          Acompanhe compras parceladas e o saldo restante
        </p>
      </div>

      {/* KPI Cards */}
      {resumo && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-neutral-500">Saldo Restante</p>
              <Layers size={16} strokeWidth={1.5} className="text-neutral-400" />
            </div>
            <p className="text-2xl font-semibold text-neutral-900 mt-1">
              R$ {formatCurrency(resumo.valor_restante_total)}
            </p>
            <p className="text-xs text-neutral-400 mt-0.5">
              {resumo.em_andamento} compras em andamento
            </p>
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-neutral-500">Custo Mensal</p>
              <Calendar size={16} strokeWidth={1.5} className="text-neutral-400" />
            </div>
            <p className="text-2xl font-semibold text-neutral-900 mt-1">
              R$ {formatCurrency(resumo.valor_mensal_projetado)}
            </p>
            <p className="text-xs text-neutral-400 mt-0.5">parcelas por mes</p>
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <p className="text-xs font-medium text-neutral-500">Restante PJ</p>
              </div>
              <Building2 size={16} strokeWidth={1.5} className="text-neutral-400" />
            </div>
            <p className="text-2xl font-semibold text-neutral-900 mt-1">
              R$ {formatCurrency(resumo.valor_restante_pj)}
            </p>
            <p className="text-xs text-neutral-400 mt-0.5">reembolsavel</p>
          </div>

          <div className="bg-white rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                <p className="text-xs font-medium text-neutral-500">Restante PF</p>
              </div>
              <User size={16} strokeWidth={1.5} className="text-neutral-400" />
            </div>
            <p className="text-2xl font-semibold text-neutral-900 mt-1">
              R$ {formatCurrency(resumo.valor_restante_pf)}
            </p>
            <p className="text-xs text-neutral-400 mt-0.5">pessoal</p>
          </div>
        </div>
      )}

      {/* Projecao Mensal */}
      {projecao.length > 0 && projecao.some(p => p.valor > 0) && (
        <div className="bg-white rounded-lg border border-neutral-200 p-4">
          <div className="flex items-center gap-2 mb-3">
            <TrendingDown size={16} strokeWidth={1.5} className="text-neutral-400" />
            <h2 className="text-sm font-semibold text-neutral-900">Projecao de Parcelas Futuras</h2>
          </div>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
            {projecao.map((p) => (
              <div key={p.mes} className="text-center">
                <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">
                  {formatMes(p.mes)}
                </p>
                <p className="text-sm font-mono font-semibold text-neutral-900 mt-1">
                  {p.valor > 0 ? `R$ ${formatCurrency(p.valor)}` : '-'}
                </p>
                {p.parcelas > 0 && (
                  <p className="text-[10px] text-neutral-400">{p.parcelas} parc.</p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-wrap gap-3">
        <select
          value={filtroStatus}
          onChange={(e) => setFiltroStatus(e.target.value)}
          className="px-3 py-2 border border-neutral-200 rounded-lg text-sm bg-white focus:border-neutral-400 outline-none"
        >
          <option value="">Todos os status</option>
          <option value="em_andamento">Em andamento</option>
          <option value="concluida">Concluidas</option>
          <option value="atrasada">Atrasadas</option>
        </select>
        <select
          value={filtroTipo}
          onChange={(e) => setFiltroTipo(e.target.value)}
          className="px-3 py-2 border border-neutral-200 rounded-lg text-sm bg-white focus:border-neutral-400 outline-none"
        >
          <option value="">Todos os tipos</option>
          <option value="PJ">PJ (empresarial)</option>
          <option value="PF">PF (pessoal)</option>
        </select>
      </div>

      {/* Results */}
      {parcelas.length === 0 ? (
        <div className="bg-white rounded-lg border border-neutral-200 p-12 text-center">
          <Layers size={32} strokeWidth={1.5} className="mx-auto text-neutral-300 mb-3" />
          <h3 className="text-sm font-medium text-neutral-900 mb-1">Nenhuma compra parcelada encontrada</h3>
          <p className="text-xs text-neutral-500">
            Parcelas sao detectadas automaticamente pelo padrao na descricao (ex: &quot;LOJA 1/3&quot;, &quot;COMPRA PARC 02/12&quot;).
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {parcelas.map((grupo) => {
            const isExpanded = expandedRows.has(grupo.chave)
            const StatusIcon = STATUS_CONFIG[grupo.status].icon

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
                  {/* Progress ring */}
                  <div className="shrink-0 relative w-10 h-10">
                    <svg className="w-10 h-10 -rotate-90" viewBox="0 0 36 36">
                      <circle cx="18" cy="18" r="15.5" fill="none" stroke="#f5f5f5" strokeWidth="3" />
                      <circle
                        cx="18" cy="18" r="15.5" fill="none"
                        stroke={grupo.status === 'concluida' ? '#10b981' : grupo.status === 'atrasada' ? '#f59e0b' : '#3b82f6'}
                        strokeWidth="3"
                        strokeDasharray={`${grupo.progresso * 0.9738} 97.38`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute inset-0 flex items-center justify-center text-[9px] font-bold text-neutral-700">
                      {grupo.parcelas_pagas}/{grupo.total_parcelas}
                    </span>
                  </div>

                  {/* Description */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-neutral-900 truncate">
                        {grupo.descricao_base}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        grupo.tipo === 'PJ' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                      }`}>
                        {grupo.tipo}
                      </span>
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${STATUS_CONFIG[grupo.status].color}`}>
                        <StatusIcon size={10} className="inline mr-0.5 -mt-px" />
                        {STATUS_CONFIG[grupo.status].label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${CATEGORY_COLORS[grupo.categoria] || 'bg-neutral-100 text-neutral-600'}`}>
                        {grupo.categoria}
                      </span>
                      <span className="text-[11px] text-neutral-400 flex items-center gap-1">
                        <CreditCard size={10} strokeWidth={1.5} />
                        {grupo.cartao_nome}
                      </span>
                      {grupo.previsao_ultima && grupo.status !== 'concluida' && (
                        <span className="text-[11px] text-neutral-400">
                          Termina em {formatMes(grupo.previsao_ultima)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Values */}
                  <div className="text-right shrink-0">
                    <p className="text-sm font-mono font-semibold text-neutral-900">
                      R$ {formatCurrency(grupo.valor_parcela)}
                    </p>
                    <p className="text-[11px] text-neutral-400">por mes</p>
                  </div>

                  <div className="text-right shrink-0 hidden sm:block">
                    <p className={`text-sm font-mono font-semibold ${grupo.valor_restante > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                      R$ {formatCurrency(grupo.valor_restante)}
                    </p>
                    <p className="text-[11px] text-neutral-400">restante</p>
                  </div>

                  {/* Expand */}
                  <div className="shrink-0 text-neutral-400">
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </div>
                </button>

                {/* Expanded detail */}
                {isExpanded && (
                  <div className="border-t border-neutral-100 bg-neutral-50/50">
                    {/* Summary */}
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 px-4 py-3">
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">Valor Total</p>
                        <p className="text-sm font-mono font-medium text-neutral-900 mt-0.5">
                          R$ {formatCurrency(grupo.valor_total)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">Ja Pago</p>
                        <p className="text-sm font-mono font-medium text-emerald-600 mt-0.5">
                          R$ {formatCurrency(grupo.valor_pago)}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">Primeira Parcela</p>
                        <p className="text-sm text-neutral-900 mt-0.5">{formatMes(grupo.primeira_parcela)}</p>
                      </div>
                      <div>
                        <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">Previsao Final</p>
                        <p className="text-sm text-neutral-900 mt-0.5">{formatMes(grupo.previsao_ultima)}</p>
                      </div>
                    </div>

                    {/* Progress bar visual */}
                    <div className="px-4 pb-3">
                      <div className="flex gap-1">
                        {Array.from({ length: grupo.total_parcelas }, (_, i) => {
                          const num = i + 1
                          const paga = grupo.parcelas.some(p => p.parcela_num === num)
                          return (
                            <div
                              key={i}
                              className={`flex-1 h-2 rounded-full transition-colors ${
                                paga
                                  ? grupo.tipo === 'PJ' ? 'bg-emerald-400' : 'bg-blue-400'
                                  : 'bg-neutral-200'
                              }`}
                              title={`Parcela ${num}/${grupo.total_parcelas}${paga ? ' (paga)' : ' (pendente)'}`}
                            />
                          )
                        })}
                      </div>
                      <div className="flex justify-between mt-1">
                        <span className="text-[9px] text-neutral-400">1</span>
                        <span className="text-[9px] text-neutral-400">{grupo.total_parcelas}</span>
                      </div>
                    </div>

                    {/* Parcelas table */}
                    <div className="border-t border-neutral-100 overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-neutral-100">
                            <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider font-medium text-neutral-400">Parcela</th>
                            <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider font-medium text-neutral-400">Mes</th>
                            <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider font-medium text-neutral-400">Data</th>
                            <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">Valor</th>
                            <th className="px-4 py-2 text-center text-[10px] uppercase tracking-wider font-medium text-neutral-400">Fatura</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-neutral-100">
                          {grupo.parcelas.map((p) => (
                            <tr key={p.id} className="bg-white">
                              <td className="px-4 py-2">
                                <span className="text-xs font-mono font-medium text-neutral-700">
                                  {p.parcela_num}/{grupo.total_parcelas}
                                </span>
                              </td>
                              <td className="px-4 py-2 text-xs text-neutral-600">
                                {formatMes(p.mes_referencia)}
                              </td>
                              <td className="px-4 py-2 text-xs font-mono text-neutral-600">
                                {formatDate(p.data)}
                              </td>
                              <td className="px-4 py-2 text-right text-xs font-mono font-medium text-neutral-900">
                                R$ {formatCurrency(p.valor)}
                              </td>
                              <td className="px-4 py-2 text-center">
                                <Link
                                  href={`/faturas/${p.fatura_id}`}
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
