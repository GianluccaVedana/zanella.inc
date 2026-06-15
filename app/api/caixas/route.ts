import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { randomUUID } from 'crypto';
import pool from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const [rows] = await pool.query('SELECT * FROM caixas ORDER BY nome');
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const body = await req.json();
  const id = randomUUID();
  const createdAt = new Date().toISOString();

  await pool.query(
    'INSERT INTO caixas (id, nome, tipo, saldoInicial, createdAt) VALUES (?,?,?,?,?)',
    [id, body.nome||'', body.tipo||'BANCO', parseFloat(body.saldoInicial)||0, createdAt]
  );

  return NextResponse.json({ id, nome: body.nome, tipo: body.tipo, saldoInicial: body.saldoInicial, createdAt }, { status: 201 });
}
