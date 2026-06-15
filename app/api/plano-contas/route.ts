import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const file = path.join(process.cwd(), 'data', 'plano-contas.json');
  const data = JSON.parse(fs.readFileSync(file, 'utf-8'));
  return NextResponse.json(data.planoContas);
}
