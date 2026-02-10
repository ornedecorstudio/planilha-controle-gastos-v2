-- ==============================================
-- ORNE Categorizador v2 - Migration
-- Execute no Supabase SQL Editor
-- ==============================================

-- 1. Adicionar novas colunas na tabela cartoes
ALTER TABLE public.cartoes ADD COLUMN IF NOT EXISTS bandeira VARCHAR(50);
ALTER TABLE public.cartoes ADD COLUMN IF NOT EXISTS limite DECIMAL(12, 2);
ALTER TABLE public.cartoes ADD COLUMN IF NOT EXISTS dia_fechamento INTEGER;
ALTER TABLE public.cartoes ADD COLUMN IF NOT EXISTS dia_vencimento INTEGER;

-- 2. Criar tabela de contas bancarias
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

-- 3. Indices para contas_bancarias
CREATE INDEX IF NOT EXISTS idx_contas_bancarias_tipo ON public.contas_bancarias(tipo);
CREATE INDEX IF NOT EXISTS idx_contas_bancarias_ativo ON public.contas_bancarias(ativo);

-- 4. Indices adicionais para cartoes (performance)
CREATE INDEX IF NOT EXISTS idx_cartoes_tipo ON public.cartoes(tipo);
CREATE INDEX IF NOT EXISTS idx_cartoes_ativo ON public.cartoes(ativo);
CREATE INDEX IF NOT EXISTS idx_cartoes_banco ON public.cartoes(banco);

-- 5. Indices adicionais para faturas
CREATE INDEX IF NOT EXISTS idx_faturas_cartao_id ON public.faturas(cartao_id);
CREATE INDEX IF NOT EXISTS idx_faturas_status ON public.faturas(status);
CREATE INDEX IF NOT EXISTS idx_faturas_mes_referencia ON public.faturas(mes_referencia);

-- 6. Indices adicionais para transacoes
CREATE INDEX IF NOT EXISTS idx_transacoes_fatura_id ON public.transacoes(fatura_id);
CREATE INDEX IF NOT EXISTS idx_transacoes_tipo ON public.transacoes(tipo);
CREATE INDEX IF NOT EXISTS idx_transacoes_categoria ON public.transacoes(categoria);
CREATE INDEX IF NOT EXISTS idx_transacoes_data ON public.transacoes(data);

-- 7. RLS para contas_bancarias
ALTER TABLE public.contas_bancarias ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all operations on contas_bancarias" ON public.contas_bancarias
    FOR ALL USING (true) WITH CHECK (true);

-- 8. RLS para cartoes (se nao existir)
ALTER TABLE public.cartoes ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'cartoes' AND policyname = 'Allow all operations on cartoes'
    ) THEN
        CREATE POLICY "Allow all operations on cartoes" ON public.cartoes
            FOR ALL USING (true) WITH CHECK (true);
    END IF;
END $$;

-- 9. RLS para faturas
ALTER TABLE public.faturas ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'faturas' AND policyname = 'Allow all operations on faturas'
    ) THEN
        CREATE POLICY "Allow all operations on faturas" ON public.faturas
            FOR ALL USING (true) WITH CHECK (true);
    END IF;
END $$;

-- 10. RLS para transacoes
ALTER TABLE public.transacoes ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'transacoes' AND policyname = 'Allow all operations on transacoes'
    ) THEN
        CREATE POLICY "Allow all operations on transacoes" ON public.transacoes
            FOR ALL USING (true) WITH CHECK (true);
    END IF;
END $$;

-- 11. RLS para categorias
ALTER TABLE public.categorias ENABLE ROW LEVEL SECURITY;
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies WHERE tablename = 'categorias' AND policyname = 'Allow all operations on categorias'
    ) THEN
        CREATE POLICY "Allow all operations on categorias" ON public.categorias
            FOR ALL USING (true) WITH CHECK (true);
    END IF;
END $$;

-- 12. Verificar
SELECT 'Migration v2 executada com sucesso!' AS status;
