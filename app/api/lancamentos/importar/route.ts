import { NextRequest, NextResponse } from 'next/server';
import { read, utils } from 'xlsx';
import { getSession } from '@/lib/auth';
import { randomUUID } from 'crypto';
import pool from '@/lib/db';

const COLUNAS = [
  'cliente', 'emissao', 'vencimento', 'parcela', 'baixa', 'descricao',
  'observacao', 'planoConta', 'tipo', 'categoria', 'subcategoria',
  'centroCusto', 'valorParcela', 'banco', 'obsPgto',
] as const;

export async function POST(req: NextRequest) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  const formData = await req.formData();
  const file = formData.get('file') as File | null;
  if (!file) return NextResponse.json({ error: 'Nenhum arquivo enviado' }, { status: 400 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const workbook = read(buffer, { type: 'buffer', cellDates: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows: Record<string, unknown>[] = utils.sheet_to_json(sheet, { defval: '' });

  if (rows.length === 0) return NextResponse.json({ error: 'Planilha vazia' }, { status: 400 });

  const erros: { linha: number; erro: string }[] = [];
  let inseridos = 0;
  const createdAt = new Date().toISOString();

  const formatarData = (v: unknown): string => {
    if (!v) return '';
    if (v instanceof Date) return v.toISOString().split('T')[0];
    return String(v);
  };

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    if (!row['descricao'] && !row['planoConta']) {
      erros.push({ linha: i + 2, erro: 'Linha sem descricao e planoConta — ignorada' });
      continue;
    }
    await pool.query(
      `INSERT INTO lancamentos
        (id, cliente, emissao, vencimento, parcela, baixa, descricao, observacao,
         planoConta, tipo, categoria, subcategoria, centroCusto, valorParcela, banco, obsPgto, createdAt)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
      [randomUUID(), String(row['cliente']||''), formatarData(row['emissao']),
       formatarData(row['vencimento']), String(row['parcela']||''), formatarData(row['baixa']),
       String(row['descricao']||''), String(row['observacao']||''), String(row['planoConta']||''),
       String(row['tipo']||''), String(row['categoria']||''), String(row['subcategoria']||''),
       String(row['centroCusto']||''), String(row['valorParcela']||''), String(row['banco']||''),
       String(row['obsPgto']||''), createdAt]
    );
    inseridos++;
  }

  return NextResponse.json({ inseridos, erros, total: rows.length });
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });
  return NextResponse.json({
    colunas: COLUNAS,
    exemplo: {
      cliente: 'João Silva', emissao: '2026-01-15', vencimento: '2026-02-15',
      parcela: '1/12', baixa: '2026-01-20', descricao: 'Pagamento fornecedor',
      observacao: 'NF 1234', planoConta: 'CONTABILIDADE', tipo: 'DESPESAS',
      categoria: 'DESPESA OPERACIONAL', subcategoria: 'DESPESAS FIXAS',
      centroCusto: '', valorParcela: 'R$ 1.500,00', banco: 'Unicredi', obsPgto: 'PIX',
    },
  });
}
