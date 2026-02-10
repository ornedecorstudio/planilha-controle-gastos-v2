'use client'

import { useState, useEffect } from 'react'
import {
  FileDown,
  FileSpreadsheet,
  Building2,
  User,
  CreditCard,
  BarChart3,
  Printer,
} from 'lucide-react'
import { useToast } from '@/components/Toast'
import MonthPicker from '@/components/MonthPicker'
import { CashFlowChart } from '@/components/Charts'

// === Types ===
interface CategoriaResumo {
  categoria: string
  pj: number
  pf: number
  total: number
  quantidade: number
}

interface CartaoResumo {
  nome: string
  tipo: string
  pj: number
  pf: number
  total: number
  count: number
}

interface Totais {
  geral: number
  pj: number
  pf: number
  faturas: number
  transacoes: number
}

export default function RelatoriosPage() {
  const { success: toastSuccess, error: toastError } = useToast()

  const [mesSelecionado, setMesSelecionado] = useState(() => {
    const d = new Date()
    return `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`
  })
  const [totais, setTotais] = useState<Totais | null>(null)
  const [categorias, setCategorias] = useState<CategoriaResumo[]>([])
  const [cartoes, setCartoes] = useState<CartaoResumo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (mesSelecionado) carregarDados()
  }, [mesSelecionado])

  const carregarDados = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/relatorio?mes_referencia=${mesSelecionado}`)
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setTotais(data.totais || null)
      setCategorias(data.por_categoria || [])
      setCartoes(data.por_cartao || [])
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

  const formatMesLabel = (mes: string) => {
    const [a, m] = mes.split('-')
    const meses = ['Janeiro', 'Fevereiro', 'Marco', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
    return `${meses[parseInt(m) - 1]} ${a}`
  }

  const handleExport = (formato: string) => {
    window.open(`/api/relatorio?mes_referencia=${mesSelecionado}&formato=${formato}`, '_blank')
    toastSuccess('Download iniciado')
  }

  const handlePrint = () => {
    window.print()
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-neutral-300 border-t-neutral-900" />
      </div>
    )
  }

  return (
    <div className="space-y-6 print:space-y-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Relatorios</h1>
          <p className="text-neutral-500 text-sm mt-0.5">
            Relatorio gerencial e exportacao para contabilidade
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <MonthPicker
            value={mesSelecionado}
            onChange={(v: string) => v && setMesSelecionado(v)}
            placeholder="Selecione o mes"
            allowClear={false}
            label=""
          />
        </div>
      </div>

      {/* Export buttons */}
      <div className="flex flex-wrap gap-2 print:hidden">
        <button
          onClick={() => handleExport('csv_gerencial')}
          className="flex items-center gap-1.5 px-4 py-2 bg-neutral-900 text-white text-sm font-medium rounded-lg hover:bg-neutral-800 transition-colors"
        >
          <FileDown size={16} strokeWidth={1.5} />
          Relatorio Gerencial (CSV)
        </button>
        <button
          onClick={() => handleExport('csv_contador')}
          className="flex items-center gap-1.5 px-4 py-2 bg-white text-neutral-700 text-sm font-medium rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors"
        >
          <FileSpreadsheet size={16} strokeWidth={1.5} />
          Export Contador (CSV)
        </button>
        <button
          onClick={handlePrint}
          className="flex items-center gap-1.5 px-4 py-2 bg-white text-neutral-700 text-sm font-medium rounded-lg border border-neutral-200 hover:bg-neutral-50 transition-colors"
        >
          <Printer size={16} strokeWidth={1.5} />
          Imprimir
        </button>
      </div>

      {/* Print header */}
      <div className="hidden print:block">
        <h1 className="text-xl font-bold text-neutral-900">ORNE DECOR STUDIO LTDA</h1>
        <p className="text-sm text-neutral-500">CNPJ: 46.268.741/0001-59</p>
        <h2 className="text-lg font-semibold text-neutral-800 mt-2">
          Relatorio Gerencial — {formatMesLabel(mesSelecionado)}
        </h2>
        <hr className="mt-2 border-neutral-300" />
      </div>

      {/* KPI Cards */}
      {totais && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 print:grid-cols-4 print:gap-2">
          <div className="bg-white rounded-lg border border-neutral-200 p-4 print:p-2 print:border-neutral-300">
            <p className="text-xs font-medium text-neutral-500">Total Geral</p>
            <p className="text-xl font-semibold text-neutral-900 mt-1 font-mono print:text-base">
              R$ {formatCurrency(totais.geral)}
            </p>
            <p className="text-[10px] text-neutral-400">{totais.transacoes} transacoes</p>
          </div>
          <div className="bg-white rounded-lg border border-neutral-200 p-4 print:p-2">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <p className="text-xs font-medium text-neutral-500">Total PJ</p>
            </div>
            <p className="text-xl font-semibold text-emerald-700 mt-1 font-mono print:text-base">
              R$ {formatCurrency(totais.pj)}
            </p>
            <p className="text-[10px] text-neutral-400">
              {totais.geral > 0 ? ((totais.pj / totais.geral) * 100).toFixed(1) : 0}% reembolsavel
            </p>
          </div>
          <div className="bg-white rounded-lg border border-neutral-200 p-4 print:p-2">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
              <p className="text-xs font-medium text-neutral-500">Total PF</p>
            </div>
            <p className="text-xl font-semibold text-rose-700 mt-1 font-mono print:text-base">
              R$ {formatCurrency(totais.pf)}
            </p>
            <p className="text-[10px] text-neutral-400">
              {totais.geral > 0 ? ((totais.pf / totais.geral) * 100).toFixed(1) : 0}% pessoal
            </p>
          </div>
          <div className="bg-white rounded-lg border border-neutral-200 p-4 print:p-2">
            <p className="text-xs font-medium text-neutral-500">Faturas</p>
            <p className="text-xl font-semibold text-neutral-900 mt-1 print:text-base">{totais.faturas}</p>
            <p className="text-[10px] text-neutral-400">{formatMesLabel(mesSelecionado)}</p>
          </div>
        </div>
      )}

      {/* Por Cartao */}
      {cartoes.length > 0 && (
        <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50 flex items-center gap-2">
            <CreditCard size={14} strokeWidth={1.5} className="text-neutral-400" />
            <h2 className="text-sm font-semibold text-neutral-900">Gastos por Cartao</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-100">
                  <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider font-medium text-neutral-400">Cartao</th>
                  <th className="px-4 py-2 text-center text-[10px] uppercase tracking-wider font-medium text-neutral-400">Tipo</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">PJ</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">PF</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">Total</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">Qtd</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {cartoes.map(c => (
                  <tr key={c.nome}>
                    <td className="px-4 py-2 text-xs font-medium text-neutral-900">{c.nome}</td>
                    <td className="px-4 py-2 text-center">
                      <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                        c.tipo === 'PJ' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                      }`}>
                        {c.tipo || '-'}
                      </span>
                    </td>
                    <td className="px-4 py-2 text-right text-xs font-mono text-emerald-600">R$ {formatCurrency(c.pj)}</td>
                    <td className="px-4 py-2 text-right text-xs font-mono text-rose-600">R$ {formatCurrency(c.pf)}</td>
                    <td className="px-4 py-2 text-right text-xs font-mono font-medium text-neutral-900">R$ {formatCurrency(c.total)}</td>
                    <td className="px-4 py-2 text-right text-xs text-neutral-500">{c.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Por Categoria */}
      {categorias.length > 0 && (
        <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50 flex items-center gap-2">
            <BarChart3 size={14} strokeWidth={1.5} className="text-neutral-400" />
            <h2 className="text-sm font-semibold text-neutral-900">Gastos por Categoria</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-neutral-100">
                  <th className="px-4 py-2 text-left text-[10px] uppercase tracking-wider font-medium text-neutral-400">Categoria</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">PJ</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">PF</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">Total</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">Qtd</th>
                  <th className="px-4 py-2 text-right text-[10px] uppercase tracking-wider font-medium text-neutral-400">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {categorias.map(c => (
                  <tr key={c.categoria}>
                    <td className="px-4 py-2 text-xs font-medium text-neutral-900">{c.categoria}</td>
                    <td className="px-4 py-2 text-right text-xs font-mono text-emerald-600">
                      {c.pj > 0 ? `R$ ${formatCurrency(c.pj)}` : '-'}
                    </td>
                    <td className="px-4 py-2 text-right text-xs font-mono text-rose-600">
                      {c.pf > 0 ? `R$ ${formatCurrency(c.pf)}` : '-'}
                    </td>
                    <td className="px-4 py-2 text-right text-xs font-mono font-medium text-neutral-900">R$ {formatCurrency(c.total)}</td>
                    <td className="px-4 py-2 text-right text-xs text-neutral-500">{c.quantidade}</td>
                    <td className="px-4 py-2 text-right text-xs text-neutral-400">
                      {totais && totais.geral > 0 ? ((c.total / totais.geral) * 100).toFixed(1) : 0}%
                    </td>
                  </tr>
                ))}
                {/* Total row */}
                {totais && (
                  <tr className="bg-neutral-50 font-medium">
                    <td className="px-4 py-2 text-xs text-neutral-900">TOTAL</td>
                    <td className="px-4 py-2 text-right text-xs font-mono text-emerald-700">R$ {formatCurrency(totais.pj)}</td>
                    <td className="px-4 py-2 text-right text-xs font-mono text-rose-700">R$ {formatCurrency(totais.pf)}</td>
                    <td className="px-4 py-2 text-right text-xs font-mono text-neutral-900">R$ {formatCurrency(totais.geral)}</td>
                    <td className="px-4 py-2 text-right text-xs text-neutral-500">{totais.transacoes}</td>
                    <td className="px-4 py-2 text-right text-xs text-neutral-900">100%</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty state */}
      {(!totais || totais.transacoes === 0) && (
        <div className="bg-white rounded-lg border border-neutral-200 p-12 text-center">
          <FileDown size={32} strokeWidth={1.5} className="mx-auto text-neutral-300 mb-3" />
          <h3 className="text-sm font-medium text-neutral-900 mb-1">Nenhum dado para este mes</h3>
          <p className="text-xs text-neutral-500">
            Selecione um mes que tenha faturas importadas para gerar o relatorio.
          </p>
        </div>
      )}
    </div>
  )
}
