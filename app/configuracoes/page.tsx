'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  CreditCard, Landmark, Plus, Pencil, Trash2, X, Check,
  Building2, User, ToggleLeft, ToggleRight, Filter,
} from 'lucide-react'
import { useToast } from '@/components/Toast'

// === Types ===
interface Cartao {
  id: string
  nome: string
  banco: string
  tipo: 'PF' | 'PJ'
  bandeira?: string | null
  ultimos_digitos?: string | null
  limite?: number | null
  dia_fechamento?: number | null
  dia_vencimento?: number | null
  ativo: boolean
}

interface ContaBancaria {
  id: string
  nome: string
  banco: string
  tipo: 'PF' | 'PJ'
  agencia?: string | null
  conta?: string | null
  saldo_atual?: number | null
  ativo: boolean
}

interface RegraUsuario {
  id: string
  padrao: string
  tipo_match: 'contem' | 'comeca_com' | 'exato'
  categoria: string
  tipo: 'PJ' | 'PF'
  incluir: boolean
  prioridade: number
  notas?: string | null
  ativo: boolean
  created_at?: string
}

interface CategoriaOption {
  id: string
  nome: string
  tipo: string
}

type TabType = 'cartoes' | 'contas' | 'regras'

// === Bancos disponiveis ===
const BANCOS = [
  'Itau', 'Nubank', 'Santander', 'Bradesco', 'C6 Bank', 'Cora',
  'Clara', 'XP', 'Mercado Pago', 'PicPay', 'Inter', 'BTG',
  'Banco do Brasil', 'Caixa', 'Safra', 'Original', 'Outro',
]

const BANDEIRAS = ['Visa', 'Mastercard', 'Elo', 'Amex', 'Hipercard', 'Outra']

// === Cores por banco ===
const BANCO_COLORS: Record<string, string> = {
  'Itau': 'bg-orange-50 text-orange-700',
  'Nubank': 'bg-purple-50 text-purple-700',
  'Santander': 'bg-red-50 text-red-700',
  'Bradesco': 'bg-rose-50 text-rose-700',
  'C6 Bank': 'bg-neutral-100 text-neutral-800',
  'Cora': 'bg-pink-50 text-pink-700',
  'Clara': 'bg-blue-50 text-blue-700',
  'XP': 'bg-amber-50 text-amber-700',
  'Mercado Pago': 'bg-sky-50 text-sky-700',
  'PicPay': 'bg-lime-50 text-lime-700',
}

