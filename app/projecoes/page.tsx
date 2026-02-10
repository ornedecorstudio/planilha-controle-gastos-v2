'use client'

import { useState, useEffect } from 'react'
import {
  TrendingUp,
  Target,
  Calendar,
  Building2,
  User,
} from 'lucide-react'
import { useToast } from '@/components/Toast'
import MonthPicker from '@/components/MonthPicker'
import { ProjectionChart, BudgetBar } from '@/components/Charts'

// === Types ===
interface GastoPorCategoria {
  categoria: string
  total: number
  pj: number
  pf: number
}

interface ProjecaoMes {
  mes: string
  label: string
  total: number
  pj: number
  pf: number
}

interface MediaCategoria {
  categoria: string
  media_mensal: number
}

export default function ProjecoesPage() {
  const { error: toastError } = useToast()

  const [gastos, setGastos] = useState<GastoPorCategoria[]>([])
  const [projecao, setProjecao] = useState<ProjecaoMes[]>([])
  const [medias, setMedias] = useState<MediaCategoria[]>([])
  const [mesSelecionado, setMesSelecionado] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    carregarDados()
  }, [mesSelecionado])

  const carregarDados = async () => {
    setLoading(true)
    try {
      let url = '/api/orcamento'
      if (mesSelecionado) url += `?mes_referencia=${mesSelecionado}`

      const res = await fetch(url)
      const data = await res.json()

      setGastos(data.gastos_por_categoria || [])
      setProjecao(data.projecao || [])
      setMedias(data.media_por_categoria || [])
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

  // Build projection chart data
  const chartData = projecao.map(p => ({
    label: p.label,
    real: p.label.endsWith('*') ? null : (p.total > 0 ? p.total : null),
    projetado: p.label.endsWith('*') ? p.total : null,
  }))

  const totalGastoMes = gastos.reduce((a, g) => a + g.total, 0)
  const totalPJ = gastos.reduce((a, g) => a + g.pj, 0)
  const totalPF = gastos.reduce((a, g) => a + g.pf, 0)
  const mediaTotal = medias.reduce((a, m) => a + m.media_mensal, 0)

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
          <h1 className="text-2xl font-semibold text-neutral-900">Projecoes e Orcamento</h1>
          <p className="text-neutral-500 text-sm mt-0.5">
            Analise de tendencias e controle de gastos por categoria
          </p>
        </div>
        <MonthPicker
          value={mesSelecionado}
          onChange={(v: string) => setMesSelecionado(v)}
          placeholder="Mes atual"
          allowClear={true}
          label=""
        />
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg border border-neutral-200 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-neutral-500">Gasto no Mes</p>
            <Calendar size={16} strokeWidth={1.5} className="text-neutral-400" />
          </div>
          <p className="text-2xl font-semibold text-neutral-900 mt-1">
            R$ {formatCurrency(totalGastoMes)}
          </p>
          <p className="text-xs text-neutral-400 mt-0.5">{gastos.length} categorias</p>
        </div>

        <div className="bg-white rounded-lg border border-neutral-200 p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-neutral-500">Media Mensal</p>
            <TrendingUp size={16} strokeWidth={1.5} className="text-neutral-400" />
          </div>
          <p className="text-2xl font-semibold text-neutral-900 mt-1">
            R$ {formatCurrency(mediaTotal)}
          </p>
          <p className="text-xs text-neutral-400 mt-0.5">ultimos 6 meses</p>
        </div>

        <div className="bg-white rounded-lg border border-neutral-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <p className="text-xs font-medium text-neutral-500">PJ no Mes</p>
            </div>
            <Building2 size={16} strokeWidth={1.5} className="text-neutral-400" />
          </div>
          <p className="text-2xl font-semibold text-neutral-900 mt-1">
            R$ {formatCurrency(totalPJ)}
          </p>
        </div>

        <div className="bg-white rounded-lg border border-neutral-200 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              <p className="text-xs font-medium text-neutral-500">PF no Mes</p>
            </div>
            <User size={16} strokeWidth={1.5} className="text-neutral-400" />
          </div>
          <p className="text-2xl font-semibold text-neutral-900 mt-1">
            R$ {formatCurrency(totalPF)}
          </p>
        </div>
      </div>

      {/* Projection Chart */}
      {chartData.length > 0 && chartData.some(d => d.real !== null || d.projetado !== null) && (
        <div className="bg-white rounded-lg border border-neutral-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-neutral-900">Projecao de Gastos</h2>
            <span className="text-[10px] text-neutral-400">* = projetado (media historica)</span>
          </div>
          <ProjectionChart data={chartData} />
        </div>
      )}

      {/* Category Breakdown with Budget Bars */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Gastos por Categoria no Mes */}
        <div className="bg-white rounded-lg border border-neutral-200 p-4">
          <div className="flex items-center gap-2 mb-4">
            <Target size={16} strokeWidth={1.5} className="text-neutral-400" />
            <h2 className="text-sm font-semibold text-neutral-900">Gastos por Categoria (Mes)</h2>
          </div>
          {gastos.length === 0 ? (
            <p className="text-neutral-500 text-[13px] py-6 text-center">Nenhum gasto no periodo.</p>
          ) : (
            <div className="space-y-4">
              {gastos.slice(0, 12).map((g) => {
                const media = medias.find(m => m.categoria === g.categoria)?.media_mensal || 0
                return (
                  <BudgetBar
                    key={g.categoria}
                    categoria={g.categoria}
                    gasto={g.total}
                    orcamento={media > 0 ? media : g.total}
                  />
                )
              })}
            </div>
          )}
        </div>

        {/* Media Mensal por Categoria */}
        <div className="bg-white rounded-lg border border-neutral-200 p-4">
          <div className="flex items-center gap-2 mb-4">
            <TrendingUp size={16} strokeWidth={1.5} className="text-neutral-400" />
            <h2 className="text-sm font-semibold text-neutral-900">Media Mensal por Categoria</h2>
          </div>
          {medias.length === 0 ? (
            <p className="text-neutral-500 text-[13px] py-6 text-center">Dados insuficientes para calcular media.</p>
          ) : (
            <div className="space-y-2">
              {medias.slice(0, 15).map((m, i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <span className="text-[12px] text-neutral-700 min-w-[120px] truncate">{m.categoria}</span>
                  <div className="flex-1 h-1.5 bg-neutral-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-400 rounded-full transition-all"
                      style={{ width: `${mediaTotal > 0 ? (m.media_mensal / mediaTotal) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="font-mono text-[12px] font-medium text-neutral-900 w-24 text-right">
                    R$ {formatCurrency(m.media_mensal)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Projecao Tabela */}
      {projecao.length > 0 && (
        <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50">
            <h2 className="text-sm font-semibold text-neutral-900">Detalhamento Mensal</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-100">
                  <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider font-medium text-neutral-400">Mes</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">Total</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">PJ</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">PF</th>
                  <th className="px-4 py-2 text-center text-[10px] uppercase tracking-wider font-medium text-neutral-400">Tipo</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {projecao.map((p) => {
                  const isProj = p.label.endsWith('*')
                  return (
                    <tr key={p.mes} className={isProj ? 'bg-neutral-50/50' : ''}>
                      <td className="px-4 py-2 text-xs font-medium text-neutral-700">
                        {p.label}
                      </td>
                      <td className="px-4 py-2 text-right text-xs font-mono text-neutral-900">
                        {p.total > 0 ? `R$ ${formatCurrency(p.total)}` : '-'}
                      </td>
                      <td className="px-4 py-2 text-right text-xs font-mono text-emerald-600">
                        {p.pj > 0 ? `R$ ${formatCurrency(p.pj)}` : '-'}
                      </td>
                      <td className="px-4 py-2 text-right text-xs font-mono text-rose-600">
                        {p.pf > 0 ? `R$ ${formatCurrency(p.pf)}` : '-'}
                      </td>
                      <td className="px-4 py-2 text-center">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                          isProj ? 'bg-neutral-100 text-neutral-500' : 'bg-blue-50 text-blue-700'
                        }`}>
                          {isProj ? 'Projetado' : 'Realizado'}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
