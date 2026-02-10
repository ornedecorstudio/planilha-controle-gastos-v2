'use client'

import { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, CreditCard } from 'lucide-react'
import { useToast } from '@/components/Toast'

// === Types ===
interface Transacao {
  id: string
  data: string
  descricao: string
  valor: number
  categoria: string
  tipo: 'PJ' | 'PF'
  faturas?: { mes_referencia: string }
}

interface DayData {
  date: string
  dayNum: number
  isCurrentMonth: boolean
  transacoes: Transacao[]
  totalPJ: number
  totalPF: number
  total: number
}

const MESES = [
  'Janeiro', 'Fevereiro', 'Marco', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
]

const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab']

export default function CalendarioPage() {
  const { error: toastError } = useToast()

  const [transacoes, setTransacoes] = useState<Transacao[]>([])
  const [loading, setLoading] = useState(true)
  const [ano, setAno] = useState(new Date().getFullYear())
  const [mes, setMes] = useState(new Date().getMonth()) // 0-indexed
  const [selectedDay, setSelectedDay] = useState<DayData | null>(null)

  useEffect(() => {
    carregarDados()
  }, [ano, mes])

  const carregarDados = async () => {
    setLoading(true)
    try {
      const mesStr = `${ano}-${(mes + 1).toString().padStart(2, '0')}`
      const res = await fetch(`/api/transacoes?all=true&mes_referencia=${mesStr}`)
      const data = await res.json()

      if (data.error) throw new Error(data.error)

      setTransacoes(data.transacoes || [])
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro ao carregar'
      toastError(message)
    } finally {
      setLoading(false)
    }
  }

  // Build calendar grid
  const calendarDays = useMemo(() => {
    const firstDay = new Date(ano, mes, 1)
    const lastDay = new Date(ano, mes + 1, 0)
    const startDayOfWeek = firstDay.getDay() // 0=Sun
    const daysInMonth = lastDay.getDate()

    // Index transactions by date
    const txByDate: Record<string, Transacao[]> = {}
    for (const t of transacoes) {
      if (!t.data) continue
      const dateKey = t.data.substring(0, 10)
      if (!txByDate[dateKey]) txByDate[dateKey] = []
      txByDate[dateKey].push(t)
    }

    const days: DayData[] = []

    // Previous month padding
    const prevMonthLast = new Date(ano, mes, 0).getDate()
    for (let i = startDayOfWeek - 1; i >= 0; i--) {
      const dayNum = prevMonthLast - i
      const d = new Date(ano, mes - 1, dayNum)
      const dateStr = d.toISOString().substring(0, 10)
      days.push({ date: dateStr, dayNum, isCurrentMonth: false, transacoes: [], totalPJ: 0, totalPF: 0, total: 0 })
    }

    // Current month
    for (let d = 1; d <= daysInMonth; d++) {
      const date = new Date(ano, mes, d)
      const dateStr = `${ano}-${(mes + 1).toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`
      const dayTx = txByDate[dateStr] || []
      const totalPJ = dayTx.filter(t => t.tipo === 'PJ').reduce((a, t) => a + (parseFloat(String(t.valor)) || 0), 0)
      const totalPF = dayTx.filter(t => t.tipo === 'PF').reduce((a, t) => a + (parseFloat(String(t.valor)) || 0), 0)

      days.push({
        date: dateStr,
        dayNum: d,
        isCurrentMonth: true,
        transacoes: dayTx,
        totalPJ,
        totalPF,
        total: totalPJ + totalPF,
      })
    }

    // Next month padding (fill to complete last row)
    const remaining = 7 - (days.length % 7)
    if (remaining < 7) {
      for (let d = 1; d <= remaining; d++) {
        const date = new Date(ano, mes + 1, d)
        const dateStr = date.toISOString().substring(0, 10)
        days.push({ date: dateStr, dayNum: d, isCurrentMonth: false, transacoes: [], totalPJ: 0, totalPF: 0, total: 0 })
      }
    }

    return days
  }, [ano, mes, transacoes])

  const goToPrev = () => {
    if (mes === 0) { setMes(11); setAno(ano - 1) }
    else setMes(mes - 1)
    setSelectedDay(null)
  }

  const goToNext = () => {
    if (mes === 11) { setMes(0); setAno(ano + 1) }
    else setMes(mes + 1)
    setSelectedDay(null)
  }

  const goToToday = () => {
    setAno(new Date().getFullYear())
    setMes(new Date().getMonth())
    setSelectedDay(null)
  }

  const formatCurrency = (value: number) => {
    return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  const formatDate = (date: string) => {
    return new Date(date + 'T12:00:00').toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  }

  const today = new Date().toISOString().substring(0, 10)

  // Max value for heat intensity
  const maxDayTotal = Math.max(...calendarDays.filter(d => d.isCurrentMonth).map(d => d.total), 1)

  // Month totals
  const monthTotalPJ = calendarDays.filter(d => d.isCurrentMonth).reduce((a, d) => a + d.totalPJ, 0)
  const monthTotalPF = calendarDays.filter(d => d.isCurrentMonth).reduce((a, d) => a + d.totalPF, 0)
  const monthTotal = monthTotalPJ + monthTotalPF
  const daysWithTx = calendarDays.filter(d => d.isCurrentMonth && d.transacoes.length > 0).length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-neutral-900">Calendario Financeiro</h1>
          <p className="text-neutral-500 text-sm mt-0.5">
            Visualize seus gastos dia a dia
          </p>
        </div>

        {/* Month navigation */}
        <div className="flex items-center gap-2">
          <button onClick={goToPrev} className="p-2 text-neutral-500 hover:text-neutral-900 border border-neutral-200 rounded-lg hover:bg-neutral-50">
            <ChevronLeft size={16} strokeWidth={1.5} />
          </button>
          <div className="text-center min-w-[160px]">
            <p className="text-sm font-semibold text-neutral-900">{MESES[mes]} {ano}</p>
          </div>
          <button onClick={goToNext} className="p-2 text-neutral-500 hover:text-neutral-900 border border-neutral-200 rounded-lg hover:bg-neutral-50">
            <ChevronRight size={16} strokeWidth={1.5} />
          </button>
          <button onClick={goToToday} className="px-3 py-2 text-xs font-medium text-neutral-600 border border-neutral-200 rounded-lg hover:bg-neutral-50">
            Hoje
          </button>
        </div>
      </div>

      {/* Month summary */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-lg border border-neutral-200 p-3">
          <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">Total</p>
          <p className="text-lg font-semibold text-neutral-900 mt-0.5 font-mono">R$ {formatCurrency(monthTotal)}</p>
        </div>
        <div className="bg-white rounded-lg border border-neutral-200 p-3">
          <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">PJ</p>
          <p className="text-lg font-semibold text-emerald-600 mt-0.5 font-mono">R$ {formatCurrency(monthTotalPJ)}</p>
        </div>
        <div className="bg-white rounded-lg border border-neutral-200 p-3">
          <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">PF</p>
          <p className="text-lg font-semibold text-rose-600 mt-0.5 font-mono">R$ {formatCurrency(monthTotalPF)}</p>
        </div>
        <div className="bg-white rounded-lg border border-neutral-200 p-3">
          <p className="text-[10px] uppercase tracking-wider text-neutral-400 font-medium">Dias com Gastos</p>
          <p className="text-lg font-semibold text-neutral-900 mt-0.5">{daysWithTx}</p>
        </div>
      </div>

      {/* Calendar Grid */}
      <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-neutral-300 border-t-neutral-900" />
          </div>
        ) : (
          <>
            {/* Day headers */}
            <div className="grid grid-cols-7 border-b border-neutral-100 bg-neutral-50">
              {DIAS_SEMANA.map(dia => (
                <div key={dia} className="px-2 py-2 text-center text-[10px] uppercase tracking-wider font-medium text-neutral-400">
                  {dia}
                </div>
              ))}
            </div>

            {/* Calendar cells */}
            <div className="grid grid-cols-7">
              {calendarDays.map((day, idx) => {
                const isToday = day.date === today
                const hasTransactions = day.transacoes.length > 0
                const intensity = day.total > 0 ? Math.min(day.total / maxDayTotal, 1) : 0
                const isSelected = selectedDay?.date === day.date

                return (
                  <button
                    key={idx}
                    onClick={() => hasTransactions ? setSelectedDay(isSelected ? null : day) : null}
                    className={`
                      relative min-h-[72px] sm:min-h-[80px] p-1.5 border-b border-r border-neutral-100 text-left transition-colors
                      ${!day.isCurrentMonth ? 'bg-neutral-50/50' : ''}
                      ${isSelected ? 'bg-blue-50 ring-1 ring-blue-200' : ''}
                      ${hasTransactions ? 'cursor-pointer hover:bg-neutral-50' : 'cursor-default'}
                    `}
                  >
                    <span className={`
                      inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-medium
                      ${isToday ? 'bg-neutral-900 text-white' : !day.isCurrentMonth ? 'text-neutral-300' : 'text-neutral-600'}
                    `}>
                      {day.dayNum}
                    </span>

                    {hasTransactions && day.isCurrentMonth && (
                      <div className="mt-0.5 space-y-0.5">
                        {day.totalPJ > 0 && (
                          <div
                            className="h-1 rounded-full bg-emerald-400"
                            style={{ opacity: 0.4 + intensity * 0.6 }}
                          />
                        )}
                        {day.totalPF > 0 && (
                          <div
                            className="h-1 rounded-full bg-rose-400"
                            style={{ opacity: 0.4 + intensity * 0.6 }}
                          />
                        )}
                        <p className="text-[9px] font-mono font-medium text-neutral-500 hidden sm:block">
                          R$ {day.total >= 1000 ? `${(day.total / 1000).toFixed(1)}k` : formatCurrency(day.total)}
                        </p>
                      </div>
                    )}
                  </button>
                )
              })}
            </div>
          </>
        )}
      </div>

      {/* Selected day detail */}
      {selectedDay && selectedDay.transacoes.length > 0 && (
        <div className="bg-white rounded-lg border border-neutral-200 overflow-hidden">
          <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-neutral-900 capitalize">
              {formatDate(selectedDay.date)}
            </h2>
            <span className="text-xs text-neutral-500">
              {selectedDay.transacoes.length} transacoes · R$ {formatCurrency(selectedDay.total)}
            </span>
          </div>
          <div className="divide-y divide-neutral-100">
            {selectedDay.transacoes.map(t => (
              <div key={t.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className={`shrink-0 w-1.5 h-1.5 rounded-full ${t.tipo === 'PJ' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                <span className="text-xs text-neutral-900 flex-1 truncate">{t.descricao}</span>
                <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
                  t.tipo === 'PJ' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
                }`}>
                  {t.tipo}
                </span>
                <span className="text-xs font-mono font-medium text-neutral-900 shrink-0">
                  R$ {formatCurrency(parseFloat(String(t.valor)) || 0)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
