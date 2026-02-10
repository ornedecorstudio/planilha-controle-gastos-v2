import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// ============================================================
// API: Rastreamento de Parcelas (Installments)
// Detecta compras parceladas e agrupa por compra original
// Padroes: "LOJA 1/3", "LOJA PARC 02/12", "LOJA 01 06"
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
    cartoes: { id: string; nome: string; tipo: string } | null
  } | null
}

interface ParcelaDetectada {
  parcela_atual: number
  total_parcelas: number
  descricao_base: string  // descricao sem a parte da parcela
}

interface ParcelaItem {
  id: string
  data: string
  descricao: string
  valor: number
  parcela_num: number
  mes_referencia: string
  fatura_id: string
}

interface GrupoParcela {
  chave: string
  descricao_base: string
  categoria: string
  tipo: 'PJ' | 'PF'
  cartao_nome: string
  cartao_id: string
  total_parcelas: number
  parcelas_pagas: number
  parcelas_restantes: number
  valor_parcela: number
  valor_total: number
  valor_pago: number
  valor_restante: number
  progresso: number  // 0-100
  primeira_parcela: string  // mes YYYY-MM
  ultima_parcela_paga: string  // mes YYYY-MM
  previsao_ultima: string  // mes YYYY-MM estimado
  parcelas: ParcelaItem[]
  status: 'em_andamento' | 'concluida' | 'atrasada'
}

// Detecta padroes de parcela na descricao
// Retorna { parcela_atual, total_parcelas, descricao_base } ou null
function detectarParcela(descricao: string): ParcelaDetectada | null {
  const desc = descricao.trim()

  // Padrao 1: "DESCRICAO 01/12", "DESCRICAO 1/3", "DESCRICAO 02/06"
  // Precisa estar no final ou perto do final
  const match1 = desc.match(/^(.+?)\s+(\d{1,2})\s*[/]\s*(\d{1,2})\s*$/)
  if (match1) {
    const atual = parseInt(match1[2])
    const total = parseInt(match1[3])
    if (total >= 2 && total <= 48 && atual >= 1 && atual <= total) {
      return { parcela_atual: atual, total_parcelas: total, descricao_base: match1[1].trim() }
    }
  }

  // Padrao 2: "DESCRICAO PARC 01/12", "DESCRICAO PARCELA 2/6"
  const match2 = desc.match(/^(.+?)\s+(?:PARC(?:ELA)?)\s*(\d{1,2})\s*[/]\s*(\d{1,2})\s*$/i)
  if (match2) {
    const atual = parseInt(match2[2])
    const total = parseInt(match2[3])
    if (total >= 2 && total <= 48 && atual >= 1 && atual <= total) {
      return { parcela_atual: atual, total_parcelas: total, descricao_base: match2[1].trim() }
    }
  }

  // Padrao 3: "DESCRICAO - 01/12", "DESCRICAO -01/12"
  const match3 = desc.match(/^(.+?)\s*[-–]\s*(\d{1,2})\s*[/]\s*(\d{1,2})\s*$/)
  if (match3) {
    const atual = parseInt(match3[2])
    const total = parseInt(match3[3])
    if (total >= 2 && total <= 48 && atual >= 1 && atual <= total) {
      return { parcela_atual: atual, total_parcelas: total, descricao_base: match3[1].trim() }
    }
  }

  // Padrao 4: inicio da descricao "01/12 DESCRICAO"
  const match4 = desc.match(/^(\d{1,2})\s*[/]\s*(\d{1,2})\s+(.+)$/)
  if (match4) {
    const atual = parseInt(match4[1])
    const total = parseInt(match4[2])
    // Evita falso positivo com datas (ex: "15/01 COMPRA")
    if (total >= 2 && total <= 48 && atual >= 1 && atual <= total && total > 12) {
      return { parcela_atual: atual, total_parcelas: total, descricao_base: match4[3].trim() }
    }
  }

  return null
}

