import { NextResponse, NextRequest } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// GET - Lista contas bancarias
export async function GET(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)

    const tipo = searchParams.get('tipo')
    const includeInativos = searchParams.get('inativos') === 'true'

    let query = supabase
      .from('contas_bancarias')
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
      console.error('Erro ao buscar contas:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ contas: data })
  } catch (error) {
    console.error('Erro na API contas:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// POST - Cria nova conta bancaria
export async function POST(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const body = await request.json()

    const { nome, banco, tipo, agencia, conta } = body

    if (!nome || !banco || !tipo) {
      return NextResponse.json({ error: 'Campos obrigatorios: nome, banco, tipo' }, { status: 400 })
    }

    const { data, error } = await supabase
      .from('contas_bancarias')
      .insert([{
        nome,
        banco,
        tipo,
        agencia: agencia || null,
        conta: conta || null,
        saldo_atual: 0,
        ativo: true,
      }])
      .select()
      .single()

    if (error) {
      console.error('Erro ao criar conta:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ conta: data }, { status: 201 })
  } catch (error) {
    console.error('Erro na API contas POST:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// PATCH - Atualiza conta
export async function PATCH(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const body = await request.json()

    const { id, ...fields } = body

    if (!id) {
      return NextResponse.json({ error: 'ID da conta e obrigatorio' }, { status: 400 })
    }

    const updateData: Record<string, unknown> = {}
    if (fields.nome !== undefined) updateData.nome = fields.nome
    if (fields.banco !== undefined) updateData.banco = fields.banco
    if (fields.tipo !== undefined) updateData.tipo = fields.tipo
    if (fields.agencia !== undefined) updateData.agencia = fields.agencia || null
    if (fields.conta !== undefined) updateData.conta = fields.conta || null
    if (fields.saldo_atual !== undefined) updateData.saldo_atual = parseFloat(fields.saldo_atual) || 0
    if (fields.ativo !== undefined) updateData.ativo = fields.ativo

    const { data, error } = await supabase
      .from('contas_bancarias')
      .update(updateData)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Erro ao atualizar conta:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ conta: data })
  } catch (error) {
    console.error('Erro na API contas PATCH:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// DELETE - Remove conta
export async function DELETE(request: NextRequest) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)

    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'ID da conta e obrigatorio' }, { status: 400 })
    }

    // Verifica se tem extratos vinculados
    const { data: extratos } = await supabase
      .from('extratos')
      .select('id')
      .eq('conta_id', id)
      .limit(1)

    if (extratos && extratos.length > 0) {
      const { error } = await supabase
        .from('contas_bancarias')
        .update({ ativo: false })
        .eq('id', id)

      if (error) {
        return NextResponse.json({ error: error.message }, { status: 500 })
      }

      return NextResponse.json({
        success: true,
        message: 'Conta desativada (possui extratos vinculados)',
        soft_delete: true,
      })
    }

    const { error } = await supabase
      .from('contas_bancarias')
      .delete()
      .eq('id', id)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, message: 'Conta removida' })
  } catch (error) {
    console.error('Erro na API contas DELETE:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
