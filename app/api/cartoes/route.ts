import { NextResponse, NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// GET - Lista cartoes com filtro opcional
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)

    const tipo = searchParams.get('tipo') // 'PF' ou 'PJ'
    const includeInativos = searchParams.get('inativos') === 'true'

    let query = supabase
      .from('cartoes')
      .select('*')
      .order('tipo', { ascending: true })
      .order('nome', { ascending: true })

    if (!includeInativos) {
      query = query.eq('ativo', true)
    }

    if (tipo) {
      query = query.eq('tipo', tipo)
    }

    const { data, error } = await query

    if (error) {
      console.error('Erro ao buscar cartoes:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ cartoes: data })
  } catch (error) {
    console.error('Erro na API cartoes:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// POST - Cria novo cartao
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const body = await request.json()

    const { nome, banco, tipo, bandeira, ultimos_digitos, limite, dia_fechamento, dia_vencimento } = body

    if (!nome || !banco || !tipo) {
      return NextResponse.json({ error: 'Campos obrigatorios: nome, banco, tipo' }, { status: 400 })
    }

    if (!['PF', 'PJ'].includes(tipo)) {
      return NextResponse.json({ error: 'Tipo deve ser PF ou PJ' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('cartoes')
      .insert([{
        nome,
        banco,
        tipo,
        bandeira: bandeira || null,
        ultimos_digitos: ultimos_digitos || null,
        limite: limite ? parseFloat(limite) : null,
        dia_fechamento: dia_fechamento ? parseInt(dia_fechamento) : null,
        dia_vencimento: dia_vencimento ? parseInt(dia_vencimento) : null,
        ativo: true,
      }])
      .select()
      .single()

    if (error) {
      console.error('Erro ao criar cartao:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ cartao: data }, { status: 201 })
  } catch (error) {
    console.error('Erro na API cartoes POST:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// PATCH - Atualiza cartao
export async function PATCH(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const body = await request.json()

    const { id, ...updateFields } = body

    if (!id) {
      return NextResponse.json({ error: 'ID do cartao e obrigatorio' }, { status: 400 })
    }

    // Sanitizar campos numericos
    const updateData: Record<string, unknown> = {}
    if (updateFields.nome !== undefined) updateData.nome = updateFields.nome
    if (updateFields.banco !== undefined) updateData.banco = updateFields.banco
    if (updateFields.tipo !== undefined) updateData.tipo = updateFields.tipo
    if (updateFields.bandeira !== undefined) updateData.bandeira = updateFields.bandeira || null
    if (updateFields.ultimos_digitos !== undefined) updateData.ultimos_digitos = updateFields.ultimos_digitos || null
    if (updateFields.limite !== undefined) updateData.limite = updateFields.limite ? parseFloat(updateFields.limite) : null
    if (updateFields.dia_fechamento !== undefined) updateData.dia_fechamento = updateFields.dia_fechamento ? parseInt(updateFields.dia_fechamento) : null
    if (updateFields.dia_vencimento !== undefined) updateData.dia_vencimento = updateFields.dia_vencimento ? parseInt(updateFields.dia_vencimento) : null
    if (updateFields.ativo !== undefined) updateData.ativo = updateFields.ativo

    const { data, error } = await supabase
      .from('cartoes')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Erro ao atualizar cartao:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ cartao: data })
  } catch (error) {
    console.error('Erro na API cartoes PATCH:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// DELETE - Remove cartao (soft delete -> ativo=false)
export async function DELETE(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)

    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'ID do cartao e obrigatorio' }, { status: 400 })
    }

    // Verifica se tem faturas vinculadas
    const { data: faturas } = await supabase
      .from('faturas')
      .select('id')
      .eq('cartao_id', id)
      .limit(1)

    if (faturas && faturas.length > 0) {
      // Soft delete - apenas desativa
      const { error } = await supabase
        .from('cartoes')
        .update({ ativo: false })
        .eq('id', id)

      if (error) {
        console.error('Erro ao desativar cartao:', error)
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: 'Cartao desativado (possui faturas vinculadas)',
        soft_delete: true,
      })
    }

    // Hard delete se nao tem faturas
    const { error } = await supabase
      .from('cartoes')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Erro ao deletar cartao:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: 'Cartao removido',
    })
  } catch (error) {
    console.error('Erro na API cartoes DELETE:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
