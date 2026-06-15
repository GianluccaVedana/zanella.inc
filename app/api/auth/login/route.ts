import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { createToken } from '@/lib/auth';
import pool from '@/lib/db';

export async function POST(req: NextRequest) {
  const { username, password } = await req.json();

  const [rows] = await pool.query('SELECT * FROM users WHERE username=?', [username]) as [{ id: string; username: string; password: string }[], unknown];
  const user = rows[0];

  if (!user || !(await bcrypt.compare(password, user.password)))
    return NextResponse.json({ error: 'Usuário ou senha inválidos' }, { status: 401 });

  const token = await createToken(user.id, user.username);
  const res = NextResponse.json({ success: true });
  res.cookies.set('session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 8,
    path: '/',
  });
  return res;
}
