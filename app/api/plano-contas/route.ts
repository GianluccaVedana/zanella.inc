import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const [rows] = await pool.query('SELECT nome, tipo, categoria, subcategoria FROM plano_contas ORDER BY nome');
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { nome, tipo, categoria, subcategoria } = await req.json();
  try {
    await pool.query(
      'INSERT INTO plano_contas (nome, tipo, categoria, subcategoria) VALUES (?,?,?,?)',
      [nome, tipo||'', categoria||'', subcategoria||'']
    );
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Nome já existe' }, { status: 409 });
  }
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { originalNome, nome, tipo, categoria, subcategoria } = await req.json();
  const [result] = await pool.query(
    'UPDATE plano_contas SET nome=?, tipo=?, categoria=?, subcategoria=? WHERE nome=?',
    [nome, tipo||'', categoria||'', subcategoria||'', originalNome]
  ) as [{ affectedRows: number }, unknown];

  if (result.affectedRows === 0) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { nome } = await req.json();
  await pool.query('DELETE FROM plano_contas WHERE nome=?', [nome]);
  return NextResponse.json({ ok: true });
}
