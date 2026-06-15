import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getCaixas, saveCaixas } from '@/lib/data';

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { id } = await params;
  saveCaixas(getCaixas().filter(c => c.id !== id));
  return NextResponse.json({ success: true });
}

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const caixas = getCaixas();
  const idx = caixas.findIndex(c => c.id === id);
  if (idx === -1) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 });

  caixas[idx] = {
    ...caixas[idx],
    nome: body.nome ?? caixas[idx].nome,
    tipo: body.tipo ?? caixas[idx].tipo,
    saldoInicial: body.saldoInicial != null ? parseFloat(body.saldoInicial) : caixas[idx].saldoInicial,
  };
  saveCaixas(caixas);
  return NextResponse.json(caixas[idx]);
}
