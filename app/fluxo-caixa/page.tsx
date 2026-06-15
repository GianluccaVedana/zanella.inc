'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Header from '../components/Header';
import { Lancamento } from '@/lib/data';

const MONTHS = ['Jan','Fev','Mar','Abr','Mai','Jun','Jul','Ago','Set','Out','Nov','Dez'];

type PlanoConta = { nome: string; tipo: string; categoria: string; subcategoria: string };
type PlanoMap = Record<string, PlanoConta>;

function parseVal(val: string): number {
  if (!val) return 0;
  return parseFloat(val.replace(/[R$\s.]/g, '').replace(',', '.')) || 0;
}

function fmtBRL(n: number): string {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function signedVal(l: Lancamento, planoMap: PlanoMap): number {
  const v = parseVal(l.valorParcela);
  const tipo = l.tipo || planoMap[l.planoConta]?.tipo || '';
  return tipo.toUpperCase().includes('DESPESA') ? -v : v;
}

type FlatRow = {
  id: string;
  level: 0 | 1 | 2;
  label: string;
  values: number[];
  total: number;
  hasChildren: boolean;
};

export default function FluxoCaixaPage() {
  const router = useRouter();
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [planoMap, setPlanoMap] = useState<PlanoMap>({});
  const [loading, setLoading] = useState(true);
  const [anoSel, setAnoSel] = useState('');
  const [centroSel, setCentroSel] = useState('');
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    const res = await fetch('/api/lancamentos');
    if (res.status === 401) { router.push('/login'); return; }
    setLancamentos(await res.json());
    setLoading(false);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    fetch('/api/plano-contas').then(r => r.json()).then((d: PlanoConta[]) => {
      const map: PlanoMap = {};
      d.forEach(p => { if (p.nome) map[p.nome] = p; });
      setPlanoMap(map);
    });
  }, []);

  // Only BAIXADO (has baixa date)
  const baixados = lancamentos.filter(l => !!l.baixa);

  // Available years from baixa dates
  const anos = [...new Set(baixados.map(l => l.baixa.slice(0, 4)))].sort().reverse();
  const centros = [...new Set(baixados.map(l => l.centroCusto).filter(Boolean))].sort();

  // Default to most recent year
  useEffect(() => {
    if (anos.length && !anoSel) setAnoSel(anos[0]);
  }, [anos, anoSel]);

  // Apply filters
  const filtered = baixados.filter(l => {
    if (anoSel && !l.baixa.startsWith(anoSel)) return false;
    if (centroSel && l.centroCusto !== centroSel) return false;
    return true;
  });

  // Build pivot: categoria → subcategoria → planoConta → month[12]
  const pivot = new Map<string, {
    values: number[];
    subs: Map<string, {
      values: number[];
      planos: Map<string, number[]>;
    }>;
  }>();

  for (const l of filtered) {
    const monthIdx = parseInt(l.baixa.slice(5, 7)) - 1;
    const val = signedVal(l, planoMap);
    const lookup = planoMap[l.planoConta];
    const cat = l.categoria || lookup?.categoria || '(Sem Categoria)';
    const subcat = l.subcategoria || lookup?.subcategoria || '(Sem Subcategoria)';
    const plano = l.planoConta || '(Sem Plano)';

    if (!pivot.has(cat)) pivot.set(cat, { values: new Array(12).fill(0), subs: new Map() });
    const cNode = pivot.get(cat)!;
    cNode.values[monthIdx] += val;

    if (!cNode.subs.has(subcat)) cNode.subs.set(subcat, { values: new Array(12).fill(0), planos: new Map() });
    const sNode = cNode.subs.get(subcat)!;
    sNode.values[monthIdx] += val;

    if (!sNode.planos.has(plano)) sNode.planos.set(plano, new Array(12).fill(0));
    sNode.planos.get(plano)![monthIdx] += val;
  }

  const CAT_ORDER = ['RECEITA OPERACIONAL', 'DESPESA OPERACIONAL', 'RESULTADO FINANCEIRO', 'RESULTADO NÃO OPERACIONAL'];
  const sortedPivot = [...pivot.entries()].sort(([a], [b]) => {
    const ia = CAT_ORDER.indexOf(a);
    const ib = CAT_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });

  // Flatten pivot into rows
  const rows: FlatRow[] = [];
  for (const [cat, cData] of sortedPivot) {
    const cTotal = cData.values.reduce((a, b) => a + b, 0);
    rows.push({ id: cat, level: 0, label: cat, values: cData.values, total: cTotal, hasChildren: true });

    if (!collapsed.has(cat)) {
      for (const [subcat, sData] of cData.subs) {
        const subId = `${cat}||${subcat}`;
        const sTotal = sData.values.reduce((a, b) => a + b, 0);
        rows.push({ id: subId, level: 1, label: subcat, values: sData.values, total: sTotal, hasChildren: true });

        if (!collapsed.has(subId)) {
          for (const [plano, pVals] of sData.planos) {
            const pTotal = pVals.reduce((a, b) => a + b, 0);
            rows.push({ id: `${subId}||${plano}`, level: 2, label: plano, values: pVals, total: pTotal, hasChildren: false });
          }
        }
      }
    }
  }

  // Grand totals
  const grandMonths = new Array(12).fill(0) as number[];
  for (const [, sData] of pivot) sData.values.forEach((v, i) => { grandMonths[i] += v; });
  const grandTotal = grandMonths.reduce((a, b) => a + b, 0);

  function toggle(id: string) {
    setCollapsed(c => { const n = new Set(c); n.has(id) ? n.delete(id) : n.add(id); return n; });
  }

  function valColor(v: number, bold = false) {
    const base = bold ? 'font-bold' : '';
    if (v > 0) return `${base} text-green-700`;
    if (v < 0) return `${base} text-red-600`;
    return `${base} text-gray-300`;
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Header />

      <main className="flex-1 overflow-auto p-6">
        {/* Filters */}
        <div className="flex flex-wrap gap-3 mb-5 items-center">
          <h1 className="text-lg font-bold text-[#00193c] mr-2">Fluxo de Caixa</h1>

          <select
            value={anoSel}
            onChange={e => setAnoSel(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-black bg-white focus:outline-none focus:ring-2 focus:ring-[#ff820d]"
          >
            <option value="">Todos os anos</option>
            {anos.map(a => <option key={a} value={a}>{a}</option>)}
          </select>

          <select
            value={centroSel}
            onChange={e => setCentroSel(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm text-black bg-white focus:outline-none focus:ring-2 focus:ring-[#ff820d]"
          >
            <option value="">Todos os centros de custo</option>
            {centros.map(c => <option key={c} value={c}>{c}</option>)}
          </select>

          {(centroSel) && (
            <button
              onClick={() => setCentroSel('')}
              className="text-sm bg-red-100 hover:bg-red-200 text-red-700 font-semibold px-3 py-2 rounded-lg transition"
            >
              Limpar filtros
            </button>
          )}

          <span className="ml-auto text-xs bg-green-100 text-green-700 font-semibold px-3 py-1.5 rounded-full">
            Somente BAIXADOS · {filtered.length} lançamento{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-400">Carregando...</div>
        ) : (
          <div className="bg-white rounded-xl shadow overflow-auto">
            <table className="text-xs w-full border-collapse">
              <thead>
                <tr className="bg-[#00193c] text-white">
                  <th className="px-4 py-3 text-left font-semibold sticky left-0 bg-[#00193c] z-10 min-w-64 border-r border-[#001a3e]">
                    Conta
                  </th>
                  {MONTHS.map(m => (
                    <th key={m} className="px-3 py-3 text-right font-semibold whitespace-nowrap min-w-28 border-r border-[#001a3e] last:border-0 uppercase tracking-wide">
                      {m}
                    </th>
                  ))}
                  <th className="px-3 py-3 text-right font-semibold whitespace-nowrap min-w-28 bg-[#001a3e]">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={14} className="px-4 py-16 text-center text-gray-400">
                      Nenhum lançamento baixado encontrado para os filtros selecionados.
                    </td>
                  </tr>
                ) : rows.map(row => {
                  const isCollapsed = collapsed.has(row.id);
                  const indentPx = 12 + row.level * 18;

                  const rowBg =
                    row.level === 0 ? 'bg-[#eceef5] border-t-2 border-[#d9e8f5]' :
                    row.level === 1 ? 'bg-gray-50 border-t border-gray-200' :
                    'bg-white border-t border-gray-100';

                  const labelCls =
                    row.level === 0 ? 'font-bold text-[#00193c] text-xs uppercase tracking-wide' :
                    row.level === 1 ? 'font-semibold text-gray-700' :
                    'text-gray-600';

                  return (
                    <tr key={row.id} className={`hover:brightness-95 transition ${rowBg}`}>
                      <td
                        className={`py-2.5 sticky left-0 z-10 border-r border-gray-200 ${
                          row.level === 0 ? 'bg-[#eceef5]' : row.level === 1 ? 'bg-gray-50' : 'bg-white'
                        }`}
                        style={{ paddingLeft: indentPx, paddingRight: 12 }}
                      >
                        <div className={`flex items-center gap-1.5 ${labelCls}`}>
                          {row.hasChildren ? (
                            <button
                              onClick={() => toggle(row.id)}
                              className="shrink-0 w-4 text-center text-gray-400 hover:text-[#ff820d]"
                            >
                              {isCollapsed ? '▶' : '▼'}
                            </button>
                          ) : (
                            <span className="shrink-0 w-4" />
                          )}
                          <span>{row.label}</span>
                        </div>
                      </td>

                      {row.values.map((v, mi) => (
                        <td key={mi} className={`px-3 py-2.5 text-right whitespace-nowrap border-r border-gray-100 ${valColor(v, row.level === 0)}`}>
                          {v !== 0 ? fmtBRL(v) : <span className="text-gray-200">—</span>}
                        </td>
                      ))}

                      <td className={`px-3 py-2.5 text-right whitespace-nowrap ${valColor(row.total, true)}`}>
                        {row.total !== 0 ? fmtBRL(row.total) : <span className="text-gray-200">—</span>}
                      </td>
                    </tr>
                  );
                })}

                {/* Grand total */}
                <tr className="bg-[#00193c] text-white border-t-2 border-[#ff820d]">
                  <td className="px-4 py-3 font-bold text-sm uppercase tracking-wide sticky left-0 bg-[#00193c] z-10 border-r border-[#ff820d]">
                    Total Geral
                  </td>
                  {grandMonths.map((v, mi) => (
                    <td key={mi} className={`px-3 py-3 text-right font-bold whitespace-nowrap border-r border-[#001a3e] ${v > 0 ? 'text-green-300' : v < 0 ? 'text-red-300' : 'text-[#ff820d]'}`}>
                      {v !== 0 ? fmtBRL(v) : '—'}
                    </td>
                  ))}
                  <td className={`px-3 py-3 text-right font-bold whitespace-nowrap ${grandTotal > 0 ? 'text-green-300' : grandTotal < 0 ? 'text-red-300' : 'text-[#ff820d]'}`}>
                    {grandTotal !== 0 ? fmtBRL(grandTotal) : '—'}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
}
