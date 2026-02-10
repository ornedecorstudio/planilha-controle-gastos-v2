import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// ============================================================
// API: Orcamento por Categoria + Projecoes
// Gerencia limites de orcamento e calcula projecoes futuras
// ============================================================

// GET — Retorna orcamentos e gastos atuais por categoria
export async function GET(request: Request) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)
    const mesReferencia = searchParams.get('mes_referencia') // YYYY-MM

    // Busca orcamentos definidos
    const { data: orcamentos } = await supabase
      .from('orcamentos')
      .select('*')
      .eq('ativo', true)
      .order('categoria')

    // Se a tabela nao existe ainda, retorna vazio
    if (!orcamentos) {
      return NextResponse.json({ orcamentos: [], gastos: [] })
    }

    // Busca gastos por categoria no mes
    let mesQuery = mesReferencia
    if (!mesQuery) {
      const agora = new Date()
      mesQuery = `${agora.getFullYear()}-${(agora.getMonth() + 1).toString().padStart(2, '0')}`
    }

    const [ano, mes] = mesQuery.split('-')
    const { data: transacoes } = await supabase
      .from('transacoes')
      .select('categoria, tipo, valor, faturas!inner(mes_referencia)')
      .gte('faturas.mes_referencia', `${ano}-${mes}-01`)
      .lte('faturas.mes_referencia', `${ano}-${mes}-31`)

    // Agrupa gastos por categoria
    const gastosPorCategoria: Record<string, { pj: number; pf: number; total: number }> = {}
    if (transacoes) {
      for (const t of transacoes) {
        const cat = t.categoria || 'Outros'
        if (!gastosPorCategoria[cat]) {
          gastosPorCategoria[cat] = { pj: 0, pf: 0, total: 0 }
        }
        const valor = parseFloat(String(t.valor)) || 0
        gastosPorCategoria[cat].total += valor
        if (t.tipo === 'PJ') gastosPorCategoria[cat].pj += valor
        else gastosPorCategoria[cat].pf += valor
      }
    }

    // Busca historico dos ultimos 6 meses para projecao
    const meses6atras = new Date()
    meses6atras.setMonth(meses6atras.getMonth() - 6)
    const mesInicio = `${meses6atras.getFullYear()}-${(meses6atras.getMonth() + 1).toString().padStart(2, '0')}-01`

    const { data: historicoTransacoes } = await supabase
      .from('transacoes')
      .select('categoria, tipo, valor, faturas!inner(mes_referencia)')
      .gte('faturas.mes_referencia', mesInicio)

    // Agrupa historico por mes e categoria
    const historicoPorMes: Record<string, Record<string, number>> = {}
    if (historicoTransacoes) {
      for (const t of historicoTransacoes) {
        const faturas = t.faturas as unknown as { mes_referencia: string }
        const mesKey = faturas?.mes_referencia?.substring(0, 7) || ''
        if (!mesKey) continue
        const cat = t.categoria || 'Outros'
        const valor = parseFloat(String(t.valor)) || 0
        if (!historicoPorMes[mesKey]) historicoPorMes[mesKey] = {}
        historicoPorMes[mesKey][cat] = (historicoPorMes[mesKey][cat] || 0) + valor
      }
    }

    // Calcula media por categoria (para projecao)
    const mesesComDados = Object.keys(historicoPorMes).sort()
    const mediaPorCategoria: Record<string, number> = {}
    const todasCategorias = new Set<string>()

    for (const mesData of Object.values(historicoPorMes)) {
      for (const cat of Object.keys(mesData)) {
        todasCategorias.add(cat)
      }
    }

    for (const cat of todasCategorias) {
      let soma = 0
      let count = 0
      for (const mesData of Object.values(historicoPorMes)) {
        if (mesData[cat]) {
          soma += mesData[cat]
          count++
        }
      }
      mediaPorCategoria[cat] = count > 0 ? soma / count : 0
    }

    // Monta resultado de orcamento com comparacao
    const orcamentoResult = orcamentos.map((o: { id: string; categoria: string; limite: number; tipo: string }) => {
      const gasto = gastosPorCategoria[o.categoria]
      return {
        ...o,
        gasto_atual: gasto ? parseFloat(gasto.total.toFixed(2)) : 0,
        gasto_pj: gasto ? parseFloat(gasto.pj.toFixed(2)) : 0,
        gasto_pf: gasto ? parseFloat(gasto.pf.toFixed(2)) : 0,
        percentual: gasto && o.limite > 0 ? parseFloat(((gasto.total / o.limite) * 100).toFixed(1)) : 0,
        media_mensal: mediaPorCategoria[o.categoria] ? parseFloat(mediaPorCategoria[o.categoria].toFixed(2)) : 0,
      }
    })

    // Projecao dos proximos 3 meses (baseado na media)
    const agora = new Date()
    const mesAtualKey = `${agora.getFullYear()}-${(agora.getMonth() + 1).toString().padStart(2, '0')}`
    const projecao: { mes: string; label: string; total: number; pj: number; pf: number }[] = []

    for (let i = 0; i < 6; i++) {
      const d = new Date(agora.getFullYear(), agora.getMonth() - 5 + i, 1)
      const mesKey = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`
      const mesesNomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
      const label = `${mesesNomes[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`

      const dadosMes = historicoPorMes[mesKey]
      if (dadosMes) {
        let totalMes = 0
        let pjMes = 0
        let pfMes = 0
        // Need to re-query for PJ/PF split per month
        if (historicoTransacoes) {
          for (const t of historicoTransacoes) {
            const faturas = t.faturas as unknown as { mes_referencia: string }
            const tMes = faturas?.mes_referencia?.substring(0, 7) || ''
            if (tMes !== mesKey) continue
            const valor = parseFloat(String(t.valor)) || 0
            totalMes += valor
            if (t.tipo === 'PJ') pjMes += valor
            else pfMes += valor
          }
        }
        projecao.push({ mes: mesKey, label, total: parseFloat(totalMes.toFixed(2)), pj: parseFloat(pjMes.toFixed(2)), pf: parseFloat(pfMes.toFixed(2)) })
      } else {
        projecao.push({ mes: mesKey, label, total: 0, pj: 0, pf: 0 })
      }
    }

    // Add 3 projected months
    for (let i = 1; i <= 3; i++) {
      const d = new Date(agora.getFullYear(), agora.getMonth() + i, 1)
      const mesKey = `${d.getFullYear()}-${(d.getMonth() + 1).toString().padStart(2, '0')}`
      const mesesNomes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']
      const label = `${mesesNomes[d.getMonth()]}/${String(d.getFullYear()).slice(2)}`

      // Projecao = media dos ultimos meses com dados
      let totalProj = 0
      let pjProj = 0
      let pfProj = 0
      for (const cat of todasCategorias) {
        totalProj += mediaPorCategoria[cat] || 0
      }
      // Estimativa PJ/PF baseada na proporcao historica
      let totalHistPJ = 0
      let totalHistPF = 0
      if (historicoTransacoes) {
        for (const t of historicoTransacoes) {
          const valor = parseFloat(String(t.valor)) || 0
          if (t.tipo === 'PJ') totalHistPJ += valor
          else totalHistPF += valor
        }
      }
      const totalHist = totalHistPJ + totalHistPF
      const ratioPJ = totalHist > 0 ? totalHistPJ / totalHist : 0.5
      pjProj = totalProj * ratioPJ
      pfProj = totalProj * (1 - ratioPJ)

      projecao.push({
        mes: mesKey,
        label: `${label}*`,
        total: parseFloat(totalProj.toFixed(2)),
        pj: parseFloat(pjProj.toFixed(2)),
        pf: parseFloat(pfProj.toFixed(2)),
      })
    }

    return NextResponse.json({
      orcamentos: orcamentoResult,
      gastos_por_categoria: Object.entries(gastosPorCategoria).map(([cat, vals]) => ({
        categoria: cat,
        ...vals,
        total: parseFloat(vals.total.toFixed(2)),
        pj: parseFloat(vals.pj.toFixed(2)),
        pf: parseFloat(vals.pf.toFixed(2)),
      })).sort((a, b) => b.total - a.total),
      projecao,
      mes_referencia: mesQuery,
      media_por_categoria: Object.entries(mediaPorCategoria)
        .map(([cat, media]) => ({ categoria: cat, media_mensal: parseFloat(media.toFixed(2)) }))
        .sort((a, b) => b.media_mensal - a.media_mensal),
    })

  } catch (error) {
    console.error('Erro na API orcamento:', error)
    // If orcamentos table doesn't exist yet, return gracefully
    return NextResponse.json({
      orcamentos: [],
      gastos_por_categoria: [],
      projecao: [],
      mes_referencia: null,
      media_por_categoria: [],
    })
  }
}

// POST — Cria orcamento
export async function POST(request: Request) {
  try {
    const supabase = createServerClient()
    const body = await request.json()

    const { categoria, limite, tipo } = body

    if (!categoria || !limite) {
      return NextResponse.json({ error: 'categoria e limite sao obrigatorios' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('orcamentos')
      .insert({
        categoria,
        limite: parseFloat(limite),
        tipo: tipo || 'mensal',
        ativo: true,
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ orcamento: data }, { status: 201 })
  } catch (error) {
    console.error('Erro na API orcamento:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// PATCH — Atualiza orcamento
export async function PATCH(request: Request) {
  try {
    const supabase = createServerClient()
    const body = await request.json()
    const { id, ...updates } = body

    if (!id) return NextResponse.json({ error: 'ID obrigatorio' }, { status: 400 })

    if (updates.limite) updates.limite = parseFloat(updates.limite)

    const { data, error } = await supabase
      .from('orcamentos')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) return NextResponse.json({ error: error.message }, { status: 500 })
    return NextResponse.json({ orcamento: data })
  } catch (error) {
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// DELETE — Remove orcamento
export async function DELETE(request: Request) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) return NextResponse.json({ error: 'ID obrigatorio' }, { status: 400 })

    const { error } = await supabase.from('orcamentos').delete().eq('id', id)
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
