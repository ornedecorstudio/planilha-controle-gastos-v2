// ============================================================
// Tipos centrais do sistema ORNE Categorizador
// ============================================================

// === Banco de dados ===

export interface Cartao {
  id: string
  nome: string
  banco: string
  tipo: 'PF' | 'PJ'
  bandeira?: string | null
  ultimos_digitos?: string | null
  limite?: number | null
  dia_fechamento?: number | null
  dia_vencimento?: number | null
  conta_vinculada?: string | null
  ativo: boolean
  created_at?: string
}

export interface ContaBancaria {
  id: string
  nome: string
  banco: string
  tipo: 'PF' | 'PJ'
  agencia?: string | null
  conta?: string | null
  saldo_atual?: number | null
  ativo: boolean
  created_at?: string
}

export interface Categoria {
  id: string
  nome: string
  tipo: 'PJ' | 'PF' | 'ambos'
  cor?: string | null
  ativo: boolean
}

export interface Fatura {
  id: string
  cartao_id: string
  mes_referencia: string
  data_vencimento?: string | null
  status: 'pendente' | 'pago' | 'reembolsado'
  valor_total: number
  valor_pj: number
  valor_pf: number
  total_compras?: number | null
  total_fatura?: number | null
  iof?: number | null
  estornos?: number | null
  pagamento_antecipado?: number | null
  reconciliado?: boolean | null
  diferenca_centavos?: number | null
  data_pagamento?: string | null
  pdf_url?: string | null
  arquivo_nome?: string | null
  arquivo_tipo?: string | null
  created_at?: string
  // Relações
  cartoes?: Cartao
}

export interface Transacao {
  id: string
  fatura_id: string
  data: string
  descricao: string
  valor: number
  categoria: string
  tipo: 'PJ' | 'PF'
  metodo: 'automatico' | 'manual'
  tipo_lancamento?: 'compra' | 'iof' | 'estorno' | 'pagamento_antecipado' | 'pagamento_fatura' | 'tarifa_cartao'
  created_at?: string
  // Relações
  faturas?: { mes_referencia: string }
}

export interface Extrato {
  id: string
  banco: string
  conta?: string | null
  mes_referencia: string
  total_entradas: number
  total_saidas: number
  saldo: number
  arquivo_url?: string | null
  created_at?: string
}

export interface Movimentacao {
  id: string
  extrato_id: string
  data: string
  descricao: string
  valor: number
  tipo: 'entrada' | 'saida'
  categoria: string
  subcategoria?: string | null
  isReembolso?: boolean
  fatura_vinculada_id?: string | null
  created_at?: string
  // Relações
  extratos?: Extrato
}

// === UI ===

export interface NavItem {
  href: string
  label: string
  icon: string
  badge?: number
}

export interface AlertItem {
  id: string
  tipo: 'warning' | 'info' | 'success' | 'error'
  titulo: string
  mensagem: string
  lido: boolean
  created_at: string
}

// === API ===

export interface ApiResponse<T> {
  data?: T
  error?: string
  message?: string
}

export interface CategorizeResult {
  categoria: string
  incluir: boolean
  confianca?: 'alta' | 'media' | 'baixa'
}

export interface DashboardResumo {
  totalGeral: number
  totalPJ: number
  totalPF: number
  totalFaturas: number
  categoriasPJ: CategoriaResumo[]
  categoriasPF: CategoriaResumo[]
}

export interface CategoriaResumo {
  nome: string
  valor: number
  quantidade?: number
}
