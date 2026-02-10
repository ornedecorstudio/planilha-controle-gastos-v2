'use client'

import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell,
  LineChart, Line,
} from 'recharts'

// === Shared tooltip style ===
const tooltipStyle = {
  contentStyle: {
    backgroundColor: '#fff',
    border: '1px solid #e5e5e5',
    borderRadius: '8px',
    fontSize: '12px',
    padding: '8px 12px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
  },
  labelStyle: { fontWeight: 600, color: '#171717', marginBottom: '4px' },
}

// Format currency for tooltips
const formatBRL = (value: number) =>
  `R$ ${value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

// === Monthly Cash Flow Bar Chart (PJ vs PF) ===
interface CashFlowData {
  mes: string
  label: string
  pj: number
  pf: number
  total: number
}

export function CashFlowChart({ data }: { data: CashFlowData[] }) {
  if (!data || data.length === 0) return null

  return (
    <ResponsiveContainer width="100%" height={280}>
      <BarChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 11, fill: '#a3a3a3' }}
          axisLine={{ stroke: '#e5e5e5' }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 10, fill: '#a3a3a3' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
          width={45}
        />
        <Tooltip
          {...tooltipStyle}
          formatter={(value: unknown, name: unknown) => [
            formatBRL(Number(value)),
            String(name) === 'pj' ? 'PJ (reembolsavel)' : 'PF (pessoal)',
          ]}
        />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
          formatter={(value: string) => value === 'pj' ? 'PJ' : 'PF'}
        />
        <Bar dataKey="pj" fill="#10b981" radius={[3, 3, 0, 0]} maxBarSize={32} />
        <Bar dataKey="pf" fill="#f43f5e" radius={[3, 3, 0, 0]} maxBarSize={32} />
      </BarChart>
    </ResponsiveContainer>
  )
}

// === Area Chart for Expense Trend ===
interface TrendData {
  label: string
  valor: number
  projetado?: number
}

export function TrendAreaChart({ data, color = '#3b82f6' }: { data: TrendData[]; color?: string }) {
  if (!data || data.length === 0) return null

  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
        <defs>
          <linearGradient id={`gradient-${color}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={color} stopOpacity={0.15} />
            <stop offset="95%" stopColor={color} stopOpacity={0.01} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 10, fill: '#a3a3a3' }}
          axisLine={{ stroke: '#e5e5e5' }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 10, fill: '#a3a3a3' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
          width={45}
        />
        <Tooltip {...tooltipStyle} formatter={(value: unknown) => [formatBRL(Number(value)), 'Valor']} />
        <Area
          type="monotone"
          dataKey="valor"
          stroke={color}
          strokeWidth={2}
          fill={`url(#gradient-${color})`}
        />
        {data.some(d => d.projetado !== undefined) && (
          <Area
            type="monotone"
            dataKey="projetado"
            stroke={color}
            strokeWidth={2}
            strokeDasharray="5 5"
            fill="none"
          />
        )}
      </AreaChart>
    </ResponsiveContainer>
  )
}

// === Pie/Donut Chart for Category Breakdown ===
interface CategoryData {
  nome: string
  valor: number
  cor?: string
}

const PIE_COLORS = [
  '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899',
  '#06b6d4', '#f97316', '#6366f1', '#14b8a6', '#e11d48',
  '#84cc16', '#a855f7',
]

export function CategoryDonutChart({ data, total }: { data: CategoryData[]; total: number }) {
  if (!data || data.length === 0) return null

  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          innerRadius={55}
          outerRadius={85}
          paddingAngle={2}
          dataKey="valor"
          nameKey="nome"
          strokeWidth={0}
        >
          {data.map((_, index) => (
            <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
          ))}
        </Pie>
        <Tooltip
          {...tooltipStyle}
          formatter={(value: unknown, name: unknown) => [
            `${formatBRL(Number(value))} (${total > 0 ? ((Number(value) / total) * 100).toFixed(1) : 0}%)`,
            String(name),
          ]}
        />
        <text x="50%" y="48%" textAnchor="middle" fill="#171717" fontSize="16" fontWeight="600">
          {formatBRL(total)}
        </text>
        <text x="50%" y="56%" textAnchor="middle" fill="#a3a3a3" fontSize="10">
          total
        </text>
      </PieChart>
    </ResponsiveContainer>
  )
}

// === Projection Line Chart ===
interface ProjectionData {
  label: string
  real: number | null
  projetado: number | null
}

export function ProjectionChart({ data }: { data: ProjectionData[] }) {
  if (!data || data.length === 0) return null

  return (
    <ResponsiveContainer width="100%" height={250}>
      <LineChart data={data} margin={{ top: 5, right: 5, left: 0, bottom: 5 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#f5f5f5" vertical={false} />
        <XAxis
          dataKey="label"
          tick={{ fontSize: 10, fill: '#a3a3a3' }}
          axisLine={{ stroke: '#e5e5e5' }}
          tickLine={false}
        />
        <YAxis
          tick={{ fontSize: 10, fill: '#a3a3a3' }}
          axisLine={false}
          tickLine={false}
          tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`}
          width={45}
        />
        <Tooltip
          {...tooltipStyle}
          formatter={(value: unknown, name: unknown) => [
            value !== null && value !== undefined ? formatBRL(Number(value)) : '-',
            String(name) === 'real' ? 'Realizado' : 'Projetado',
          ]}
        />
        <Legend
          iconType="circle"
          iconSize={8}
          wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }}
          formatter={(v: string) => v === 'real' ? 'Realizado' : 'Projetado'}
        />
        <Line
          type="monotone"
          dataKey="real"
          stroke="#171717"
          strokeWidth={2}
          dot={{ fill: '#171717', r: 3 }}
          connectNulls={false}
        />
        <Line
          type="monotone"
          dataKey="projetado"
          stroke="#a3a3a3"
          strokeWidth={2}
          strokeDasharray="5 5"
          dot={{ fill: '#a3a3a3', r: 3 }}
          connectNulls={false}
        />
      </LineChart>
    </ResponsiveContainer>
  )
}

// === Budget Progress Bar ===
interface BudgetBarProps {
  categoria: string
  gasto: number
  orcamento: number
  cor?: string
}

export function BudgetBar({ categoria, gasto, orcamento, cor }: BudgetBarProps) {
  const percentual = orcamento > 0 ? (gasto / orcamento) * 100 : 0
  const excedeu = percentual > 100

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-medium text-neutral-700">{categoria}</span>
        <span className={`text-[11px] font-mono font-medium ${excedeu ? 'text-rose-600' : 'text-neutral-600'}`}>
          {formatBRL(gasto)} / {formatBRL(orcamento)}
        </span>
      </div>
      <div className="h-2 bg-neutral-100 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all ${
            excedeu ? 'bg-rose-500' : percentual > 80 ? 'bg-amber-500' : cor || 'bg-emerald-500'
          }`}
          style={{ width: `${Math.min(percentual, 100)}%` }}
        />
      </div>
      <div className="flex items-center justify-between">
        <span className={`text-[10px] ${excedeu ? 'text-rose-500 font-medium' : 'text-neutral-400'}`}>
          {excedeu ? `${(percentual - 100).toFixed(0)}% acima` : `${percentual.toFixed(0)}% utilizado`}
        </span>
        <span className="text-[10px] text-neutral-400">
          {orcamento > gasto ? `Faltam ${formatBRL(orcamento - gasto)}` : ''}
        </span>
      </div>
    </div>
  )
}
