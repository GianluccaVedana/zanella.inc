import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getCaixas, saveCaixas, Caixa } from '@/lib/data';
import { randomUUID } from 'crypto';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  return NextResponse.json(getCaixas());
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const body = await req.json();
  const caixas = getCaixas();

  const nova: Caixa = {
    id: randomUUID(),
    nome: body.nome || '',
    tipo: body.tipo || 'BANCO',
    saldoInicial: parseFloat(body.saldoInicial) || 0,
    createdAt: new Date().toISOString(),
  };

  caixas.push(nova);
  saveCaixas(caixas);
  return NextResponse.json(nova, { status: 201 });
}
