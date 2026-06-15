import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import fs from 'fs';
import path from 'path';

const FILE = path.join(process.cwd(), 'data', 'plano-contas.json');

function read() {
  return JSON.parse(fs.readFileSync(FILE, 'utf-8')) as { planoContas: { nome: string; tipo: string; categoria: string; subcategoria: string }[] };
}

function write(data: ReturnType<typeof read>) {
  fs.writeFileSync(FILE, JSON.stringify(data, null, 2), 'utf-8');
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  return NextResponse.json(read().planoContas);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const body = await req.json();
  const data = read();
  if (data.planoContas.some(p => p.nome === body.nome))
    return NextResponse.json({ error: 'Nome já existe' }, { status: 409 });
  data.planoContas.push({ nome: body.nome, tipo: body.tipo || '', categoria: body.categoria || '', subcategoria: body.subcategoria || '' });
  data.planoContas.sort((a, b) => a.nome.localeCompare(b.nome));
  write(data);
  return NextResponse.json({ ok: true });
}

export async function PUT(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { originalNome, nome, tipo, categoria, subcategoria } = await req.json();
  const data = read();
  const idx = data.planoContas.findIndex(p => p.nome === originalNome);
  if (idx === -1) return NextResponse.json({ error: 'Não encontrado' }, { status: 404 });
  data.planoContas[idx] = { nome, tipo, categoria, subcategoria };
  data.planoContas.sort((a, b) => a.nome.localeCompare(b.nome));
  write(data);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const { nome } = await req.json();
  const data = read();
  data.planoContas = data.planoContas.filter(p => p.nome !== nome);
  write(data);
  return NextResponse.json({ ok: true });
}
