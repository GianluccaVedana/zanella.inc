import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  await pool.query(
    `UPDATE lancamentos SET
      cliente=?, emissao=?, vencimento=?, parcela=?, baixa=?, descricao=?, observacao=?,
      planoConta=?, tipo=?, categoria=?, subcategoria=?, centroCusto=?, valorParcela=?, banco=?, obsPgto=?
     WHERE id=?`,
    [body.cliente||'', body.emissao||'', body.vencimento||'', body.parcela||'',
     body.baixa||'', body.descricao||'', body.observacao||'', body.planoConta||'',
     body.tipo||'', body.categoria||'', body.subcategoria||'', body.centroCusto||'',
     body.valorParcela||'', body.banco||'', body.obsPgto||'', id]
  );

  return NextResponse.json({ id, ...body });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { id } = await params;
  await pool.query('DELETE FROM lancamentos WHERE id=?', [id]);
  return NextResponse.json({ success: true });
}
