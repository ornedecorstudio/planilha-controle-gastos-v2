import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// ============================================================
// API: Detector de Duplicatas entre Cartoes
// Encontra transacoes identicas/similares em cartoes diferentes
// ============================================================

interface TransacaoRow {
  id: string
  data: string
  descricao: string
  valor: number
  categoria: string
  tipo: 'PJ' | 'PF'
  fatura_id: string
  faturas: {
    id: string
    mes_referencia: string
    cartao_id: string
    cartoes: { id: string; nome: string; tipo: string } | null
  } | null
}

interface DuplicataGrupo {
  chave: string
  descricao: string
  valor: number
  data: string
  categoria: string
  tipo: 'PJ' | 'PF'
  transacoes: {
    id: string
    fatura_id: string
    cartao_nome: string
    cartao_id: string
    mes_referencia: string
    data: string
    descricao: string
    valor: number
  }[]
  confianca: 'alta' | 'media'
  motivo: string
}

// Normaliza descricao para comparacao
function normalizar(desc: string): string {
  let norm = desc.toUpperCase().trim()
  // Remove numeros longos de referencia
  norm = norm.replace(/\d{8,}/g, '')
  // Remove datas
  norm = norm.replace(/\d{2}\/\d{2,4}/g, '')
  norm = norm.replace(/\d{4}-\d{2}/g, '')
  // Remove parcela (1/3, 02/12)
  norm = norm.replace(/\s+\d{1,2}\/\d{1,2}\s*/g, '')
  // Remove espacos extras
  norm = norm.replace(/\s+/g, ' ').trim()
  return norm
}

// Calcula diferenca em dias entre duas datas
function diffDias(data1: string, data2: string): number {
  const d1 = new Date(data1)
  const d2 = new Date(data2)
  return Math.abs(Math.round((d1.getTime() - d2.getTime()) / (1000 * 60 * 60 * 24)))
}

