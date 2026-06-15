import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getLancamentos, saveLancamentos } from '@/lib/data';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { id } = await params;
  const body = await req.json();
  const lancamentos = getLancamentos();
  const idx = lancamentos.findIndex(l => l.id === id);
  if (idx === -1) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 });

  lancamentos[idx] = { ...lancamentos[idx], ...body };
  saveLancamentos(lancamentos);

  return NextResponse.json(lancamentos[idx]);
}

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { id } = await params;
  const lancamentos = getLancamentos();
  const filtered = lancamentos.filter(l => l.id !== id);
  saveLancamentos(filtered);

  return NextResponse.json({ success: true });
}
