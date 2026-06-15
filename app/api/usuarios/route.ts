import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getSession } from '@/lib/auth';
import { getUsers, saveUsers } from '@/lib/data';
import { randomUUID } from 'crypto';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const users = getUsers().map(({ password: _p, ...u }) => u);
  return NextResponse.json(users);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { username, password } = await req.json();
  if (!username || !password) {
    return NextResponse.json({ error: 'Nome e senha são obrigatórios' }, { status: 400 });
  }

  const users = getUsers();
  if (users.find(u => u.username === username)) {
    return NextResponse.json({ error: 'Usuário já existe' }, { status: 409 });
  }

  const hashed = await bcrypt.hash(password, 10);
  const novo = { id: randomUUID(), username, password: hashed };
  users.push(novo);
  saveUsers(users);

  return NextResponse.json({ id: novo.id, username: novo.username }, { status: 201 });
}
