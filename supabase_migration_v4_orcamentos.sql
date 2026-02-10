-- ==============================================
-- ORNE Categorizador v4 - Orcamentos
-- Execute no Supabase SQL Editor
-- ==============================================

-- 1. Criar tabela de orcamentos por categoria
CREATE TABLE IF NOT EXISTS public.orcamentos (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    categoria VARCHAR(100) NOT NULL,
    limite DECIMAL(12, 2) NOT NULL,
    tipo VARCHAR(20) DEFAULT 'mensal' CHECK (tipo IN ('mensal', 'anual')),
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Indices
CREATE INDEX IF NOT EXISTS idx_orcamentos_categoria ON public.orcamentos(categoria);
CREATE INDEX IF NOT EXISTS idx_orcamentos_ativo ON public.orcamentos(ativo);

-- 3. RLS
ALTER TABLE public.orcamentos ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all operations on orcamentos" ON public.orcamentos
    FOR ALL USING (true) WITH CHECK (true);

-- 4. Verificar
SELECT 'Migration v4 (orcamentos) executada com sucesso!' AS status;
