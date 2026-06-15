import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { getLancamentos, saveLancamentos, Lancamento } from '@/lib/data';
import { randomUUID } from 'crypto';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  return NextResponse.json(getLancamentos());
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const body = await req.json();
  const lancamentos = getLancamentos();

  const novo: Lancamento = {
    id: randomUUID(),
    cliente: body.cliente || '',
    emissao: body.emissao || '',
    vencimento: body.vencimento || '',
    parcela: body.parcela || '',
    baixa: body.baixa || '',
    descricao: body.descricao || '',
    observacao: body.observacao || '',
    planoConta: body.planoConta || '',
    tipo: body.tipo || '',
    categoria: body.categoria || '',
    subcategoria: body.subcategoria || '',
    centroCusto: body.centroCusto || '',
    valorParcela: body.valorParcela || '',
    banco: body.banco || '',
    obsPgto: body.obsPgto || '',
    createdAt: new Date().toISOString(),
  };

  lancamentos.push(novo);
  saveLancamentos(lancamentos);

  return NextResponse.json(novo, { status: 201 });
}
