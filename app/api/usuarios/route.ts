import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getSession } from '@/lib/auth';
import { randomUUID } from 'crypto';
import pool from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const [rows] = await pool.query('SELECT id, username FROM users ORDER BY username');
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { username, password } = await req.json();
  if (!username || !password)
    return NextResponse.json({ error: 'Nome e senha são obrigatórios' }, { status: 400 });

  const hashed = await bcrypt.hash(password, 10);
  try {
    const id = randomUUID();
    await pool.query('INSERT INTO users (id, username, password) VALUES (?,?,?)', [id, username, hashed]);
    return NextResponse.json({ id, username }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Usuário já existe' }, { status: 409 });
  }
}
