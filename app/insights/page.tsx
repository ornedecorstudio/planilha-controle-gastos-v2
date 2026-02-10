'use client'

import { useState, useEffect } from 'react'
import {
  Sparkles,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
  Lightbulb,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Activity,
  Target,
  ArrowUpRight,
  ArrowDownRight,
  CircleDot,
  Zap,
  Heart,
} from 'lucide-react'
import { useToast } from '@/components/Toast'

// === Types ===
interface Alerta {
  tipo: 'anomalia' | 'economia' | 'atencao' | 'positivo'
  titulo: string
  descricao: string
  impacto: 'alto' | 'medio' | 'baixo'
}

interface Tendencia {
  categoria: string
  direcao: 'subindo' | 'descendo' | 'estavel'
  descricao: string
}

interface Recomendacao {
  titulo: string
  descricao: string
  prioridade: 'alta' | 'media' | 'baixa'
}

interface CategoriaDestaque {
  categoria: string
  motivo: string
  variacao_historica: string
}

interface Insights {
  resumo_executivo: string
  alertas: Alerta[]
  tendencias: Tendencia[]
  recomendacoes: Recomendacao[]
  categorias_destaque: CategoriaDestaque[]
  score_saude_financeira: number
}

interface ResumoDados {
  total_transacoes: number
  total_geral: number
  total_pj: number
  total_pf: number
  percentual_pj: number
  por_categoria: {
    categoria: string
    total: number
    pj: number
    pf: number
    quantidade: number
    media_historica: number
  }[]
  comparacao_historica: {
    media_mensal: number
    variacao_total: number
    meses_analisados: number
  }
}

// === Helpers ===
const ALERTA_CONFIG = {
  anomalia: { icon: AlertTriangle, color: 'border-amber-200 bg-amber-50', iconColor: 'text-amber-600', label: 'Anomalia' },
  economia: { icon: Zap, color: 'border-emerald-200 bg-emerald-50', iconColor: 'text-emerald-600', label: 'Economia' },
  atencao: { icon: Activity, color: 'border-rose-200 bg-rose-50', iconColor: 'text-rose-600', label: 'Atencao' },
  positivo: { icon: Heart, color: 'border-blue-200 bg-blue-50', iconColor: 'text-blue-600', label: 'Positivo' },
}

const IMPACTO_COLORS = {
  alto: 'bg-rose-100 text-rose-700',
  medio: 'bg-amber-100 text-amber-700',
  baixo: 'bg-neutral-100 text-neutral-600',
}

const PRIORIDADE_COLORS = {
  alta: 'bg-rose-50 text-rose-700 border-rose-200',
  media: 'bg-amber-50 text-amber-700 border-amber-200',
  baixa: 'bg-neutral-50 text-neutral-600 border-neutral-200',
}

function getScoreColor(score: number): string {
  if (score >= 80) return 'text-emerald-600'
  if (score >= 60) return 'text-amber-600'
  return 'text-rose-600'
}

function getScoreLabel(score: number): string {
  if (score >= 80) return 'Saudavel'
  if (score >= 60) return 'Atencao'
  return 'Critico'
}

function getScoreRingColor(score: number): string {
  if (score >= 80) return 'stroke-emerald-500'
  if (score >= 60) return 'stroke-amber-500'
  return 'stroke-rose-500'
}

