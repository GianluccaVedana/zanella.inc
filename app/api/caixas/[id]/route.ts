import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { id } = await params;
  const body = await req.json();

  await pool.query(
    'UPDATE caixas SET nome=?, tipo=?, saldoInicial=? WHERE id=?',
    [body.nome, body.tipo, parseFloat(body.saldoInicial)||0, id]
  );
  return NextResponse.json({ success: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { id } = await params;
  await pool.query('DELETE FROM caixas WHERE id=?', [id]);
  return NextResponse.json({ success: true });
}
