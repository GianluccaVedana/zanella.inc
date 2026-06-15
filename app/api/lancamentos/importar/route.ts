import { NextRequest, NextResponse } from 'next/server';
import { read, utils } from 'xlsx';
import { getSession } from '@/lib/auth';
import { getLancamentos, saveLancamentos, Lancamento } from '@/lib/data';
import { randomUUID } from 'crypto';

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

  if (!file) {
    return NextResponse.json({ error: 'Nenhum arquivo enviado' }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const workbook = read(buffer, { type: 'buffer', cellDates: true });
  const sheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows: Record<string, unknown>[] = utils.sheet_to_json(sheet, { defval: '' });

  if (rows.length === 0) {
    return NextResponse.json({ error: 'Planilha vazia ou sem dados' }, { status: 400 });
  }

  const existentes = getLancamentos();
  const inseridos: Lancamento[] = [];
  const erros: { linha: number; erro: string }[] = [];

  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const linha = i + 2; // +2 porque linha 1 é o cabeçalho

    if (!row['descricao'] && !row['planoConta']) {
      erros.push({ linha, erro: 'Linha sem descricao e planoConta — ignorada' });
      continue;
    }

    const formatarData = (v: unknown): string => {
      if (!v) return '';
      if (v instanceof Date) return v.toISOString().split('T')[0];
      return String(v);
    };

    const novo: Lancamento = {
      id: randomUUID(),
      cliente: String(row['cliente'] ?? ''),
      emissao: formatarData(row['emissao']),
      vencimento: formatarData(row['vencimento']),
      parcela: String(row['parcela'] ?? ''),
      baixa: formatarData(row['baixa']),
      descricao: String(row['descricao'] ?? ''),
      observacao: String(row['observacao'] ?? ''),
      planoConta: String(row['planoConta'] ?? ''),
      tipo: String(row['tipo'] ?? ''),
      categoria: String(row['categoria'] ?? ''),
      subcategoria: String(row['subcategoria'] ?? ''),
      centroCusto: String(row['centroCusto'] ?? ''),
      valorParcela: String(row['valorParcela'] ?? ''),
      banco: String(row['banco'] ?? ''),
      obsPgto: String(row['obsPgto'] ?? ''),
      createdAt: new Date().toISOString(),
    };

    inseridos.push(novo);
  }

  saveLancamentos([...existentes, ...inseridos]);

  return NextResponse.json({
    inseridos: inseridos.length,
    erros,
    total: rows.length,
  });
}

export async function GET() {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: 'Não autorizado' }, { status: 401 });

  return NextResponse.json({
    colunas: COLUNAS,
    exemplo: {
      cliente: 'João Silva',
      emissao: '2026-01-15',
      vencimento: '2026-02-15',
      parcela: '1/12',
      baixa: '2026-01-20',
      descricao: 'Pagamento fornecedor',
      observacao: 'NF 1234',
      planoConta: 'CONTABILIDADE',
      tipo: 'DESPESAS',
      categoria: 'DESPESA OPERACIONAL',
      subcategoria: 'DESPESAS FIXAS',
      centroCusto: '',
      valorParcela: 'R$ 1.500,00',
      banco: 'Unicredi',
      obsPgto: 'PIX',
    },
  });
}
