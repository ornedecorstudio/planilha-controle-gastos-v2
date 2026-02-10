-- ==============================================
-- ORNE Categorizador v3 - Regras de Usuario
-- Execute no Supabase SQL Editor
-- ==============================================

-- 1. Criar tabela de regras de categorizacao do usuario
CREATE TABLE IF NOT EXISTS public.regras_usuario (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    padrao VARCHAR(200) NOT NULL,          -- Texto para buscar na descricao (case-insensitive)
    tipo_match VARCHAR(20) DEFAULT 'contem' CHECK (tipo_match IN ('contem', 'comeca_com', 'exato')),
    categoria VARCHAR(100) NOT NULL,        -- Categoria a aplicar (ex: Marketing Digital)
    tipo VARCHAR(5) NOT NULL CHECK (tipo IN ('PJ', 'PF')),  -- PJ ou PF
    incluir BOOLEAN DEFAULT true,           -- true = reembolsavel, false = pessoal
    prioridade INTEGER DEFAULT 10,          -- Quanto maior, mais prioridade (default 10)
    notas VARCHAR(500),                     -- Notas opcionais do usuario
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Indices para regras_usuario
CREATE INDEX IF NOT EXISTS idx_regras_usuario_ativo ON public.regras_usuario(ativo);
CREATE INDEX IF NOT EXISTS idx_regras_usuario_prioridade ON public.regras_usuario(prioridade DESC);

-- 3. RLS para regras_usuario
ALTER TABLE public.regras_usuario ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all operations on regras_usuario" ON public.regras_usuario
    FOR ALL USING (true) WITH CHECK (true);

-- 4. Verificar
SELECT 'Migration v3 (regras_usuario) executada com sucesso!' AS status;