export async function GET(request: Request) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)

    const mesReferencia = searchParams.get('mes_referencia') // YYYY-MM opcional
    const toleranciaDias = parseInt(searchParams.get('tolerancia_dias') || '5')
    const toleranciaValor = parseFloat(searchParams.get('tolerancia_valor') || '0.01') // R$ de margem

    // Busca todas as transacoes com join em faturas e cartoes
    let query = supabase
      .from('transacoes')
      .select(`
        id,
        data,
        descricao,
        valor,
        categoria,
        tipo,
        fatura_id,
        faturas!inner (
          id,
          mes_referencia,
          cartao_id,
          cartoes (
            id,
            nome,
            tipo
          )
        )
      `)
      .order('data', { ascending: true })

    // Filtro por mes se especificado
    if (mesReferencia) {
      const [ano, mes] = mesReferencia.split('-')
      query = query
        .gte('faturas.mes_referencia', `${ano}-${mes}-01`)
        .lte('faturas.mes_referencia', `${ano}-${mes}-31`)
    }

    const { data: transacoes, error } = await query

    if (error) {
      console.error('Erro ao buscar transacoes:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!transacoes || transacoes.length === 0) {
      return NextResponse.json({ duplicatas: [], resumo: { total_grupos: 0, total_transacoes: 0, valor_total: 0 } })
    }

    // Indexa por cartao_id para saber a qual cartao pertence
    const transacoesComCartao = (transacoes as unknown as TransacaoRow[]).map(t => ({
      ...t,
      cartao_id: t.faturas?.cartao_id || '',
      cartao_nome: t.faturas?.cartoes?.nome || 'Desconhecido',
      mes_referencia: t.faturas?.mes_referencia || '',
      descricao_norm: normalizar(t.descricao),
      valor_num: parseFloat(String(t.valor)) || 0,
    }))

    // Agrupa por descricao normalizada + faixa de valor
    // Depois verifica se ha transacoes em cartoes DIFERENTES
    const grupos: Record<string, typeof transacoesComCartao> = {}

    for (const t of transacoesComCartao) {
      if (!t.descricao_norm || t.descricao_norm.length < 3) continue

      // Chave: descricao normalizada + valor arredondado (para agrupar valores similares)
      const valorKey = t.valor_num.toFixed(2)
      const chave = `${t.descricao_norm}|${valorKey}`

      if (!grupos[chave]) {
        grupos[chave] = []
      }
      grupos[chave].push(t)
    }

    // Identifica duplicatas: mesmo grupo com cartoes diferentes e datas proximas
    const duplicatas: DuplicataGrupo[] = []

    for (const [chave, grupo] of Object.entries(grupos)) {
      if (grupo.length < 2) continue

      // Verifica se ha transacoes em cartoes DIFERENTES
      const cartoes = new Set(grupo.map(t => t.cartao_id))
      if (cartoes.size < 2) continue

      // Para cada par de cartoes, verifica datas proximas
      const pares: typeof transacoesComCartao = []
      const jaUsados = new Set<string>()

      for (let i = 0; i < grupo.length; i++) {
        for (let j = i + 1; j < grupo.length; j++) {
          const a = grupo[i]
          const b = grupo[j]

          // Devem ser de cartoes diferentes
          if (a.cartao_id === b.cartao_id) continue

          // Devem ter valor proximo
          if (Math.abs(a.valor_num - b.valor_num) > toleranciaValor) continue

          // Devem ter datas proximas
          if (a.data && b.data && diffDias(a.data, b.data) > toleranciaDias) continue

          if (!jaUsados.has(a.id)) {
            pares.push(a)
            jaUsados.add(a.id)
          }
          if (!jaUsados.has(b.id)) {
            pares.push(b)
            jaUsados.add(b.id)
          }
        }
      }

      if (pares.length < 2) continue

      // Ordena pares por data
      pares.sort((a, b) => (a.data || '').localeCompare(b.data || ''))

      const valorRef = pares[0].valor_num
      const datas = pares.map(t => t.data).filter(Boolean)
      const diffMax = datas.length >= 2 ? diffDias(datas[0], datas[datas.length - 1]) : 0

      const confianca = diffMax <= 1 ? 'alta' : 'media'
      const motivo = pares.length === 2
        ? `Mesma transacao em ${pares[0].cartao_nome} e ${pares[1].cartao_nome}` + (diffMax > 0 ? ` (${diffMax} dias de diferenca)` : '')
        : `Transacao duplicada em ${cartoes.size} cartoes diferentes`

      duplicatas.push({
        chave,
        descricao: pares[0].descricao,
        valor: valorRef,
        data: pares[0].data,
        categoria: pares[0].categoria,
        tipo: pares[0].tipo,
        transacoes: pares.map(t => ({
          id: t.id,
          fatura_id: t.fatura_id,
          cartao_nome: t.cartao_nome,
          cartao_id: t.cartao_id,
          mes_referencia: t.mes_referencia,
          data: t.data,
          descricao: t.descricao,
          valor: t.valor_num,
        })),
        confianca,
        motivo,
      })
    }

    // Ordena por confianca (alta primeiro) e depois por valor
    duplicatas.sort((a, b) => {
      if (a.confianca !== b.confianca) return a.confianca === 'alta' ? -1 : 1
      return b.valor - a.valor
    })

    const valorTotal = duplicatas.reduce((acc, d) => {
      // O valor duplicado e (N-1) * valor, pois 1 e a original
      return acc + d.valor * (d.transacoes.length - 1)
    }, 0)

    return NextResponse.json({
      duplicatas,
      resumo: {
        total_grupos: duplicatas.length,
        total_transacoes: duplicatas.reduce((a, d) => a + d.transacoes.length, 0),
        valor_total_duplicado: parseFloat(valorTotal.toFixed(2)),
        alta_confianca: duplicatas.filter(d => d.confianca === 'alta').length,
        media_confianca: duplicatas.filter(d => d.confianca === 'media').length,
      }
    })

  } catch (error) {
    console.error('Erro na API duplicatas-cruzadas:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
