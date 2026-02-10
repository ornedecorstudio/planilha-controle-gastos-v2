-- ==============================================
-- ORNE Categorizador v2 - Schema Completo
-- Execute no Supabase SQL Editor (novo projeto)
-- Cria TODAS as tabelas do zero
-- ==============================================

-- =====================
-- 1. CARTOES
-- =====================
CREATE TABLE IF NOT EXISTS public.cartoes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    banco VARCHAR(100) NOT NULL,
    tipo VARCHAR(5) NOT NULL CHECK (tipo IN ('PF', 'PJ')),
    ultimos_digitos VARCHAR(4),
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    -- Colunas adicionadas em migration_v2
    bandeira VARCHAR(50),
    limite DECIMAL(12, 2),
    dia_fechamento INTEGER,
    dia_vencimento INTEGER
);

-- =====================
-- 2. CATEGORIAS
-- =====================
CREATE TABLE IF NOT EXISTS public.categorias (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    tipo VARCHAR(5) CHECK (tipo IN ('PJ', 'PF')),
    incluir BOOLEAN DEFAULT true,
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- 3. FATURAS
-- =====================
CREATE TABLE IF NOT EXISTS public.faturas (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    cartao_id UUID NOT NULL REFERENCES public.cartoes(id) ON DELETE CASCADE,
    mes_referencia DATE NOT NULL,
    data_vencimento DATE,
    data_pagamento DATE,
    valor_total DECIMAL(12, 2) DEFAULT 0,
    valor_pj DECIMAL(12, 2) DEFAULT 0,
    valor_pf DECIMAL(12, 2) DEFAULT 0,
    total_compras DECIMAL(12, 2) DEFAULT 0,
    total_fatura DECIMAL(12, 2) DEFAULT 0,
    iof DECIMAL(12, 2) DEFAULT 0,
    estornos DECIMAL(12, 2) DEFAULT 0,
    pagamento_antecipado DECIMAL(12, 2) DEFAULT 0,
    reconciliado BOOLEAN,
    diferenca_centavos DECIMAL(12, 2),
    status VARCHAR(20) DEFAULT 'pendente',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- 4. TRANSACOES
-- =====================
CREATE TABLE IF NOT EXISTS public.transacoes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    fatura_id UUID NOT NULL REFERENCES public.faturas(id) ON DELETE CASCADE,
    data DATE,
    descricao TEXT NOT NULL,
    valor DECIMAL(12, 2) NOT NULL,
    categoria VARCHAR(100) DEFAULT 'Outros',
    tipo VARCHAR(5) DEFAULT 'PJ' CHECK (tipo IN ('PJ', 'PF')),
    metodo VARCHAR(20) DEFAULT 'automatico',
    tipo_lancamento VARCHAR(30) DEFAULT 'compra',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- 5. EXTRATOS BANCARIOS
-- =====================
CREATE TABLE IF NOT EXISTS public.extratos (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    banco VARCHAR(100) NOT NULL,
    conta VARCHAR(50),
    mes_referencia DATE NOT NULL,
    total_entradas DECIMAL(12, 2) DEFAULT 0,
    total_saidas DECIMAL(12, 2) DEFAULT 0,
    saldo DECIMAL(12, 2) DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- 6. MOVIMENTACOES (extrato)
-- =====================
CREATE TABLE IF NOT EXISTS public.movimentacoes (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    extrato_id UUID NOT NULL REFERENCES public.extratos(id) ON DELETE CASCADE,
    data DATE,
    descricao TEXT NOT NULL,
    valor DECIMAL(12, 2) NOT NULL,
    tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('entrada', 'saida')),
    categoria VARCHAR(50) DEFAULT 'Outros',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- 7. CONTAS BANCARIAS
-- =====================
CREATE TABLE IF NOT EXISTS public.contas_bancarias (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    banco VARCHAR(100) NOT NULL,
    tipo VARCHAR(5) NOT NULL CHECK (tipo IN ('PF', 'PJ')),
    agencia VARCHAR(20),
    conta VARCHAR(30),
    saldo_atual DECIMAL(12, 2) DEFAULT 0,
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- 8. REGRAS DO USUARIO
-- =====================
CREATE TABLE IF NOT EXISTS public.regras_usuario (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    padrao VARCHAR(200) NOT NULL,
    tipo_match VARCHAR(20) DEFAULT 'contem' CHECK (tipo_match IN ('contem', 'comeca_com', 'exato')),
    categoria VARCHAR(100) NOT NULL,
    tipo VARCHAR(5) NOT NULL CHECK (tipo IN ('PJ', 'PF')),
    incluir BOOLEAN DEFAULT true,
    prioridade INTEGER DEFAULT 10,
    notas VARCHAR(500),
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- 9. ORCAMENTOS
-- =====================
CREATE TABLE IF NOT EXISTS public.orcamentos (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    categoria VARCHAR(100) NOT NULL,
    limite DECIMAL(12, 2) NOT NULL,
    tipo VARCHAR(20) DEFAULT 'mensal' CHECK (tipo IN ('mensal', 'anual')),
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================
-- INDICES
-- =====================

-- cartoes
CREATE INDEX IF NOT EXISTS idx_cartoes_tipo ON public.cartoes(tipo);
CREATE INDEX IF NOT EXISTS idx_cartoes_ativo ON public.cartoes(ativo);
CREATE INDEX IF NOT EXISTS idx_cartoes_banco ON public.cartoes(banco);

-- faturas
CREATE INDEX IF NOT EXISTS idx_faturas_cartao_id ON public.faturas(cartao_id);
CREATE INDEX IF NOT EXISTS idx_faturas_status ON public.faturas(status);
CREATE INDEX IF NOT EXISTS idx_faturas_mes_referencia ON public.faturas(mes_referencia);

-- transacoes
CREATE INDEX IF NOT EXISTS idx_transacoes_fatura_id ON public.transacoes(fatura_id);
CREATE INDEX IF NOT EXISTS idx_transacoes_tipo ON public.transacoes(tipo);
CREATE INDEX IF NOT EXISTS idx_transacoes_categoria ON public.transacoes(categoria);
CREATE INDEX IF NOT EXISTS idx_transacoes_data ON public.transacoes(data);

-- extratos
CREATE INDEX IF NOT EXISTS idx_extratos_mes ON public.extratos(mes_referencia);
CREATE INDEX IF NOT EXISTS idx_extratos_banco ON public.extratos(banco);

-- movimentacoes
CREATE INDEX IF NOT EXISTS idx_movimentacoes_extrato ON public.movimentacoes(extrato_id);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_data ON public.movimentacoes(data);
CREATE INDEX IF NOT EXISTS idx_movimentacoes_categoria ON public.movimentacoes(categoria);

-- contas_bancarias
CREATE INDEX IF NOT EXISTS idx_contas_bancarias_tipo ON public.contas_bancarias(tipo);
CREATE INDEX IF NOT EXISTS idx_contas_bancarias_ativo ON public.contas_bancarias(ativo);

-- regras_usuario
CREATE INDEX IF NOT EXISTS idx_regras_usuario_ativo ON public.regras_usuario(ativo);
CREATE INDEX IF NOT EXISTS idx_regras_usuario_prioridade ON public.regras_usuario(prioridade DESC);

-- orcamentos
CREATE INDEX IF NOT EXISTS idx_orcamentos_categoria ON public.orcamentos(categoria);
CREATE INDEX IF NOT EXISTS idx_orcamentos_ativo ON public.orcamentos(ativo);

-- =====================
-- RLS (Row Level Security)
-- =====================

ALTER TABLE public.cartoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.faturas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.extratos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.movimentacoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contas_bancarias ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.regras_usuario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orcamentos ENABLE ROW LEVEL SECURITY;

-- Politicas permissivas (sem auth — app sem login)
CREATE POLICY "Allow all on cartoes" ON public.cartoes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on categorias" ON public.categorias FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on faturas" ON public.faturas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on transacoes" ON public.transacoes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on extratos" ON public.extratos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on movimentacoes" ON public.movimentacoes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on contas_bancarias" ON public.contas_bancarias FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on regras_usuario" ON public.regras_usuario FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all on orcamentos" ON public.orcamentos FOR ALL USING (true) WITH CHECK (true);

-- =====================
-- SEED: Categorias padrao
-- =====================
INSERT INTO public.categorias (nome, tipo, incluir) VALUES
  ('Marketing Digital', 'PJ', true),
  ('Pagamento Fornecedores', 'PJ', true),
  ('Fretes', 'PJ', true),
  ('Taxas Checkout', 'PJ', true),
  ('IA e Automacao', 'PJ', true),
  ('Design/Ferramentas', 'PJ', true),
  ('Telefonia', 'PJ', true),
  ('ERP', 'PJ', true),
  ('Gestao', 'PJ', true),
  ('IOF', 'PJ', true),
  ('Viagem Trabalho', 'PJ', true),
  ('Outros PJ', 'PJ', true),
  ('Pessoal', 'PF', false),
  ('Estorno', 'PF', false),
  ('Pagamento Fatura', 'PF', false),
  ('Tarifas Cartao', 'PF', false),
  ('Outros', 'PF', false)
ON CONFLICT DO NOTHING;

-- =====================
SELECT 'Schema completo criado com sucesso! 9 tabelas, indices, RLS e categorias seed.' AS status;