export default function ConfiguracoesPage() {
  const { success: toastSuccess, error: toastError } = useToast()
  const [tab, setTab] = useState<TabType>('cartoes')
  const [cartoes, setCartoes] = useState<Cartao[]>([])
  const [contas, setContas] = useState<ContaBancaria[]>([])
  const [regras, setRegras] = useState<RegraUsuario[]>([])
  const [categorias, setCategorias] = useState<CategoriaOption[]>([])
  const [loading, setLoading] = useState(true)
  const [showInativos, setShowInativos] = useState(false)

  // Form state
  const [formOpen, setFormOpen] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [formData, setFormData] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)

  // === Load data ===
  const carregarDados = useCallback(async () => {
    setLoading(true)
    try {
      const inativos = showInativos ? '&inativos=true' : ''
      const regrasParam = showInativos ? '?ativo=all' : ''
      const [cartoesRes, contasRes, regrasRes, categoriasRes] = await Promise.all([
        fetch(`/api/cartoes?${inativos}`),
        fetch(`/api/contas?${inativos}`),
        fetch(`/api/regras${regrasParam}`),
        fetch('/api/categorias'),
      ])
      const cartoesData = await cartoesRes.json()
      const contasData = await contasRes.json()
      const regrasData = await regrasRes.json()
      const categoriasData = await categoriasRes.json()
      setCartoes(cartoesData.cartoes || [])
      setContas(contasData.contas || [])
      setRegras(regrasData.regras || [])
      setCategorias(categoriasData.categorias || [])
    } catch (err) {
      console.error('Erro ao carregar dados:', err)
      toastError('Erro ao carregar dados')
    } finally {
      setLoading(false)
    }
  }, [showInativos, toastError])

  useEffect(() => {
    carregarDados()
  }, [carregarDados])

  // === Form handlers ===
  const openNewForm = () => {
    setEditingId(null)
    if (tab === 'cartoes') {
      setFormData({ nome: '', banco: '', tipo: 'PF', bandeira: '', ultimos_digitos: '', limite: '', dia_fechamento: '', dia_vencimento: '' })
    } else if (tab === 'contas') {
      setFormData({ nome: '', banco: '', tipo: 'PF', agencia: '', conta: '' })
    } else {
      setFormData({ padrao: '', tipo_match: 'contem', categoria: '', tipo: 'PJ', incluir: 'true', prioridade: '10', notas: '' })
    }
    setFormOpen(true)
  }

  const openEditForm = (item: Cartao | ContaBancaria | RegraUsuario) => {
    setEditingId(item.id)
    if (tab === 'cartoes') {
      const c = item as Cartao
      setFormData({
        nome: c.nome,
        banco: c.banco,
        tipo: c.tipo,
        bandeira: c.bandeira || '',
        ultimos_digitos: c.ultimos_digitos || '',
        limite: c.limite?.toString() || '',
        dia_fechamento: c.dia_fechamento?.toString() || '',
        dia_vencimento: c.dia_vencimento?.toString() || '',
      })
    } else if (tab === 'contas') {
      const conta = item as ContaBancaria
      setFormData({
        nome: conta.nome,
        banco: conta.banco,
        tipo: conta.tipo,
        agencia: conta.agencia || '',
        conta: conta.conta || '',
      })
    } else {
      const regra = item as RegraUsuario
      setFormData({
        padrao: regra.padrao,
        tipo_match: regra.tipo_match,
        categoria: regra.categoria,
        tipo: regra.tipo,
        incluir: regra.incluir ? 'true' : 'false',
        prioridade: regra.prioridade?.toString() || '10',
        notas: regra.notas || '',
      })
    }
    setFormOpen(true)
  }

  const closeForm = () => {
    setFormOpen(false)
    setEditingId(null)
    setFormData({})
  }

  const handleSave = async () => {
    if (tab === 'regras') {
      if (!formData.padrao || !formData.categoria || !formData.tipo) {
        toastError('Preencha os campos obrigatorios: padrao, categoria e tipo')
        return
      }
    } else {
      if (!formData.nome || !formData.banco || !formData.tipo) {
        toastError('Preencha os campos obrigatorios: nome, banco e tipo')
        return
      }
    }

    setSaving(true)
    try {
      const endpoint = tab === 'cartoes' ? '/api/cartoes' : tab === 'contas' ? '/api/contas' : '/api/regras'
      const method = editingId ? 'PATCH' : 'POST'

      let payload: Record<string, unknown> = editingId ? { id: editingId, ...formData } : { ...formData }

      // Converte campos especificos de regras
      if (tab === 'regras') {
        payload.incluir = formData.incluir === 'true'
        payload.prioridade = parseInt(formData.prioridade) || 10
      }

      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      })
      const result = await res.json()

      if (result.error) throw new Error(result.error)

      const labels: Record<string, string> = { cartoes: 'Cartao', contas: 'Conta', regras: 'Regra' }
      toastSuccess(editingId ? `${labels[tab]} atualizado!` : `${labels[tab]} criado!`)
      closeForm()
      carregarDados()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido'
      toastError(`Erro: ${message}`)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id: string, nome: string) => {
    if (!confirm(`Remover "${nome}"?`)) return

    try {
      const endpoint = tab === 'cartoes' ? `/api/cartoes?id=${id}` : tab === 'contas' ? `/api/contas?id=${id}` : `/api/regras?id=${id}`
      const res = await fetch(endpoint, { method: 'DELETE' })
      const result = await res.json()
      if (result.error) throw new Error(result.error)
      toastSuccess(result.message || 'Removido')
      carregarDados()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido'
      toastError(`Erro: ${message}`)
    }
  }

  const handleToggleAtivo = async (id: string, ativo: boolean) => {
    try {
      const endpoint = tab === 'cartoes' ? '/api/cartoes' : tab === 'contas' ? '/api/contas' : '/api/regras'
      const res = await fetch(endpoint, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ativo: !ativo }),
      })
      const result = await res.json()
      if (result.error) throw new Error(result.error)
      toastSuccess(ativo ? 'Desativado' : 'Ativado')
      carregarDados()
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Erro desconhecido'
      toastError(`Erro: ${message}`)
    }
  }

  const formatCurrency = (value: number | null | undefined) => {
    if (!value) return '-'
    return value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  // === Render ===
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-6 w-6 border-2 border-neutral-300 border-t-neutral-900"></div>
      </div>
    )
  }

  const cartoesPF = cartoes.filter(c => c.tipo === 'PF')
  const cartoesPJ = cartoes.filter(c => c.tipo === 'PJ')
  const contasPF = contas.filter(c => c.tipo === 'PF')
  const contasPJ = contas.filter(c => c.tipo === 'PJ')

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-page-title text-neutral-900">Configuracoes</h1>
          <p className="text-body text-neutral-500">Gerencie cartoes, contas bancarias e regras de categorizacao</p>
        </div>
        <div className="flex items-center gap-2">
          <label className="flex items-center gap-1.5 text-[12px] text-neutral-500 cursor-pointer">
            <input
              type="checkbox"
              checked={showInativos}
              onChange={(e) => setShowInativos(e.target.checked)}
              className="rounded border-neutral-300"
            />
            Mostrar inativos
          </label>
          <button
            onClick={openNewForm}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-neutral-900 text-white text-[13px] font-medium rounded-md hover:bg-neutral-800"
          >
            <Plus size={14} strokeWidth={1.5} />
            {tab === 'cartoes' ? 'Novo cartao' : tab === 'contas' ? 'Nova conta' : 'Nova regra'}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-neutral-100 rounded-lg p-1 w-fit">
        <button
          onClick={() => { setTab('cartoes'); closeForm() }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[13px] font-medium transition-all
            ${tab === 'cartoes' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500 hover:text-neutral-700'}`}
        >
          <CreditCard size={14} strokeWidth={1.5} />
          Cartoes ({cartoes.length})
        </button>
        <button
          onClick={() => { setTab('contas'); closeForm() }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[13px] font-medium transition-all
            ${tab === 'contas' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500 hover:text-neutral-700'}`}
        >
          <Landmark size={14} strokeWidth={1.5} />
          Contas ({contas.length})
        </button>
        <button
          onClick={() => { setTab('regras'); closeForm() }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[13px] font-medium transition-all
            ${tab === 'regras' ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500 hover:text-neutral-700'}`}
        >
          <Filter size={14} strokeWidth={1.5} />
          Regras ({regras.length})
        </button>
      </div>

      {/* Form Modal */}
      {formOpen && (
        <div className="bg-white rounded-lg border border-neutral-200 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-section-title text-neutral-900">
              {editingId ? 'Editar' : 'Novo'} {tab === 'cartoes' ? 'Cartao' : 'Conta Bancaria'}
            </h2>
            <button onClick={closeForm} className="p-1 text-neutral-400 hover:text-neutral-600 rounded">
              <X size={18} strokeWidth={1.5} />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* Nome — only for cartoes/contas */}
            {tab !== 'regras' && (
              <div>
                <label className="block text-label font-medium mb-1.5 text-neutral-500">Nome *</label>
                <input
                  type="text"
                  value={formData.nome || ''}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  placeholder={tab === 'cartoes' ? 'Ex: Nubank PF' : 'Ex: Itau PF'}
                  className="w-full p-2.5 border border-neutral-200 rounded-lg text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                />
              </div>
            )}

            {/* Banco — only for cartoes/contas */}
            {tab !== 'regras' && (
              <div>
                <label className="block text-label font-medium mb-1.5 text-neutral-500">Banco *</label>
                <select
                  value={formData.banco || ''}
                  onChange={(e) => setFormData({ ...formData, banco: e.target.value })}
                  className="w-full p-2.5 border border-neutral-200 rounded-lg bg-white text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                >
                  <option value="">Selecione...</option>
                  {BANCOS.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
            )}

            {/* Tipo PJ/PF — only for cartoes/contas */}
            {tab !== 'regras' && (
              <div>
                <label className="block text-label font-medium mb-1.5 text-neutral-500">Tipo *</label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, tipo: 'PF' })}
                    className={`flex-1 flex items-center justify-center gap-1.5 p-2.5 rounded-lg border text-[13px] font-medium transition-all
                      ${formData.tipo === 'PF'
                        ? 'border-rose-300 bg-rose-50 text-rose-700'
                        : 'border-neutral-200 text-neutral-500 hover:border-neutral-300'
                      }`}
                  >
                    <User size={14} strokeWidth={1.5} />
                    PF
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, tipo: 'PJ' })}
                    className={`flex-1 flex items-center justify-center gap-1.5 p-2.5 rounded-lg border text-[13px] font-medium transition-all
                      ${formData.tipo === 'PJ'
                        ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                        : 'border-neutral-200 text-neutral-500 hover:border-neutral-300'
                      }`}
                  >
                    <Building2 size={14} strokeWidth={1.5} />
                    PJ
                  </button>
                </div>
              </div>
            )}

            {/* Campos especificos de Cartao */}
            {tab === 'cartoes' && (
              <>
                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Bandeira</label>
                  <select
                    value={formData.bandeira || ''}
                    onChange={(e) => setFormData({ ...formData, bandeira: e.target.value })}
                    className="w-full p-2.5 border border-neutral-200 rounded-lg bg-white text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  >
                    <option value="">Selecione...</option>
                    {BANDEIRAS.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Ultimos 4 digitos</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={formData.ultimos_digitos || ''}
                    onChange={(e) => setFormData({ ...formData, ultimos_digitos: e.target.value.replace(/\D/g, '') })}
                    placeholder="0000"
                    className="w-full p-2.5 border border-neutral-200 rounded-lg text-[13px] font-mono focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Limite (R$)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.limite || ''}
                    onChange={(e) => setFormData({ ...formData, limite: e.target.value })}
                    placeholder="0,00"
                    className="w-full p-2.5 border border-neutral-200 rounded-lg text-[13px] font-mono focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Dia fechamento</label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={formData.dia_fechamento || ''}
                    onChange={(e) => setFormData({ ...formData, dia_fechamento: e.target.value })}
                    placeholder="Ex: 15"
                    className="w-full p-2.5 border border-neutral-200 rounded-lg text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Dia vencimento</label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={formData.dia_vencimento || ''}
                    onChange={(e) => setFormData({ ...formData, dia_vencimento: e.target.value })}
                    placeholder="Ex: 25"
                    className="w-full p-2.5 border border-neutral-200 rounded-lg text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  />
                </div>
              </>
            )}

            {/* Campos especificos de Conta */}
            {tab === 'contas' && (
              <>
                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Agencia</label>
                  <input
                    type="text"
                    value={formData.agencia || ''}
                    onChange={(e) => setFormData({ ...formData, agencia: e.target.value })}
                    placeholder="0001"
                    className="w-full p-2.5 border border-neutral-200 rounded-lg text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Conta</label>
                  <input
                    type="text"
                    value={formData.conta || ''}
                    onChange={(e) => setFormData({ ...formData, conta: e.target.value })}
                    placeholder="12345-6"
                    className="w-full p-2.5 border border-neutral-200 rounded-lg text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  />
                </div>
              </>
            )}

            {/* Campos especificos de Regras */}
            {tab === 'regras' && (
              <>
                {/* Padrao */}
                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Padrao de busca *</label>
                  <input
                    type="text"
                    value={formData.padrao || ''}
                    onChange={(e) => setFormData({ ...formData, padrao: e.target.value })}
                    placeholder="Ex: NETFLIX, AMAZON PRIME"
                    className="w-full p-2.5 border border-neutral-200 rounded-lg text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  />
                  <p className="text-[10px] text-neutral-400 mt-1">Texto que sera buscado na descricao da transacao (case-insensitive)</p>
                </div>

                {/* Tipo de match */}
                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Tipo de busca</label>
                  <select
                    value={formData.tipo_match || 'contem'}
                    onChange={(e) => setFormData({ ...formData, tipo_match: e.target.value })}
                    className="w-full p-2.5 border border-neutral-200 rounded-lg bg-white text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  >
                    <option value="contem">Contem (descricao inclui o padrao)</option>
                    <option value="comeca_com">Comeca com (descricao inicia com o padrao)</option>
                    <option value="exato">Exato (descricao e identica ao padrao)</option>
                  </select>
                </div>

                {/* Categoria */}
                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Categoria *</label>
                  <select
                    value={formData.categoria || ''}
                    onChange={(e) => setFormData({ ...formData, categoria: e.target.value })}
                    className="w-full p-2.5 border border-neutral-200 rounded-lg bg-white text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  >
                    <option value="">Selecione...</option>
                    {categorias.map(c => <option key={c.id} value={c.nome}>{c.nome}</option>)}
                  </select>
                </div>

                {/* Tipo PJ/PF */}
                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Tipo *</label>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, tipo: 'PJ', incluir: 'true' })}
                      className={`flex-1 flex items-center justify-center gap-1.5 p-2.5 rounded-lg border text-[13px] font-medium transition-all
                        ${formData.tipo === 'PJ'
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700'
                          : 'border-neutral-200 text-neutral-500 hover:border-neutral-300'
                        }`}
                    >
                      <Building2 size={14} strokeWidth={1.5} />
                      PJ
                    </button>
                    <button
                      type="button"
                      onClick={() => setFormData({ ...formData, tipo: 'PF', incluir: 'false' })}
                      className={`flex-1 flex items-center justify-center gap-1.5 p-2.5 rounded-lg border text-[13px] font-medium transition-all
                        ${formData.tipo === 'PF'
                          ? 'border-rose-300 bg-rose-50 text-rose-700'
                          : 'border-neutral-200 text-neutral-500 hover:border-neutral-300'
                        }`}
                    >
                      <User size={14} strokeWidth={1.5} />
                      PF
                    </button>
                  </div>
                </div>

                {/* Reembolsavel */}
                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Reembolsavel?</label>
                  <select
                    value={formData.incluir || 'true'}
                    onChange={(e) => setFormData({ ...formData, incluir: e.target.value })}
                    className="w-full p-2.5 border border-neutral-200 rounded-lg bg-white text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  >
                    <option value="true">Sim — incluir nos reembolsos PJ</option>
                    <option value="false">Nao — gasto pessoal / nao reembolsavel</option>
                  </select>
                </div>

                {/* Prioridade */}
                <div>
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Prioridade</label>
                  <input
                    type="number"
                    min={1}
                    max={100}
                    value={formData.prioridade || '10'}
                    onChange={(e) => setFormData({ ...formData, prioridade: e.target.value })}
                    className="w-full p-2.5 border border-neutral-200 rounded-lg text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  />
                  <p className="text-[10px] text-neutral-400 mt-1">Quanto maior, mais prioridade (1-100). Regras com prioridade alta sao avaliadas primeiro.</p>
                </div>

                {/* Notas */}
                <div className="sm:col-span-2 lg:col-span-3">
                  <label className="block text-label font-medium mb-1.5 text-neutral-500">Notas (opcional)</label>
                  <input
                    type="text"
                    value={formData.notas || ''}
                    onChange={(e) => setFormData({ ...formData, notas: e.target.value })}
                    placeholder="Ex: Assinatura mensal do Canva para design"
                    className="w-full p-2.5 border border-neutral-200 rounded-lg text-[13px] focus:border-neutral-400 focus:ring-2 focus:ring-neutral-200 focus:outline-none"
                  />
                </div>
              </>
            )}
          </div>

          <div className="flex justify-end gap-2 mt-5">
            <button
              onClick={closeForm}
              className="px-3 py-1.5 text-neutral-600 bg-white border border-neutral-200 rounded-lg hover:bg-neutral-50 text-[13px]"
            >
              Cancelar
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-1.5 px-4 py-1.5 bg-neutral-900 text-white rounded-lg hover:bg-neutral-800 disabled:opacity-50 text-[13px] font-medium"
            >
              {saving ? (
                <span className="flex items-center gap-2">
                  <span className="animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent" />
                  Salvando...
                </span>
              ) : (
                <>
                  <Check size={14} strokeWidth={1.5} />
                  {editingId ? 'Salvar' : 'Criar'}
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* === Tab: Cartoes === */}
      {tab === 'cartoes' && (
        <div className="space-y-5">
          {/* Resumo */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg border border-neutral-200 p-4">
              <p className="text-label text-neutral-500">Total de cartoes</p>
              <p className="text-kpi text-neutral-900 mt-1">{cartoes.length}</p>
            </div>
            <div className="bg-white rounded-lg border border-neutral-200 p-4">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                <p className="text-label text-neutral-500">Cartoes PF</p>
              </div>
              <p className="text-kpi text-neutral-900 mt-1">{cartoesPF.length}</p>
            </div>
            <div className="bg-white rounded-lg border border-neutral-200 p-4">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <p className="text-label text-neutral-500">Cartoes PJ</p>
              </div>
              <p className="text-kpi text-neutral-900 mt-1">{cartoesPJ.length}</p>
            </div>
          </div>

          {/* PF */}
          {cartoesPF.length > 0 && (
            <div className="bg-white rounded-lg border border-neutral-200">
              <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50 flex items-center gap-2">
                <User size={14} strokeWidth={1.5} className="text-rose-500" />
                <h2 className="text-section-title text-neutral-900">Pessoa Fisica ({cartoesPF.length})</h2>
              </div>
              <div className="divide-y divide-neutral-100">
                {cartoesPF.map(c => (
                  <CartaoRow key={c.id} cartao={c} onEdit={openEditForm} onDelete={handleDelete} onToggle={handleToggleAtivo} formatCurrency={formatCurrency} />
                ))}
              </div>
            </div>
          )}

          {/* PJ */}
          {cartoesPJ.length > 0 && (
            <div className="bg-white rounded-lg border border-neutral-200">
              <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50 flex items-center gap-2">
                <Building2 size={14} strokeWidth={1.5} className="text-emerald-500" />
                <h2 className="text-section-title text-neutral-900">Pessoa Juridica ({cartoesPJ.length})</h2>
              </div>
              <div className="divide-y divide-neutral-100">
                {cartoesPJ.map(c => (
                  <CartaoRow key={c.id} cartao={c} onEdit={openEditForm} onDelete={handleDelete} onToggle={handleToggleAtivo} formatCurrency={formatCurrency} />
                ))}
              </div>
            </div>
          )}

          {cartoes.length === 0 && (
            <EmptyState tipo="cartao" onCreate={openNewForm} />
          )}
        </div>
      )}

      {/* === Tab: Contas === */}
      {tab === 'contas' && (
        <div className="space-y-5">
          {/* Resumo */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg border border-neutral-200 p-4">
              <p className="text-label text-neutral-500">Total de contas</p>
              <p className="text-kpi text-neutral-900 mt-1">{contas.length}</p>
            </div>
            <div className="bg-white rounded-lg border border-neutral-200 p-4">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                <p className="text-label text-neutral-500">Contas PF</p>
              </div>
              <p className="text-kpi text-neutral-900 mt-1">{contasPF.length}</p>
            </div>
            <div className="bg-white rounded-lg border border-neutral-200 p-4">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <p className="text-label text-neutral-500">Contas PJ</p>
              </div>
              <p className="text-kpi text-neutral-900 mt-1">{contasPJ.length}</p>
            </div>
          </div>

          {/* PF */}
          {contasPF.length > 0 && (
            <div className="bg-white rounded-lg border border-neutral-200">
              <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50 flex items-center gap-2">
                <User size={14} strokeWidth={1.5} className="text-rose-500" />
                <h2 className="text-section-title text-neutral-900">Pessoa Fisica ({contasPF.length})</h2>
              </div>
              <div className="divide-y divide-neutral-100">
                {contasPF.map(c => (
                  <ContaRow key={c.id} conta={c} onEdit={openEditForm} onDelete={handleDelete} onToggle={handleToggleAtivo} formatCurrency={formatCurrency} />
                ))}
              </div>
            </div>
          )}

          {/* PJ */}
          {contasPJ.length > 0 && (
            <div className="bg-white rounded-lg border border-neutral-200">
              <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50 flex items-center gap-2">
                <Building2 size={14} strokeWidth={1.5} className="text-emerald-500" />
                <h2 className="text-section-title text-neutral-900">Pessoa Juridica ({contasPJ.length})</h2>
              </div>
              <div className="divide-y divide-neutral-100">
                {contasPJ.map(c => (
                  <ContaRow key={c.id} conta={c} onEdit={openEditForm} onDelete={handleDelete} onToggle={handleToggleAtivo} formatCurrency={formatCurrency} />
                ))}
              </div>
            </div>
          )}

          {contas.length === 0 && (
            <EmptyState tipo="conta" onCreate={openNewForm} />
          )}
        </div>
      )}

      {/* === Tab: Regras === */}
      {tab === 'regras' && (
        <div className="space-y-5">
          {/* Info banner */}
          <div className="bg-blue-50 border border-blue-100 rounded-lg p-4">
            <p className="text-[13px] text-blue-800 font-medium">Como funciona?</p>
            <p className="text-[12px] text-blue-600 mt-1">
              Regras customizadas tem prioridade maxima na categorizacao.
              Quando uma transacao chega, o sistema verifica primeiro as suas regras, depois as regras fixas do sistema, e por ultimo a IA.
              Use isso para corrigir categorizacoes incorretas ou ensinar padroes especificos do seu negocio.
            </p>
          </div>

          {/* Resumo */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white rounded-lg border border-neutral-200 p-4">
              <p className="text-label text-neutral-500">Total de regras</p>
              <p className="text-kpi text-neutral-900 mt-1">{regras.length}</p>
            </div>
            <div className="bg-white rounded-lg border border-neutral-200 p-4">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <p className="text-label text-neutral-500">Regras PJ</p>
              </div>
              <p className="text-kpi text-neutral-900 mt-1">{regras.filter(r => r.tipo === 'PJ').length}</p>
            </div>
            <div className="bg-white rounded-lg border border-neutral-200 p-4">
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                <p className="text-label text-neutral-500">Regras PF</p>
              </div>
              <p className="text-kpi text-neutral-900 mt-1">{regras.filter(r => r.tipo === 'PF').length}</p>
            </div>
          </div>

          {/* Rules list */}
          {regras.length > 0 ? (
            <div className="bg-white rounded-lg border border-neutral-200">
              <div className="px-4 py-3 border-b border-neutral-100 bg-neutral-50 flex items-center gap-2">
                <Filter size={14} strokeWidth={1.5} className="text-neutral-400" />
                <h2 className="text-section-title text-neutral-900">Regras de Categorizacao ({regras.length})</h2>
              </div>
              <div className="divide-y divide-neutral-100">
                {regras.map(r => (
                  <RegraRow
                    key={r.id}
                    regra={r}
                    onEdit={openEditForm}
                    onDelete={handleDelete}
                    onToggle={handleToggleAtivo}
                  />
                ))}
              </div>
            </div>
          ) : (
            <EmptyState tipo="regra" onCreate={openNewForm} />
          )}
        </div>
      )}
    </div>
  )
}

// === Sub-components ===

function CartaoRow({ cartao, onEdit, onDelete, onToggle, formatCurrency }: {
  cartao: Cartao
  onEdit: (c: Cartao) => void
  onDelete: (id: string, nome: string) => void
  onToggle: (id: string, ativo: boolean) => void
  formatCurrency: (v: number | null | undefined) => string
}) {
  const bancoColor = BANCO_COLORS[cartao.banco] || 'bg-neutral-100 text-neutral-600'

  return (
    <div className={`flex items-center gap-3 px-4 py-3 ${!cartao.ativo ? 'opacity-50' : ''}`}>
      {/* Info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[13px] font-medium text-neutral-900">{cartao.nome}</span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${bancoColor}`}>{cartao.banco}</span>
          {cartao.bandeira && (
            <span className="px-1.5 py-0.5 bg-neutral-100 text-neutral-500 rounded text-[10px]">{cartao.bandeira}</span>
          )}
          {cartao.ultimos_digitos && (
            <span className="font-mono text-[11px] text-neutral-400">****{cartao.ultimos_digitos}</span>
          )}
          {!cartao.ativo && (
            <span className="px-1.5 py-0.5 bg-neutral-100 text-neutral-400 rounded text-[10px]">Inativo</span>
          )}
        </div>
        <div className="flex items-center gap-3 mt-0.5 text-[11px] text-neutral-400">
          {cartao.limite && <span>Limite: R$ {formatCurrency(cartao.limite)}</span>}
          {cartao.dia_fechamento && <span>Fecha dia {cartao.dia_fechamento}</span>}
          {cartao.dia_vencimento && <span>Vence dia {cartao.dia_vencimento}</span>}
        </div>
      </div>

      {/* Acoes */}
      <div className="flex items-center gap-1">
        <button
          onClick={() => onToggle(cartao.id, cartao.ativo)}
          className="p-1.5 text-neutral-400 hover:text-neutral-600 rounded transition-colors"
          title={cartao.ativo ? 'Desativar' : 'Ativar'}
        >
          {cartao.ativo ? <ToggleRight size={16} strokeWidth={1.5} className="text-emerald-500" /> : <ToggleLeft size={16} strokeWidth={1.5} />}
        </button>
        <button
          onClick={() => onEdit(cartao)}
          className="p-1.5 text-neutral-400 hover:text-neutral-600 rounded transition-colors"
          title="Editar"
        >
          <Pencil size={14} strokeWidth={1.5} />
        </button>
        <button
          onClick={() => onDelete(cartao.id, cartao.nome)}
          className="p-1.5 text-neutral-400 hover:text-rose-500 rounded transition-colors"
          title="Remover"
        >
          <Trash2 size={14} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  )
}

function ContaRow({ conta, onEdit, onDelete, onToggle, formatCurrency }: {
  conta: ContaBancaria
  onEdit: (c: ContaBancaria) => void
  onDelete: (id: string, nome: string) => void
  onToggle: (id: string, ativo: boolean) => void
  formatCurrency: (v: number | null | undefined) => string
}) {
  const bancoColor = BANCO_COLORS[conta.banco] || 'bg-neutral-100 text-neutral-600'

  return (
    <div className={`flex items-center gap-3 px-4 py-3 ${!conta.ativo ? 'opacity-50' : ''}`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[13px] font-medium text-neutral-900">{conta.nome}</span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${bancoColor}`}>{conta.banco}</span>
          {!conta.ativo && (
            <span className="px-1.5 py-0.5 bg-neutral-100 text-neutral-400 rounded text-[10px]">Inativo</span>
          )}
        </div>
        <div className="flex items-center gap-3 mt-0.5 text-[11px] text-neutral-400">
          {conta.agencia && <span>Ag: {conta.agencia}</span>}
          {conta.conta && <span>CC: {conta.conta}</span>}
          {conta.saldo_atual !== null && conta.saldo_atual !== undefined && (
            <span className="font-mono">Saldo: R$ {formatCurrency(conta.saldo_atual)}</span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onToggle(conta.id, conta.ativo)}
          className="p-1.5 text-neutral-400 hover:text-neutral-600 rounded transition-colors"
          title={conta.ativo ? 'Desativar' : 'Ativar'}
        >
          {conta.ativo ? <ToggleRight size={16} strokeWidth={1.5} className="text-emerald-500" /> : <ToggleLeft size={16} strokeWidth={1.5} />}
        </button>
        <button
          onClick={() => onEdit(conta)}
          className="p-1.5 text-neutral-400 hover:text-neutral-600 rounded transition-colors"
          title="Editar"
        >
          <Pencil size={14} strokeWidth={1.5} />
        </button>
        <button
          onClick={() => onDelete(conta.id, conta.nome)}
          className="p-1.5 text-neutral-400 hover:text-rose-500 rounded transition-colors"
          title="Remover"
        >
          <Trash2 size={14} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  )
}

const MATCH_LABELS: Record<string, string> = {
  contem: 'Contem',
  comeca_com: 'Comeca com',
  exato: 'Exato',
}

function RegraRow({ regra, onEdit, onDelete, onToggle }: {
  regra: RegraUsuario
  onEdit: (r: RegraUsuario) => void
  onDelete: (id: string, nome: string) => void
  onToggle: (id: string, ativo: boolean) => void
}) {
  return (
    <div className={`flex items-center gap-3 px-4 py-3 ${!regra.ativo ? 'opacity-50' : ''}`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-[13px] font-medium text-neutral-900 font-mono bg-neutral-100 px-1.5 py-0.5 rounded">
            {regra.padrao}
          </span>
          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-neutral-100 text-neutral-500">
            {MATCH_LABELS[regra.tipo_match] || regra.tipo_match}
          </span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
            regra.tipo === 'PJ' ? 'bg-emerald-50 text-emerald-700' : 'bg-rose-50 text-rose-600'
          }`}>
            {regra.tipo}
          </span>
          <span className="px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700">
            {regra.categoria}
          </span>
          <span className={`px-1.5 py-0.5 rounded text-[10px] font-medium ${
            regra.incluir ? 'bg-emerald-50 text-emerald-600' : 'bg-neutral-100 text-neutral-500'
          }`}>
            {regra.incluir ? 'Reembolsavel' : 'Nao reembolsavel'}
          </span>
          {!regra.ativo && (
            <span className="px-1.5 py-0.5 bg-neutral-100 text-neutral-400 rounded text-[10px]">Inativo</span>
          )}
        </div>
        <div className="flex items-center gap-3 mt-0.5 text-[11px] text-neutral-400">
          <span>Prioridade: {regra.prioridade}</span>
          {regra.notas && <span>{regra.notas}</span>}
        </div>
      </div>

      <div className="flex items-center gap-1">
        <button
          onClick={() => onToggle(regra.id, regra.ativo)}
          className="p-1.5 text-neutral-400 hover:text-neutral-600 rounded transition-colors"
          title={regra.ativo ? 'Desativar' : 'Ativar'}
        >
          {regra.ativo ? <ToggleRight size={16} strokeWidth={1.5} className="text-emerald-500" /> : <ToggleLeft size={16} strokeWidth={1.5} />}
        </button>
        <button
          onClick={() => onEdit(regra)}
          className="p-1.5 text-neutral-400 hover:text-neutral-600 rounded transition-colors"
          title="Editar"
        >
          <Pencil size={14} strokeWidth={1.5} />
        </button>
        <button
          onClick={() => onDelete(regra.id, regra.padrao)}
          className="p-1.5 text-neutral-400 hover:text-rose-500 rounded transition-colors"
          title="Remover"
        >
          <Trash2 size={14} strokeWidth={1.5} />
        </button>
      </div>
    </div>
  )
}

function EmptyState({ tipo, onCreate }: { tipo: string; onCreate: () => void }) {
  return (
    <div className="bg-white rounded-lg border border-neutral-200 p-8 text-center">
      {tipo === 'cartao'
        ? <CreditCard className="mx-auto mb-3 text-neutral-300" size={24} strokeWidth={1.5} />
        : tipo === 'regra'
        ? <Filter className="mx-auto mb-3 text-neutral-300" size={24} strokeWidth={1.5} />
        : <Landmark className="mx-auto mb-3 text-neutral-300" size={24} strokeWidth={1.5} />
      }
      <h3 className="text-section-title text-neutral-700">Nenhum {tipo} cadastrado</h3>
      <p className="text-body text-neutral-500 mt-0.5">Adicione seu primeiro {tipo} para comecar</p>
      <button
        onClick={onCreate}
        className="inline-flex items-center gap-1.5 mt-3 px-3 py-1.5 bg-neutral-900 text-white text-[13px] font-medium rounded-lg hover:bg-neutral-800"
      >
        <Plus size={14} strokeWidth={1.5} />
        Adicionar {tipo}
      </button>
    </div>
  )
}
