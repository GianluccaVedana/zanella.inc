import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { randomUUID } from 'crypto';
import pool from '@/lib/db';

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const [rows] = await pool.query('SELECT * FROM lancamentos ORDER BY createdAt DESC');
  return NextResponse.json(rows);
}

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const body = await req.json();
  const id = randomUUID();
  const createdAt = new Date().toISOString();

  await pool.query(
    `INSERT INTO lancamentos
      (id, cliente, emissao, vencimento, parcela, baixa, descricao, observacao,
       planoConta, tipo, categoria, subcategoria, centroCusto, valorParcela, banco, obsPgto, createdAt)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id, body.cliente||'', body.emissao||'', body.vencimento||'', body.parcela||'',
     body.baixa||'', body.descricao||'', body.observacao||'', body.planoConta||'',
     body.tipo||'', body.categoria||'', body.subcategoria||'', body.centroCusto||'',
     body.valorParcela||'', body.banco||'', body.obsPgto||'', createdAt]
  );

  return NextResponse.json({ id, ...body, createdAt }, { status: 201 });
}
