import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getSession } from '@/lib/auth';
import pool from '@/lib/db';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { id } = await params;
  const { username, password } = await req.json();

  if (username) await pool.query('UPDATE users SET username=? WHERE id=?', [username, id]);
  if (password) {
    const hashed = await bcrypt.hash(password, 10);
    await pool.query('UPDATE users SET password=? WHERE id=?', [hashed, id]);
  }
  return NextResponse.json({ success: true });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { id } = await params;
  const [rows] = await pool.query('SELECT COUNT(*) as cnt FROM users') as [{ cnt: number }[], unknown];
  if (rows[0].cnt <= 1)
    return NextResponse.json({ error: 'Não é possível excluir o único usuário' }, { status: 400 });

  await pool.query('DELETE FROM users WHERE id=?', [id]);
  return NextResponse.json({ success: true });
}
