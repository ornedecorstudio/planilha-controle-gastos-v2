import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase'

// ============================================================
// API: Regras de Categorizacao do Usuario
// CRUD completo para regras customizadas de PF/PJ
// ============================================================

// GET — Lista todas as regras
export async function GET(request: Request) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)
    const ativo = searchParams.get('ativo')

    let query = supabase
      .from('regras_usuario')
      .select('*')
      .order('prioridade', { ascending: false })
      .order('created_at', { ascending: false })

    if (ativo !== 'all') {
      query = query.eq('ativo', true)
    }

    const { data, error } = await query

    if (error) {
      console.error('Erro ao buscar regras:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ regras: data })
  } catch (error) {
    console.error('Erro na API regras:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// POST — Cria nova regra
export async function POST(request: Request) {
  try {
    const supabase = createServerClient()
    const body = await request.json()

    const { padrao, tipo_match, categoria, tipo, incluir, prioridade, notas } = body

    if (!padrao || !categoria || !tipo) {
      return NextResponse.json(
        { error: 'Campos obrigatorios: padrao, categoria, tipo' },
        { status: 400 }
      )
    }

    const { data, error } = await supabase
      .from('regras_usuario')
      .insert({
        padrao: padrao.trim(),
        tipo_match: tipo_match || 'contem',
        categoria,
        tipo,
        incluir: incluir !== undefined ? incluir : (tipo === 'PJ'),
        prioridade: prioridade || 10,
        notas: notas || null,
        ativo: true,
      })
      .select()
      .single()

    if (error) {
      console.error('Erro ao criar regra:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ regra: data }, { status: 201 })
  } catch (error) {
    console.error('Erro na API regras:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// PATCH — Atualiza regra existente
export async function PATCH(request: Request) {
  try {
    const supabase = createServerClient()
    const body = await request.json()

    const { id, ...updates } = body

    if (!id) {
      return NextResponse.json({ error: 'ID obrigatorio' }, { status: 400 })
    }

    // Limpa campos que nao devem ser atualizados
    delete updates.created_at

    if (updates.padrao) {
      updates.padrao = updates.padrao.trim()
    }

    const { data, error } = await supabase
      .from('regras_usuario')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) {
      console.error('Erro ao atualizar regra:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ regra: data })
  } catch (error) {
    console.error('Erro na API regras:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}

// DELETE — Remove regra
export async function DELETE(request: Request) {
  try {
    const supabase = createServerClient()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json({ error: 'ID obrigatorio' }, { status: 400 })
    }

    const { error } = await supabase
      .from('regras_usuario')
      .delete()
      .eq('id', id)

    if (error) {
      console.error('Erro ao deletar regra:', error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ success: true, message: 'Regra removida' })
  } catch (error) {
    console.error('Erro na API regras:', error)
    return NextResponse.json({ error: 'Erro interno do servidor' }, { status: 500 })
  }
}