export default function InsightsPage() {
  const { error: toastError } = useToast()

  const [insights, setInsights] = useState<Insights | null>(null)
  const [resumoDados, setResumoDados] = useState<ResumoDados | null>(null)
  const [erroIA, setErroIA] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [mesAtual, setMesAtual] = useState(() => {
    const agora = new Date()
    return `${agora.getFullYear()}-${(agora.getMonth() + 1).toString().padStart(2, '0')}`
  })

  const carregarInsights = async () => {
    setLoading(true)
    setInsights(null)
    setErroIA(null)
    try {
      const res = await fetch(`/api/insights?mes_referencia=${mesAtual}`)
      const data = await res.json()

      if (data.error) throw new Error(data.error)

      setInsights(data.insights || null)
      setResumoDados(data.resumo_dados || null)
      setErroIA(data.erro_ia || null)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar insights'
      toastError(message)
      setErroIA(message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    carregarInsights()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mesAtual])

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  const formatMes = (mes: string) => {
    const [ano, mesNum] = mes.split('-')
    const meses = ['Janeiro', 'Fevereiro', 'Marco', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
    return `${meses[parseInt(mesNum) - 1]} ${ano}`
  }

  const mesAnterior = () => {
    const [ano, mes] = mesAtual.split('-').map(Number)
    const d = new Date(ano, mes - 2, 1)
    setMesAtual(`${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`)
  }

  const mesProximo = () => {
    const [ano, mes] = mesAtual.split('-').map(Number)
    const d = new Date(ano, mes, 1)
    setMesAtual(`${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`)
  }

  // Score ring SVG
  const renderScoreRing = (score: number) => {
    const radius = 44
    const circumference = 2 * Math.PI * radius
    const offset = circumference - (score / 100) * circumference

    return (
      <div className="relative w-28 h-28">
        <svg className="w-28 h-28 -rotate-90" viewBox="0 0 100 100">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#e5e5e5" strokeWidth="6" />
          <circle
            cx="50" cy="50" r={radius} fill="none"
            className={getScoreRingColor(score)}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
            style={{ transition: 'stroke-dashoffset 1s ease-in-out' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-2xl font-bold ${getScoreColor(score)}`}>{score}</span>
          <span className={`text-[10px] font-medium ${getScoreColor(score)}`}>{getScoreLabel(score)}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Insights com IA</h1>
          <p className="text-neutral-500 text-sm mt-0.5">
            Analise inteligente dos seus gastos mensais
          </p>
        </div>
        <button
          onClick={carregarInsights}
          disabled={loading}
          className="flex items-center gap-2 px-3 py-2 text-sm bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 disabled:opacity-50 transition-colors"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Analisando...' : 'Reanalisar'}
        </button>
      </div>

      {/* Month Navigation */}
      <div className="flex items-center justify-center gap-4">
        <button onClick={mesAnterior} className="p-2 hover:bg-neutral-100 rounded-lg transition-colors">
          <ChevronLeft size={18} className="text-neutral-600" />
        </button>
        <span className="text-lg font-medium text-neutral-900 min-w-[200px] text-center">
          {formatMes(mesAtual)}
        </span>
        <button onClick={mesProximo} className="p-2 hover:bg-neutral-100 rounded-lg transition-colors">
          <ChevronRight size={18} className="text-neutral-600" />
        </button>
      </div>

      {/* Loading */}
      {loading && (
        <div className="flex flex-col items-center justify-center py-20">
          <div className="relative">
            <div className="animate-spin rounded-full h-12 w-12 border-2 border-neutral-200 border-t-neutral-900" />
            <Sparkles size={20} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-neutral-600" />
          </div>
          <p className="text-sm text-neutral-500 mt-4">Analisando seus gastos com IA...</p>
          <p className="text-xs text-neutral-400 mt-1">Isso pode levar alguns segundos</p>
        </div>
      )}

      {/* Error State */}
      {!loading && erroIA && !insights && (
        <div className="bg-white rounded-lg border border-neutral-200 p-12 text-center">
          <AlertTriangle size={32} strokeWidth={1.5} className="mx-auto text-amber-400 mb-3" />
          <h3 className="text-sm font-medium text-neutral-900 mb-1">Nao foi possivel gerar insights</h3>
          <p className="text-xs text-neutral-500">{erroIA}</p>
          <button
            onClick={carregarInsights}
            className="mt-4 px-4 py-2 text-sm bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* Insights Content */}
      {!loading && insights && resumoDados && (
        <div className="space-y-6">

          {/* Top Row: Score + Executive Summary + Quick Stats */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            {/* Score */}
            <div className="bg-white rounded-lg border border-neutral-200 p-6 flex flex-col items-center justify-center">
              <p className="text-xs font-medium text-neutral-500 mb-3">Saude Financeira</p>
              {renderScoreRing(insights.score_saude_financeira)}
              <p className="text-xs text-neutral-400 mt-2">
                {insights.score_saude_financeira >= 80 ? 'Parabens! Financas equilibradas.' :
                 insights.score_saude_financeira >= 60 ? 'Alguns pontos de atencao.' :
                 'Necessita atencao urgente.'}
              </p>
            </div>

            {/* Executive Summary */}
            <div className="bg-white rounded-lg border border-neutral-200 p-6 lg:col-span-2">
              <div className="flex items-center gap-2 mb-3">
                <Sparkles size={16} className="text-neutral-400" />
                <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider">Resumo Executivo</p>
              </div>
              <p className="text-sm text-neutral-700 leading-relaxed">
                {insights.resumo_executivo}
              </p>

              {/* Quick numbers */}
              <div className="grid grid-cols-3 gap-4 mt-5 pt-4 border-t border-neutral-100">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">Total Mes</p>
                  <p className="text-lg font-semibold text-neutral-900 mt-0.5">R$ {formatCurrency(resumoDados.total_geral)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">PJ (Empresa)</p>
                  <p className="text-lg font-semibold text-emerald-600 mt-0.5">R$ {formatCurrency(resumoDados.total_pj)}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">PF (Pessoal)</p>
                  <p className="text-lg font-semibold text-rose-600 mt-0.5">R$ {formatCurrency(resumoDados.total_pf)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Alerts */}
          {insights.alertas && insights.alertas.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 mb-3 flex items-center gap-2">
                <AlertTriangle size={16} className="text-amber-500" />
                Alertas ({insights.alertas.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {insights.alertas.map((alerta, i) => {
                  const config = ALERTA_CONFIG[alerta.tipo] || ALERTA_CONFIG.atencao
                  const Icon = config.icon
                  return (
                    <div key={i} className={`rounded-lg border p-4 ${config.color}`}>
                      <div className="flex items-start gap-3">
                        <Icon size={18} className={`shrink-0 mt-0.5 ${config.iconColor}`} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-medium text-neutral-900">{alerta.titulo}</span>
                            <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${IMPACTO_COLORS[alerta.impacto]}`}>
                              {alerta.impacto}
                            </span>
                          </div>
                          <p className="text-xs text-neutral-600 mt-1 leading-relaxed">{alerta.descricao}</p>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          )}

          {/* Trends + Recommendations side by side */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

            {/* Trends */}
            {insights.tendencias && insights.tendencias.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 mb-3 flex items-center gap-2">
                  <TrendingUp size={16} className="text-blue-500" />
                  Tendencias
                </h2>
                <div className="bg-white rounded-lg border border-neutral-200 divide-y divide-neutral-100">
                  {insights.tendencias.map((t, i) => (
                    <div key={i} className="flex items-center gap-3 p-3.5">
                      <div className={`shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
                        t.direcao === 'subindo' ? 'bg-rose-50' :
                        t.direcao === 'descendo' ? 'bg-emerald-50' :
                        'bg-neutral-50'
                      }`}>
                        {t.direcao === 'subindo' ? (
                          <ArrowUpRight size={16} className="text-rose-500" />
                        ) : t.direcao === 'descendo' ? (
                          <ArrowDownRight size={16} className="text-emerald-500" />
                        ) : (
                          <Minus size={16} className="text-neutral-400" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-neutral-900">{t.categoria}</p>
                        <p className="text-xs text-neutral-500 mt-0.5">{t.descricao}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Recommendations */}
            {insights.recomendacoes && insights.recomendacoes.length > 0 && (
              <div>
                <h2 className="text-sm font-semibold text-neutral-900 mb-3 flex items-center gap-2">
                  <Lightbulb size={16} className="text-amber-500" />
                  Recomendacoes
                </h2>
                <div className="space-y-2">
                  {insights.recomendacoes.map((r, i) => (
                    <div key={i} className={`rounded-lg border p-3.5 ${PRIORIDADE_COLORS[r.prioridade]}`}>
                      <div className="flex items-start gap-3">
                        <Target size={16} className="shrink-0 mt-0.5 opacity-60" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">{r.titulo}</span>
                          </div>
                          <p className="text-xs mt-1 opacity-80 leading-relaxed">{r.descricao}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Categories Highlights */}
          {insights.categorias_destaque && insights.categorias_destaque.length > 0 && (
            <div>
              <h2 className="text-sm font-semibold text-neutral-900 mb-3 flex items-center gap-2">
                <CircleDot size={16} className="text-violet-500" />
                Categorias em Destaque
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {insights.categorias_destaque.map((c, i) => (
                  <div key={i} className="bg-white rounded-lg border border-neutral-200 p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-neutral-900">{c.categoria}</span>
                      <span className="text-xs font-mono font-medium text-neutral-500">{c.variacao_historica}</span>
                    </div>
                    <p className="text-xs text-neutral-500 leading-relaxed">{c.motivo}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Data summary footer */}
          <div className="bg-neutral-50 rounded-lg border border-neutral-200 p-4">
            <div className="flex items-center gap-2 text-xs text-neutral-400">
              <ShieldCheck size={14} />
              <span>
                Analise baseada em {resumoDados.total_transacoes} transacoes de {formatMes(mesAtual)}
                {resumoDados.comparacao_historica.meses_analisados > 0 &&
                  ` comparadas com ${resumoDados.comparacao_historica.meses_analisados} meses anteriores`
                }.
                Gerado por Claude AI.
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
