import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// ============================================================
// API: Relatorio Gerencial e Export para Contador
// Gera dados consolidados para relatorios
// ============================================================

export async function GET(request: Request) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)

    const mesReferencia = searchParams.get('mes_referencia') // YYYY-MM
    const formato = searchParams.get('formato') || 'json' // json, csv_gerencial, csv_contador

    if (!mesReferencia) {
      return NextResponse.json({ error: 'mes_referencia e obrigatorio (YYYY-MM)' }, { status: 400 })
    }

    const [ano, mes] = mesReferencia.split('-')

    // Busca faturas do mes
    const { data: faturas } = await supabase
      .from('faturas')
      .select(`
        id, mes_referencia, valor_total, valor_pj, valor_pf, status,
        total_compras, total_fatura, iof, estornos, pagamento_antecipado,
        cartoes (id, nome, banco, tipo)
      `)
      .gte('mes_referencia', `${ano}-${mes}-01`)
      .lte('mes_referencia', `${ano}-${mes}-31`)
      .order('mes_referencia')

    // Busca transacoes do mes
    const { data: transacoes } = await supabase
      .from('transacoes')
      .select('*, faturas!inner(mes_referencia, cartao_id, cartoes(nome, tipo))')
      .gte('faturas.mes_referencia', `${ano}-${mes}-01`)
      .lte('faturas.mes_referencia', `${ano}-${mes}-31`)
      .order('data', { ascending: true })

    const faturasArr = faturas || []
    const transacoesArr = transacoes || []

    // Agrupa por categoria
    const porCategoria: Record<string, { pj: number; pf: number; count: number }> = {}
    for (const t of transacoesArr) {
      const cat = t.categoria || 'Outros'
      if (!porCategoria[cat]) porCategoria[cat] = { pj: 0, pf: 0, count: 0 }
      const val = parseFloat(String(t.valor)) || 0
      porCategoria[cat].count++
      if (t.tipo === 'PJ') porCategoria[cat].pj += val
      else porCategoria[cat].pf += val
    }

    // Agrupa por cartao
    interface CartaoInfo { nome: string; tipo: string }
    const porCartao: Record<string, { nome: string; tipo: string; pj: number; pf: number; total: number; count: number }> = {}
    for (const t of transacoesArr) {
      const cartao = (t.faturas as unknown as { cartoes: CartaoInfo | null })?.cartoes
      const cartaoNome = cartao?.nome || 'Desconhecido'
      if (!porCartao[cartaoNome]) porCartao[cartaoNome] = { nome: cartaoNome, tipo: cartao?.tipo || '', pj: 0, pf: 0, total: 0, count: 0 }
      const val = parseFloat(String(t.valor)) || 0
      porCartao[cartaoNome].count++
      porCartao[cartaoNome].total += val
      if (t.tipo === 'PJ') porCartao[cartaoNome].pj += val
      else porCartao[cartaoNome].pf += val
    }

    // Totais
    const totalPJ = transacoesArr.filter(t => t.tipo === 'PJ').reduce((a, t) => a + (parseFloat(String(t.valor)) || 0), 0)
    const totalPF = transacoesArr.filter(t => t.tipo === 'PF').reduce((a, t) => a + (parseFloat(String(t.valor)) || 0), 0)
    const totalGeral = totalPJ + totalPF

    // === CSV Export: Gerencial ===
    if (formato === 'csv_gerencial') {
      const header = 'Data,Descricao,Cartao,Categoria,Tipo,Valor\n'
      const rows = transacoesArr.map(t => {
        const cartao = (t.faturas as unknown as { cartoes: CartaoInfo | null })?.cartoes
        return [
          t.data || '',
          `"${(t.descricao || '').replace(/"/g, '""')}"`,
          `"${cartao?.nome || ''}"`,
          `"${t.categoria || ''}"`,
          t.tipo || '',
          (parseFloat(String(t.valor)) || 0).toFixed(2),
        ].join(',')
      }).join('\n')

      const totalsRow = `\n\nRESUMO,,,,,\nTotal PJ,,,,,${totalPJ.toFixed(2)}\nTotal PF,,,,,${totalPF.toFixed(2)}\nTotal Geral,,,,,${totalGeral.toFixed(2)}`

      const csv = header + rows + totalsRow

      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="relatorio-gerencial-${mesReferencia}.csv"`,
        },
      })
    }

    // === CSV Export: Contador ===
    if (formato === 'csv_contador') {
      const header = 'Data,Historico,Debito,Credito,Categoria Contabil,Centro Custo,Tipo PJ/PF\n'
      const rows = transacoesArr.map(t => {
        const val = parseFloat(String(t.valor)) || 0
        const isCredito = t.tipo_lancamento === 'estorno' || t.tipo_lancamento === 'pagamento_fatura'
        return [
          t.data || '',
          `"${(t.descricao || '').replace(/"/g, '""')}"`,
          isCredito ? '' : val.toFixed(2),
          isCredito ? val.toFixed(2) : '',
          `"${t.categoria || ''}"`,
          t.tipo === 'PJ' ? 'ORNE DECOR STUDIO' : 'PESSOAL',
          t.tipo || '',
        ].join(',')
      }).join('\n')

      const csv = header + rows

      return new NextResponse(csv, {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': `attachment; filename="export-contador-${mesReferencia}.csv"`,
        },
      })
    }

    // === JSON (default) ===
    return NextResponse.json({
      mes_referencia: mesReferencia,
      totais: {
        geral: parseFloat(totalGeral.toFixed(2)),
        pj: parseFloat(totalPJ.toFixed(2)),
        pf: parseFloat(totalPF.toFixed(2)),
        faturas: faturasArr.length,
        transacoes: transacoesArr.length,
      },
      por_categoria: Object.entries(porCategoria)
        .map(([cat, v]) => ({
          categoria: cat,
          pj: parseFloat(v.pj.toFixed(2)),
          pf: parseFloat(v.pf.toFixed(2)),
          total: parseFloat((v.pj + v.pf).toFixed(2)),
          quantidade: v.count,
        }))
        .sort((a, b) => b.total - a.total),
      por_cartao: Object.values(porCartao)
        .map(c => ({ ...c, pj: parseFloat(c.pj.toFixed(2)), pf: parseFloat(c.pf.toFixed(2)), total: parseFloat(c.total.toFixed(2)) }))
        .sort((a, b) => b.total - a.total),
      faturas: faturasArr,
      transacoes: transacoesArr,
    })

  } catch (error) {
    console.error('Erro na API relatorio:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
