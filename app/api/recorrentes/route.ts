import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// ============================================================
// API: Detector de Gastos Recorrentes / Assinaturas
// Analisa transacoes historicas para identificar padroes de
// recorrencia (ex: Netflix, Spotify, Canva, etc.)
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
    mes_referencia: string
    cartao_id: string
    cartoes: { nome: string; tipo: string } | null
  } | null
}

interface RecurringGroup {
  descricao_normalizada: string
  descricao_original: string
  categoria: string
  tipo: 'PJ' | 'PF'
  meses: string[]
  valores: number[]
  valor_medio: number
  valor_ultimo: number
  total_acumulado: number
  frequencia: number
  cartoes: string[]
  primeira_ocorrencia: string
  ultima_ocorrencia: string
  variacao_percentual: number | null
  status: 'ativa' | 'cancelada' | 'irregular'
}

// Normaliza descricao para agrupar merchants
// Ex: "CANVA* 12345678" e "CANVA* 87654321" => "CANVA"
// Ex: "DL*ALIEXPRESS.COM 2024-01" e "DL*ALIEXPRESS.COM 2024-03" => "DL*ALIEXPRESS.COM"
function normalizarDescricao(desc: string): string {
  let norm = desc.toUpperCase().trim()

  // Remove numeros de referencia/transacao longos (8+ digitos)
  norm = norm.replace(/\d{8,}/g, '')

  // Remove datas no formato YYYY-MM, MM/YY, MM/YYYY
  norm = norm.replace(/\d{4}-\d{2}/g, '')
  norm = norm.replace(/\d{2}\/\d{2,4}/g, '')

  // Remove parcela info (1/3, 2/12, etc)
  norm = norm.replace(/\d+\/\d+/g, '')

  // Remove prefixos comuns de gateways mas preserva o merchant
  // "PAG*Netflix" => "NETFLIX", "MP*Spotify" => "SPOTIFY"
  // Mas preserva "DL*ALIEXPRESS" como "DL*ALIEXPRESS"
  const gatewayPrefixes = ['PAG\\*', 'MP\\*', 'MP \\*', 'EC\\*', 'EC \\*', 'IFD\\*', 'PG\\*', 'PG \\*', 'EBN\\*']
  for (const prefix of gatewayPrefixes) {
    const regex = new RegExp(`^${prefix}`, 'i')
    if (regex.test(norm)) {
      norm = norm.replace(regex, '')
      break
    }
  }

  // Remove caracteres especiais trailing
  norm = norm.replace(/[\s\-\*\.#]+$/, '')
  // Remove espacos multiplos
  norm = norm.replace(/\s+/g, ' ').trim()

  return norm
}

// Determina se o grupo parece uma assinatura/recorrente
function calcularStatus(meses: string[], ultimaOcorrencia: string): 'ativa' | 'cancelada' | 'irregular' {
  const agora = new Date()
  const ultimaData = new Date(ultimaOcorrencia + '-01')
  const mesesDesdeUltima = (agora.getFullYear() - ultimaData.getFullYear()) * 12
    + (agora.getMonth() - ultimaData.getMonth())

  // Se a ultima ocorrencia foi ha mais de 3 meses, provavelmente cancelada
  if (mesesDesdeUltima > 3) return 'cancelada'

  // Se aparece em menos de 60% dos meses entre primeira e ultima, irregular
  if (meses.length >= 3) {
    const primeira = new Date(meses[0] + '-01')
    const ultima = new Date(meses[meses.length - 1] + '-01')
    const totalMesesSpan = (ultima.getFullYear() - primeira.getFullYear()) * 12
      + (ultima.getMonth() - primeira.getMonth()) + 1
    const cobertura = meses.length / totalMesesSpan
    if (cobertura < 0.6) return 'irregular'
  }

  return 'ativa'
}

export async function GET(request: Request) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)

    const tipo = searchParams.get('tipo') // 'PJ', 'PF', ou null para todos
    const status = searchParams.get('status') // 'ativa', 'cancelada', 'irregular', ou null
    const minMeses = parseInt(searchParams.get('min_meses') || '2') // Minimo de meses para considerar recorrente

    // Busca todas as transacoes com join em faturas e cartoes
    const { data: transacoes, error } = await supabase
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
          mes_referencia,
          cartao_id,
          cartoes (
            nome,
            tipo
          )
        )
      `)
      .order('data', { ascending: true })

    if (error) {
      console.error('Erro ao buscar transacoes:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!transacoes || transacoes.length === 0) {
      return NextResponse.json({
        recorrentes: [],
        resumo: { total: 0, ativas: 0, canceladas: 0, custo_mensal_estimado: 0 }
      })
    }

    // Agrupa transacoes por descricao normalizada
    const grupos: Record<string, {
      descricoes_originais: string[]
      categorias: string[]
      tipos: string[]
      meses_valores: Record<string, number[]>
      cartoes: Set<string>
      datas: string[]
    }> = {}

    for (const t of transacoes as unknown as TransacaoRow[]) {
      const norm = normalizarDescricao(t.descricao)
      if (!norm || norm.length < 3) continue

      // Extrai mes de referencia da fatura
      const mesRef = t.faturas?.mes_referencia
      if (!mesRef) continue
      const mesKey = mesRef.substring(0, 7) // YYYY-MM

      const cartaoNome = t.faturas?.cartoes?.nome || 'Desconhecido'

      if (!grupos[norm]) {
        grupos[norm] = {
          descricoes_originais: [],
          categorias: [],
          tipos: [],
          meses_valores: {},
          cartoes: new Set(),
          datas: []
        }
      }

      const g = grupos[norm]
      g.descricoes_originais.push(t.descricao)
      g.categorias.push(t.categoria)
      g.tipos.push(t.tipo)
      g.cartoes.add(cartaoNome)
      g.datas.push(t.data)

      if (!g.meses_valores[mesKey]) {
        g.meses_valores[mesKey] = []
      }
      g.meses_valores[mesKey].push(parseFloat(String(t.valor)) || 0)
    }

    // Converte grupos em array de recorrentes
    const recorrentes: RecurringGroup[] = []

    for (const [norm, g] of Object.entries(grupos)) {
      const meses = Object.keys(g.meses_valores).sort()

      // Precisa aparecer em pelo menos `minMeses` meses diferentes
      if (meses.length < minMeses) continue

      // Calcula valor por mes (soma se houver multiplas transacoes no mesmo mes)
      const valoresPorMes = meses.map(m =>
        g.meses_valores[m].reduce((a, b) => a + b, 0)
      )

      const totalAcumulado = valoresPorMes.reduce((a, b) => a + b, 0)
      const valorMedio = totalAcumulado / valoresPorMes.length
      const valorUltimo = valoresPorMes[valoresPorMes.length - 1]

      // Variacao do ultimo mes vs media
      const variacao = valoresPorMes.length >= 2
        ? ((valorUltimo - valorMedio) / valorMedio) * 100
        : null

      // Descricao original mais frequente
      const freqMap: Record<string, number> = {}
      for (const d of g.descricoes_originais) {
        freqMap[d] = (freqMap[d] || 0) + 1
      }
      const descOriginal = Object.entries(freqMap)
        .sort((a, b) => b[1] - a[1])[0][0]

      // Categoria mais frequente
      const catMap: Record<string, number> = {}
      for (const c of g.categorias) {
        catMap[c] = (catMap[c] || 0) + 1
      }
      const categoriaPrincipal = Object.entries(catMap)
        .sort((a, b) => b[1] - a[1])[0][0]

      // Tipo mais frequente
      const tipoMap: Record<string, number> = {}
      for (const t of g.tipos) {
        tipoMap[t] = (tipoMap[t] || 0) + 1
      }
      const tipoPrincipal = Object.entries(tipoMap)
        .sort((a, b) => b[1] - a[1])[0][0] as 'PJ' | 'PF'

      const statusCalc = calcularStatus(meses, meses[meses.length - 1])

      recorrentes.push({
        descricao_normalizada: norm,
        descricao_original: descOriginal,
        categoria: categoriaPrincipal,
        tipo: tipoPrincipal,
        meses,
        valores: valoresPorMes,
        valor_medio: parseFloat(valorMedio.toFixed(2)),
        valor_ultimo: parseFloat(valorUltimo.toFixed(2)),
        total_acumulado: parseFloat(totalAcumulado.toFixed(2)),
        frequencia: meses.length,
        cartoes: Array.from(g.cartoes),
        primeira_ocorrencia: meses[0],
        ultima_ocorrencia: meses[meses.length - 1],
        variacao_percentual: variacao !== null ? parseFloat(variacao.toFixed(1)) : null,
        status: statusCalc
      })
    }

    // Filtra por tipo se solicitado
    let filtrados = recorrentes
    if (tipo) {
      filtrados = filtrados.filter(r => r.tipo === tipo)
    }
    if (status) {
      filtrados = filtrados.filter(r => r.status === status)
    }

    // Ordena por valor medio descrescente
    filtrados.sort((a, b) => b.valor_medio - a.valor_medio)

    // Calcula resumo
    const ativas = filtrados.filter(r => r.status === 'ativa')
    const canceladas = filtrados.filter(r => r.status === 'cancelada')
    const custoMensalEstimado = ativas.reduce((acc, r) => acc + r.valor_medio, 0)

    const ativasPJ = ativas.filter(r => r.tipo === 'PJ')
    const ativasPF = ativas.filter(r => r.tipo === 'PF')

    return NextResponse.json({
      recorrentes: filtrados,
      resumo: {
        total: filtrados.length,
        ativas: ativas.length,
        canceladas: canceladas.length,
        irregulares: filtrados.filter(r => r.status === 'irregular').length,
        custo_mensal_estimado: parseFloat(custoMensalEstimado.toFixed(2)),
        custo_mensal_pj: parseFloat(ativasPJ.reduce((a, r) => a + r.valor_medio, 0).toFixed(2)),
        custo_mensal_pf: parseFloat(ativasPF.reduce((a, r) => a + r.valor_medio, 0).toFixed(2)),
        total_acumulado_geral: parseFloat(filtrados.reduce((a, r) => a + r.total_acumulado, 0).toFixed(2))
      }
    })

  } catch (error) {
    console.error('Erro na API recorrentes:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