// Normaliza descricao base para agrupar parcelas da mesma compra
function normalizarBase(desc: string): string {
  let norm = desc.toUpperCase().trim()
  // Remove numeros de referencia longos
  norm = norm.replace(/\d{8,}/g, '')
  // Remove espacos extras
  norm = norm.replace(/\s+/g, ' ').trim()
  // Remove trailing especial chars
  norm = norm.replace(/[\s\-\*\.#]+$/, '')
  return norm
}

// Calcula mes futuro a partir de um mes base
function adicionarMeses(mesBase: string, n: number): string {
  const [ano, mes] = mesBase.split('-').map(Number)
  const date = new Date(ano, mes - 1 + n, 1)
  const y = date.getFullYear()
  const m = (date.getMonth() + 1).toString().padStart(2, '0')
  return `${y}-${m}`
}

export async function GET(request: Request) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)

    const status = searchParams.get('status') // 'em_andamento', 'concluida', ou null
    const tipo = searchParams.get('tipo') // 'PJ', 'PF', ou null

    // Busca todas transacoes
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
            id,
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
        parcelas: [],
        resumo: { total_grupos: 0, em_andamento: 0, concluidas: 0, valor_restante_total: 0 }
      })
    }

    // Detecta parcelas e agrupa
    const grupos: Record<string, {
      descricao_base: string
      categoria: string
      tipo: 'PJ' | 'PF'
      cartao_nome: string
      cartao_id: string
      total_parcelas: number
      parcelas: (ParcelaItem & { parcela_num: number })[]
    }> = {}

    for (const t of transacoes as unknown as TransacaoRow[]) {
      const parcela = detectarParcela(t.descricao)
      if (!parcela) continue

      const cartaoNome = t.faturas?.cartoes?.nome || 'Desconhecido'
      const cartaoId = t.faturas?.cartoes?.id || t.faturas?.cartao_id || ''
      const mesRef = t.faturas?.mes_referencia?.substring(0, 7) || ''
      const baseNorm = normalizarBase(parcela.descricao_base)
      const valorNum = parseFloat(String(t.valor)) || 0

      // Chave: base normalizada + total parcelas + cartao + valor arredondado
      // (para nao misturar compras diferentes no mesmo merchant)
      const valorKey = valorNum.toFixed(2)
      const chave = `${baseNorm}|${parcela.total_parcelas}|${cartaoId}|${valorKey}`

      if (!grupos[chave]) {
        grupos[chave] = {
          descricao_base: parcela.descricao_base,
          categoria: t.categoria,
          tipo: t.tipo,
          cartao_nome: cartaoNome,
          cartao_id: cartaoId,
          total_parcelas: parcela.total_parcelas,
          parcelas: [],
        }
      }

      grupos[chave].parcelas.push({
        id: t.id,
        data: t.data,
        descricao: t.descricao,
        valor: valorNum,
        parcela_num: parcela.parcela_atual,
        mes_referencia: mesRef,
        fatura_id: t.fatura_id,
      })
    }

    // Converte em array de GrupoParcela
    const resultado: GrupoParcela[] = []

    for (const [chave, g] of Object.entries(grupos)) {
      // Ordena parcelas por numero
      g.parcelas.sort((a, b) => a.parcela_num - b.parcela_num)

      // Deduplica (se mesma parcela aparece mais de uma vez, manter a primeira)
      const parcelasUnicas: typeof g.parcelas = []
      const vistos = new Set<number>()
      for (const p of g.parcelas) {
        if (!vistos.has(p.parcela_num)) {
          parcelasUnicas.push(p)
          vistos.add(p.parcela_num)
        }
      }

      const parcelasPagas = parcelasUnicas.length
      const parcelasRestantes = g.total_parcelas - parcelasPagas
      const valorParcela = parcelasUnicas.length > 0
        ? parcelasUnicas.reduce((a, p) => a + p.valor, 0) / parcelasUnicas.length
        : 0
      const valorTotal = valorParcela * g.total_parcelas
      const valorPago = parcelasUnicas.reduce((a, p) => a + p.valor, 0)
      const valorRestante = Math.max(0, valorTotal - valorPago)
      const progresso = g.total_parcelas > 0 ? (parcelasPagas / g.total_parcelas) * 100 : 0

      const meses = parcelasUnicas.map(p => p.mes_referencia).filter(Boolean).sort()
      const primeiraMes = meses[0] || ''
      const ultimaMesPaga = meses[meses.length - 1] || ''

      // Estima quando termina
      const previsaoUltima = primeiraMes
        ? adicionarMeses(primeiraMes, g.total_parcelas - 1)
        : ''

      // Determina status
      let statusCalc: 'em_andamento' | 'concluida' | 'atrasada' = 'em_andamento'
      if (parcelasPagas >= g.total_parcelas) {
        statusCalc = 'concluida'
      } else {
        // Verifica se esta atrasada (parcela esperada nao apareceu)
        const agora = new Date()
        const mesAtual = `${agora.getFullYear()}-${(agora.getMonth() + 1).toString().padStart(2, '0')}`
        if (ultimaMesPaga && primeiraMes) {
          const mesesDecorridos = diffMeses(primeiraMes, mesAtual)
          if (mesesDecorridos > parcelasPagas) {
            statusCalc = 'atrasada'
          }
        }
      }

      resultado.push({
        chave,
        descricao_base: g.descricao_base,
        categoria: g.categoria,
        tipo: g.tipo,
        cartao_nome: g.cartao_nome,
        cartao_id: g.cartao_id,
        total_parcelas: g.total_parcelas,
        parcelas_pagas: parcelasPagas,
        parcelas_restantes: Math.max(0, parcelasRestantes),
        valor_parcela: parseFloat(valorParcela.toFixed(2)),
        valor_total: parseFloat(valorTotal.toFixed(2)),
        valor_pago: parseFloat(valorPago.toFixed(2)),
        valor_restante: parseFloat(valorRestante.toFixed(2)),
        progresso: parseFloat(progresso.toFixed(1)),
        primeira_parcela: primeiraMes,
        ultima_parcela_paga: ultimaMesPaga,
        previsao_ultima: previsaoUltima,
        parcelas: parcelasUnicas,
        status: statusCalc,
      })
    }

    // Filtra
    let filtrados = resultado
    if (status) {
      filtrados = filtrados.filter(g => g.status === status)
    }
    if (tipo) {
      filtrados = filtrados.filter(g => g.tipo === tipo)
    }

    // Ordena: em_andamento primeiro, depois por valor restante desc
    filtrados.sort((a, b) => {
      const statusOrder = { em_andamento: 0, atrasada: 1, concluida: 2 }
      const sa = statusOrder[a.status] ?? 2
      const sb = statusOrder[b.status] ?? 2
      if (sa !== sb) return sa - sb
      return b.valor_restante - a.valor_restante
    })

    // Resumo
    const emAndamento = filtrados.filter(g => g.status === 'em_andamento' || g.status === 'atrasada')
    const concluidas = filtrados.filter(g => g.status === 'concluida')
    const valorRestanteTotal = emAndamento.reduce((a, g) => a + g.valor_restante, 0)
    const valorMensalProjetado = emAndamento.reduce((a, g) => a + g.valor_parcela, 0)

    // Projecao por mes futuro (proximos 6 meses)
    const agora = new Date()
    const mesAtual = `${agora.getFullYear()}-${(agora.getMonth() + 1).toString().padStart(2, '0')}`
    const projecaoMensal: { mes: string; valor: number; parcelas: number }[] = []

    for (let i = 0; i < 6; i++) {
      const mesFuturo = adicionarMeses(mesAtual, i)
      let valorMes = 0
      let parcelasMes = 0

      for (const g of emAndamento) {
        if (!g.primeira_parcela) continue
        const mesDiff = diffMeses(g.primeira_parcela, mesFuturo)
        // Se este mes esta dentro do range de parcelas e ainda nao foi paga
        if (mesDiff >= 0 && mesDiff < g.total_parcelas) {
          const parcelaNum = mesDiff + 1
          const jaPaga = g.parcelas.some(p => p.parcela_num === parcelaNum)
          if (!jaPaga) {
            valorMes += g.valor_parcela
            parcelasMes++
          }
        }
      }

      projecaoMensal.push({
        mes: mesFuturo,
        valor: parseFloat(valorMes.toFixed(2)),
        parcelas: parcelasMes,
      })
    }

    return NextResponse.json({
      parcelas: filtrados,
      resumo: {
        total_grupos: filtrados.length,
        em_andamento: emAndamento.length,
        concluidas: concluidas.length,
        valor_restante_total: parseFloat(valorRestanteTotal.toFixed(2)),
        valor_mensal_projetado: parseFloat(valorMensalProjetado.toFixed(2)),
        valor_restante_pj: parseFloat(emAndamento.filter(g => g.tipo === 'PJ').reduce((a, g) => a + g.valor_restante, 0).toFixed(2)),
        valor_restante_pf: parseFloat(emAndamento.filter(g => g.tipo === 'PF').reduce((a, g) => a + g.valor_restante, 0).toFixed(2)),
      },
      projecao_mensal: projecaoMensal,
    })

  } catch (error) {
    console.error('Erro na API parcelas:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// Diferenca em meses entre dois mes-strings (YYYY-MM)
function diffMeses(mes1: string, mes2: string): number {
  const [a1, m1] = mes1.split('-').map(Number)
  const [a2, m2] = mes2.split('-').map(Number)
  return (a2 - a1) * 12 + (m2 - m1)
}
