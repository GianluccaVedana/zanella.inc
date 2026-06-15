import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const [rows] = await pool.query('SELECT nome FROM centro_custo ORDER BY nome') as [{ nome: string }[], unknown];
  return NextResponse.json(rows.map(r => r.nome));
}
