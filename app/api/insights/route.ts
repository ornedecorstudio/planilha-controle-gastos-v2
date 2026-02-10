import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// ============================================================
// API: Insights Mensais com IA (Claude)
// Analisa gastos do mes e gera insights automaticos
// ============================================================

interface TransacaoRow {
  data: string
  descricao: string
  valor: number
  categoria: string
  tipo: 'PJ' | 'PF'
  faturas: {
    mes_referencia: string
    cartoes: { nome: string; tipo: string } | null
  } | null
}

export async function GET(request: Request) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)

    const mesReferencia = searchParams.get('mes_referencia') // YYYY-MM
    if (!mesReferencia) {
      return NextResponse.json({ error: 'mes_referencia e obrigatorio (YYYY-MM)' }, { status: 400 })
    }

    const [ano, mes] = mesReferencia.split('-')

    // === 1. Busca transacoes do mes atual ===
    const { data: transacoes } = await supabase
      .from('transacoes')
      .select('data, descricao, valor, categoria, tipo, faturas!inner(mes_referencia, cartoes(nome, tipo))')
      .gte('faturas.mes_referencia', `${ano}-${mes}-01`)
      .lte('faturas.mes_referencia', `${ano}-${mes}-31`)
      .order('data', { ascending: true })

    const transacoesArr = (transacoes || []) as unknown as TransacaoRow[]

    if (transacoesArr.length === 0) {
      return NextResponse.json({
        mes_referencia: mesReferencia,
        insights: null,
        resumo_dados: null,
        erro_ia: 'Nenhuma transacao encontrada para este mes',
      })
    }

    // === 2. Busca historico dos ultimos 6 meses para comparacao ===
    const mesAtual = new Date(parseInt(ano), parseInt(mes) - 1, 1)
    const mes6Atras = new Date(mesAtual)
    mes6Atras.setMonth(mes6Atras.getMonth() - 6)
    const mesInicio = `${mes6Atras.getFullYear()}-${(mes6Atras.getMonth() + 1).toString().padStart(2, '0')}-01`
    const mesFim = `${ano}-${mes}-31`

    const { data: historicoTransacoes } = await supabase
      .from('transacoes')
      .select('data, descricao, valor, categoria, tipo, faturas!inner(mes_referencia)')
      .gte('faturas.mes_referencia', mesInicio)
      .lte('faturas.mes_referencia', mesFim)

    const historicoArr = (historicoTransacoes || []) as unknown as {
      valor: number
      categoria: string
      tipo: string
      faturas: { mes_referencia: string } | null
    }[]

    // === 3. Monta resumo estruturado para a IA ===
    // Totais do mes atual
    let totalPJ = 0
    let totalPF = 0
    const porCategoria: Record<string, { pj: number; pf: number; count: number }> = {}
    const porCartao: Record<string, { pj: number; pf: number; total: number }> = {}
    const top10Transacoes: { descricao: string; valor: number; tipo: string; categoria: string }[] = []

    for (const t of transacoesArr) {
      const val = parseFloat(String(t.valor)) || 0
      if (t.tipo === 'PJ') totalPJ += val
      else totalPF += val

      const cat = t.categoria || 'Outros'
      if (!porCategoria[cat]) porCategoria[cat] = { pj: 0, pf: 0, count: 0 }
      porCategoria[cat].count++
      if (t.tipo === 'PJ') porCategoria[cat].pj += val
      else porCategoria[cat].pf += val

      const cartaoNome = t.faturas?.cartoes?.nome || 'Desconhecido'
      if (!porCartao[cartaoNome]) porCartao[cartaoNome] = { pj: 0, pf: 0, total: 0 }
      porCartao[cartaoNome].total += val
      if (t.tipo === 'PJ') porCartao[cartaoNome].pj += val
      else porCartao[cartaoNome].pf += val

      top10Transacoes.push({ descricao: t.descricao, valor: val, tipo: t.tipo, categoria: cat })
    }

    top10Transacoes.sort((a, b) => b.valor - a.valor)
    const maioresGastos = top10Transacoes.slice(0, 10)

    // Historico mensal para comparacao
    const historicoPorMes: Record<string, { pj: number; pf: number; total: number }> = {}
    for (const t of historicoArr) {
      const mesKey = t.faturas?.mes_referencia?.substring(0, 7) || ''
      if (!mesKey) continue
      const val = parseFloat(String(t.valor)) || 0
      if (!historicoPorMes[mesKey]) historicoPorMes[mesKey] = { pj: 0, pf: 0, total: 0 }
      historicoPorMes[mesKey].total += val
      if (t.tipo === 'PJ') historicoPorMes[mesKey].pj += val
      else historicoPorMes[mesKey].pf += val
    }

    // Media historica (excluindo mes atual)
    const mesesHistorico = Object.keys(historicoPorMes).filter(m => m !== mesReferencia).sort()
    let mediaTotal = 0
    let mediaPJ = 0
    let mediaPF = 0
    if (mesesHistorico.length > 0) {
      for (const m of mesesHistorico) {
        mediaTotal += historicoPorMes[m].total
        mediaPJ += historicoPorMes[m].pj
        mediaPF += historicoPorMes[m].pf
      }
      mediaTotal /= mesesHistorico.length
      mediaPJ /= mesesHistorico.length
      mediaPF /= mesesHistorico.length
    }

    // Historico por categoria para detectar anomalias
    const historicoPorCategoria: Record<string, number[]> = {}
    for (const t of historicoArr) {
      const mesKey = t.faturas?.mes_referencia?.substring(0, 7) || ''
      if (!mesKey || mesKey === mesReferencia) continue
      const cat = t.categoria || 'Outros'
      const val = parseFloat(String(t.valor)) || 0
      if (!historicoPorCategoria[cat]) historicoPorCategoria[cat] = []
      historicoPorCategoria[cat].push(val)
    }

    const mediaPorCategoria: Record<string, number> = {}
    for (const [cat, valores] of Object.entries(historicoPorCategoria)) {
      mediaPorCategoria[cat] = valores.reduce((a, b) => a + b, 0) / mesesHistorico.length
    }

    const totalGeral = totalPJ + totalPF

    const resumoDados = {
      mes_referencia: mesReferencia,
      total_transacoes: transacoesArr.length,
      total_geral: parseFloat(totalGeral.toFixed(2)),
      total_pj: parseFloat(totalPJ.toFixed(2)),
      total_pf: parseFloat(totalPF.toFixed(2)),
      percentual_pj: totalGeral > 0 ? parseFloat(((totalPJ / totalGeral) * 100).toFixed(1)) : 0,
      por_categoria: Object.entries(porCategoria)
        .map(([cat, v]) => ({
          categoria: cat,
          total: parseFloat((v.pj + v.pf).toFixed(2)),
          pj: parseFloat(v.pj.toFixed(2)),
          pf: parseFloat(v.pf.toFixed(2)),
          quantidade: v.count,
          media_historica: parseFloat((mediaPorCategoria[cat] || 0).toFixed(2)),
        }))
        .sort((a, b) => b.total - a.total),
      por_cartao: Object.entries(porCartao)
        .map(([nome, v]) => ({
          cartao: nome,
          total: parseFloat(v.total.toFixed(2)),
          pj: parseFloat(v.pj.toFixed(2)),
          pf: parseFloat(v.pf.toFixed(2)),
        }))
        .sort((a, b) => b.total - a.total),
      maiores_gastos: maioresGastos,
      comparacao_historica: {
        media_mensal: parseFloat(mediaTotal.toFixed(2)),
        media_pj: parseFloat(mediaPJ.toFixed(2)),
        media_pf: parseFloat(mediaPF.toFixed(2)),
        variacao_total: mediaTotal > 0 ? parseFloat((((totalGeral - mediaTotal) / mediaTotal) * 100).toFixed(1)) : 0,
        meses_analisados: mesesHistorico.length,
      },
      historico_mensal: Object.entries(historicoPorMes)
        .map(([m, v]) => ({ mes: m, ...v }))
        .sort((a, b) => a.mes.localeCompare(b.mes)),
    }

    // === 4. Chama Claude para gerar insights ===
    if (!process.env.ANTHROPIC_API_KEY) {
      return NextResponse.json({
        mes_referencia: mesReferencia,
        insights: null,
        resumo_dados: resumoDados,
        erro_ia: 'Chave da API Anthropic nao configurada',
      })
    }

    const mesesNomes = ['Janeiro', 'Fevereiro', 'Marco', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
    const mesNome = mesesNomes[parseInt(mes) - 1]

    const prompt = `Voce e um consultor financeiro especializado em e-commerce brasileiro. Analise os dados financeiros abaixo do mes de ${mesNome}/${ano} da empresa ORNE Decor Studio (e-commerce de iluminacao/decoracao) e gere insights acionaveis.

CONTEXTO:
- ORNE Decor Studio LTDA (CNPJ 46.268.741/0001-59) - e-commerce de iluminacao e decoracao
- O proprietario Erick Beserra usa cartoes pessoais para gastos da empresa
- PJ = gastos empresariais (reembolsaveis pela empresa)
- PF = gastos pessoais do proprietario
- O sistema categoriza automaticamente as transacoes

DADOS DO MES (${mesNome}/${ano}):

Total geral: R$ ${resumoDados.total_geral.toFixed(2)}
Total PJ (empresarial): R$ ${resumoDados.total_pj.toFixed(2)} (${resumoDados.percentual_pj}%)
Total PF (pessoal): R$ ${resumoDados.total_pf.toFixed(2)}
Quantidade de transacoes: ${resumoDados.total_transacoes}

GASTOS POR CATEGORIA:
${resumoDados.por_categoria.map(c => `- ${c.categoria}: R$ ${c.total.toFixed(2)} (PJ: R$ ${c.pj.toFixed(2)}, PF: R$ ${c.pf.toFixed(2)}, ${c.quantidade} transacoes, media historica: R$ ${c.media_historica.toFixed(2)})`).join('\n')}

GASTOS POR CARTAO:
${resumoDados.por_cartao.map(c => `- ${c.cartao}: R$ ${c.total.toFixed(2)} (PJ: R$ ${c.pj.toFixed(2)}, PF: R$ ${c.pf.toFixed(2)})`).join('\n')}

TOP 10 MAIORES GASTOS DO MES:
${resumoDados.maiores_gastos.map((g, i) => `${i + 1}. ${g.descricao} - R$ ${g.valor.toFixed(2)} (${g.tipo}, ${g.categoria})`).join('\n')}

COMPARACAO COM HISTORICO (${resumoDados.comparacao_historica.meses_analisados} meses anteriores):
- Media mensal total: R$ ${resumoDados.comparacao_historica.media_mensal.toFixed(2)}
- Media mensal PJ: R$ ${resumoDados.comparacao_historica.media_pj.toFixed(2)}
- Media mensal PF: R$ ${resumoDados.comparacao_historica.media_pf.toFixed(2)}
- Variacao vs media: ${resumoDados.comparacao_historica.variacao_total > 0 ? '+' : ''}${resumoDados.comparacao_historica.variacao_total}%

HISTORICO MENSAL:
${resumoDados.historico_mensal.map(h => `- ${h.mes}: R$ ${h.total.toFixed(2)} (PJ: R$ ${h.pj.toFixed(2)}, PF: R$ ${h.pf.toFixed(2)})`).join('\n')}

INSTRUCOES:
Gere uma analise estruturada em JSON com os seguintes campos:

{
  "resumo_executivo": "Paragrafo curto (2-3 frases) resumindo o mes",
  "alertas": [
    {
      "tipo": "anomalia" | "economia" | "atencao" | "positivo",
      "titulo": "Titulo curto do alerta",
      "descricao": "Descricao detalhada com valores",
      "impacto": "alto" | "medio" | "baixo"
    }
  ],
  "tendencias": [
    {
      "categoria": "Nome da categoria",
      "direcao": "subindo" | "descendo" | "estavel",
      "descricao": "O que esta acontecendo"
    }
  ],
  "recomendacoes": [
    {
      "titulo": "Acao recomendada",
      "descricao": "Detalhes da recomendacao",
      "prioridade": "alta" | "media" | "baixa"
    }
  ],
  "categorias_destaque": [
    {
      "categoria": "Nome",
      "motivo": "Por que merece atencao",
      "variacao_historica": "+X% ou -X% vs media"
    }
  ],
  "score_saude_financeira": 0-100
}

REGRAS:
- Valores em Reais (R$), formato brasileiro
- Linguagem: Portugues brasileiro, tom profissional mas acessivel
- Foque em insights ACIONAVEIS, nao apenas descritivos
- Destaque anomalias (categorias com gasto muito acima/abaixo da media)
- Identifique oportunidades de economia
- Se alguma categoria PJ cresceu muito, pode indicar investimento — analise se e positivo ou preocupante
- Se gastos pessoais (PF) estao altos demais, sugira atencao
- Retorne APENAS o JSON valido, sem texto adicional`

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 4000,
        messages: [{ role: 'user', content: prompt }],
      }),
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error('Erro API Claude (insights):', response.status, errorText)
      return NextResponse.json({
        mes_referencia: mesReferencia,
        insights: null,
        resumo_dados: resumoDados,
        erro_ia: `Erro na API Claude: ${response.status}`,
      })
    }

    const data = await response.json()
    const text = data.content?.[0]?.text || ''

    // Parse JSON da resposta
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    let insights = null
    if (jsonMatch) {
      try {
        insights = JSON.parse(jsonMatch[0])
      } catch {
        console.error('Erro ao parsear JSON da IA:', text.substring(0, 200))
        return NextResponse.json({
          mes_referencia: mesReferencia,
          insights: null,
          resumo_dados: resumoDados,
          erro_ia: 'Resposta da IA nao e JSON valido',
        })
      }
    }

    return NextResponse.json({
      mes_referencia: mesReferencia,
      insights,
      resumo_dados: resumoDados,
      erro_ia: null,
    })

  } catch (error) {
    console.error('Erro na API insights:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
