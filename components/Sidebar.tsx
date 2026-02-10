'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Upload,
  FileText,
  Landmark,
  RefreshCw,
  CreditCard,
  Settings,
  Repeat,
  Copy,
  Layers,
  TrendingUp,
  CalendarDays,
  FileBarChart,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react'
import { useState, useEffect } from 'react'

interface NavItem {
  href: string
  label: string
  icon: React.ReactNode
  group?: string
}

const navItems: NavItem[] = [
  { href: '/', label: 'Dashboard', icon: <LayoutDashboard size={18} strokeWidth={1.5} />, group: 'principal' },
  { href: '/upload', label: 'Importar Fatura', icon: <Upload size={18} strokeWidth={1.5} />, group: 'importar' },
  { href: '/extratos', label: 'Importar Extrato', icon: <Landmark size={18} strokeWidth={1.5} />, group: 'importar' },
  { href: '/faturas', label: 'Faturas', icon: <FileText size={18} strokeWidth={1.5} />, group: 'dados' },
  { href: '/recorrentes', label: 'Recorrentes', icon: <Repeat size={18} strokeWidth={1.5} />, group: 'dados' },
  { href: '/duplicatas', label: 'Duplicatas', icon: <Copy size={18} strokeWidth={1.5} />, group: 'dados' },
  { href: '/parcelas', label: 'Parcelas', icon: <Layers size={18} strokeWidth={1.5} />, group: 'dados' },
  { href: '/projecoes', label: 'Projecoes', icon: <TrendingUp size={18} strokeWidth={1.5} />, group: 'dados' },
  { href: '/calendario', label: 'Calendario', icon: <CalendarDays size={18} strokeWidth={1.5} />, group: 'dados' },
  { href: '/reconciliacao', label: 'Reconciliacao', icon: <RefreshCw size={18} strokeWidth={1.5} />, group: 'dados' },
  { href: '/relatorios', label: 'Relatorios', icon: <FileBarChart size={18} strokeWidth={1.5} />, group: 'relatorios' },
  { href: '/insights', label: 'Insights IA', icon: <Sparkles size={18} strokeWidth={1.5} />, group: 'relatorios' },
  { href: '/configuracoes', label: 'Contas e Cartoes', icon: <CreditCard size={18} strokeWidth={1.5} />, group: 'config' },
]

const groupLabels: Record<string, string> = {
  principal: '',
  importar: 'Importar',
  dados: 'Dados',
  relatorios: 'Relatorios',
  config: 'Configuracoes',
}

export default function Sidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)

  // Fechar menu mobile ao navegar
  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  // Fechar mobile menu ao redimensionar para desktop
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileOpen(false)
      }
    }
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/'
    return pathname.startsWith(href)
  }

  // Agrupar items por grupo
  const groups = navItems.reduce<Record<string, NavItem[]>>((acc, item) => {
    const group = item.group || 'principal'
    if (!acc[group]) acc[group] = []
    acc[group].push(item)
    return acc
  }, {})

  const renderNavContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center justify-between h-14 px-4 border-b border-neutral-200 shrink-0">
        <Link href="/" className="flex items-center gap-2">
          <span className="text-[14px] font-semibold text-neutral-900 tracking-tight">
            ORNE
          </span>
          {!collapsed && (
            <span className="text-neutral-400 text-[12px] font-normal">
              Categorizador
            </span>
          )}
        </Link>
        {/* Botao fechar mobile */}
        <button
          onClick={() => setMobileOpen(false)}
          className="md:hidden p-1 text-neutral-400 hover:text-neutral-600 rounded"
        >
          <X size={18} strokeWidth={1.5} />
        </button>
        {/* Botao colapsar desktop */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden md:flex p-1 text-neutral-400 hover:text-neutral-600 rounded"
          title={collapsed ? 'Expandir menu' : 'Recolher menu'}
        >
          {collapsed ? <ChevronRight size={16} strokeWidth={1.5} /> : <ChevronLeft size={16} strokeWidth={1.5} />}
        </button>
      </div>

      {/* Navegacao */}
      <nav className="flex-1 overflow-y-auto py-3 px-2">
        {Object.entries(groups).map(([groupKey, items]) => (
          <div key={groupKey} className="mb-1">
            {!collapsed && groupLabels[groupKey] && (
              <p className="px-2 pt-3 pb-1.5 text-[10px] uppercase tracking-widest font-medium text-neutral-400">
                {groupLabels[groupKey]}
              </p>
            )}
            {collapsed && groupLabels[groupKey] && (
              <div className="mx-2 my-2 border-t border-neutral-100" />
            )}
            {items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`
                  flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] transition-all mb-0.5
                  ${isActive(item.href)
                    ? 'bg-neutral-900 text-white font-medium'
                    : 'text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900'
                  }
                  ${collapsed ? 'justify-center' : ''}
                `}
                title={collapsed ? item.label : undefined}
              >
                <span className="shrink-0">{item.icon}</span>
                {!collapsed && <span>{item.label}</span>}
              </Link>
            ))}
          </div>
        ))}
      </nav>

      {/* Footer da sidebar */}
      <div className="border-t border-neutral-200 px-2 py-3 shrink-0">
        <Link
          href="/configuracoes"
          className={`
            flex items-center gap-2.5 px-2.5 py-2 rounded-md text-[13px] transition-all
            ${isActive('/configuracoes')
              ? 'bg-neutral-900 text-white font-medium'
              : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900'
            }
            ${collapsed ? 'justify-center' : ''}
          `}
          title={collapsed ? 'Configuracoes' : undefined}
        >
          <Settings size={18} strokeWidth={1.5} />
          {!collapsed && <span>Configuracoes</span>}
        </Link>
      </div>
    </div>
  )

  return (
    <>
      {/* Mobile toggle button - Aparece no header mobile */}
      <button
        onClick={() => setMobileOpen(true)}
        className="md:hidden fixed top-3.5 left-3 z-40 p-1.5 bg-white border border-neutral-200 rounded-md text-neutral-600 hover:text-neutral-900 shadow-sm"
        aria-label="Abrir menu"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="3" y1="6" x2="21" y2="6" />
          <line x1="3" y1="12" x2="21" y2="12" />
          <line x1="3" y1="18" x2="21" y2="18" />
        </svg>
      </button>

      {/* Overlay mobile */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 bg-black/20 z-40"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar mobile (drawer) */}
      <aside
        className={`
          md:hidden fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-neutral-200
          transform transition-transform duration-200 ease-in-out
          ${mobileOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {renderNavContent()}
      </aside>

      {/* Sidebar desktop */}
      <aside
        className={`
          hidden md:flex flex-col shrink-0 bg-white border-r border-neutral-200 h-screen sticky top-0
          transition-all duration-200
          ${collapsed ? 'w-16' : 'w-56'}
        `}
      >
        {renderNavContent()}
      </aside>
    </>
  )
}
