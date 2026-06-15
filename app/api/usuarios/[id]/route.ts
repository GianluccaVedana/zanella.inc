import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { getSession } from '@/lib/auth';
import { getUsers, saveUsers } from '@/lib/data';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { id } = await params;
  const { username, password } = await req.json();
  const users = getUsers();
  const idx = users.findIndex(u => u.id === id);
  if (idx === -1) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 });

  if (username) users[idx].username = username;
  if (password) users[idx].password = await bcrypt.hash(password, 10);
  saveUsers(users);

  return NextResponse.json({ id: users[idx].id, username: users[idx].username });
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { id } = await params;
  const users = getUsers();
  if (users.length <= 1) {
    return NextResponse.json({ error: 'Não é possível excluir o único usuário' }, { status: 400 });
  }
  saveUsers(users.filter(u => u.id !== id));
  return NextResponse.json({ success: true });
}
