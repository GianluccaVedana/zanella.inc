'use client';
import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import ModalLancamento from './components/ModalLancamento';
import Header from './components/Header';
import { Lancamento } from '@/lib/data';

function fmt(date: string) {
  if (!date) return '—';
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y}`;
}

function fmtVal(val: string) {
  if (!val) return '—';
  const n = parseFloat(val.replace(/[R$\s.]/g, '').replace(',', '.'));
  if (isNaN(n)) return val;
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function getStatus(l: { baixa: string; vencimento: string }) {
  if (l.baixa) return { label: 'BAIXADO', cls: 'bg-green-100 text-green-700' };
  const hoje = new Date().toISOString().split('T')[0];
  if (l.vencimento && l.vencimento < hoje) return { label: 'VENCIDO', cls: 'bg-red-100 text-red-700' };
  return { label: 'EM ABERTO', cls: 'bg-yellow-100 text-yellow-700' };
}

// ---------- Column Filter ----------
function ColumnFilter({ values, selected, onChange, onClose }: {
  values: string[]; selected: string[];
  onChange: (vals: string[]) => void; onClose: () => void;
}) {
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [onClose]);

  const visible = values.filter(v => v.toLowerCase().includes(search.toLowerCase()));
  const allSelected = selected.length === 0;
  function isChecked(v: string) { return allSelected || selected.includes(v); }
  function toggle(v: string) {
    if (allSelected) { onChange(values.filter(x => x !== v)); }
    else if (selected.includes(v)) {
      const next = selected.filter(x => x !== v);
      onChange(next.length === 0 ? [] : next);
    } else {
      const next = [...selected, v];
      onChange(next.length === values.length ? [] : next);
    }
  }

  return (
    <div ref={ref} className="absolute z-50 top-full left-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-2xl w-64" onClick={e => e.stopPropagation()}>
      <div className="p-3 border-b border-gray-100">
        <input autoFocus type="text" placeholder="Buscar..." value={search} onChange={e => setSearch(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-1.5 text-xs text-black focus:outline-none focus:ring-2 focus:ring-[#ff820d]" />
      </div>
      <div className="px-3 py-2 flex gap-3 border-b border-gray-100">
        <button onClick={() => onChange([])} className="text-xs text-[#ff820d] hover:underline font-medium">Selecionar tudo</button>
        <span className="text-gray-300">|</span>
        <button className="text-xs text-red-500 hover:underline font-medium"
          onClickCapture={e => { e.stopPropagation(); onChange(selected.length > 0 ? [] : values); }}>
          {selected.length > 0 ? 'Limpar filtro' : 'Desmarcar tudo'}
        </button>
      </div>
      <div className="max-h-52 overflow-y-auto p-2 space-y-0.5">
        {visible.length === 0
          ? <p className="text-xs text-gray-400 px-2 py-2">Nenhum resultado</p>
          : visible.map(v => (
            <label key={v} className="flex items-center gap-2 px-2 py-1 hover:bg-gray-50 rounded cursor-pointer">
              <input type="checkbox" checked={isChecked(v)} onChange={() => toggle(v)} className="accent-[#ff820d]" />
              <span className="text-xs text-gray-700 truncate">{v || '(vazio)'}</span>
            </label>
          ))}
      </div>
      <div className="px-3 py-2 border-t border-gray-100 text-right">
        <button onClick={onClose} className="text-xs bg-[#ff820d] hover:bg-[#e5740b] text-white font-semibold px-4 py-1.5 rounded-lg transition">Aplicar</button>
      </div>
    </div>
  );
}

// ---------- Inline Cell Editor ----------
type PlanoConta = { nome: string; tipo: string; categoria: string; subcategoria: string };
type EditType = 'text' | 'date' | 'currency' | 'plano' | 'centro' | 'banco';

function InlineCellEditor({ editType, value, onSave, onCancel, planoLista, centroOpcoes, bancoOpcoes }: {
  editType: EditType;
  value: string;
  onSave: (val: string) => void;
  onCancel: () => void;
  planoLista: PlanoConta[];
  centroOpcoes: string[];
  bancoOpcoes: string[];
}) {
  const [val, setVal] = useState(value);
  const inputRef = useRef<HTMLInputElement | HTMLSelectElement>(null);

  useEffect(() => {
    (inputRef.current as HTMLInputElement | null)?.focus();
    if (editType === 'date' || editType === 'text') {
      (inputRef.current as HTMLInputElement | null)?.select();
    }
  }, [editType]);

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter') { e.preventDefault(); onSave(val); }
    if (e.key === 'Escape') onCancel();
  }

  function handleCurrency(raw: string) {
    const digits = raw.replace(/\D/g, '');
    if (!digits) { setVal(''); return; }
    setVal((parseInt(digits) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
  }

  const cls = 'border border-[#7fb3e0] rounded px-2 py-1 text-xs text-black focus:outline-none focus:ring-2 focus:ring-[#ff820d] bg-white shadow-sm';

  if (editType === 'plano') return (
    <select ref={inputRef as React.Ref<HTMLSelectElement>} value={val} autoFocus
      onChange={e => onSave(e.target.value)} onBlur={() => onSave(val)} onKeyDown={handleKey}
      className={cls} style={{ minWidth: 180 }}>
      <option value="">—</option>
      {planoLista.map(p => <option key={p.nome} value={p.nome}>{p.nome}</option>)}
    </select>
  );

  if (editType === 'centro') return (
    <select ref={inputRef as React.Ref<HTMLSelectElement>} value={val} autoFocus
      onChange={e => onSave(e.target.value)} onBlur={() => onSave(val)} onKeyDown={handleKey}
      className={cls} style={{ minWidth: 160 }}>
      <option value="">—</option>
      {centroOpcoes.map(c => <option key={c} value={c}>{c}</option>)}
    </select>
  );

  if (editType === 'banco') return (
    <select ref={inputRef as React.Ref<HTMLSelectElement>} value={val} autoFocus
      onChange={e => onSave(e.target.value)} onBlur={() => onSave(val)} onKeyDown={handleKey}
      className={cls} style={{ minWidth: 140 }}>
      <option value="">—</option>
      {bancoOpcoes.map(b => <option key={b} value={b}>{b}</option>)}
    </select>
  );

  if (editType === 'currency') return (
    <input ref={inputRef as React.Ref<HTMLInputElement>} type="text" inputMode="numeric"
      value={val} onChange={e => handleCurrency(e.target.value)}
      onBlur={() => onSave(val)} onKeyDown={handleKey}
      className={cls} style={{ minWidth: 110 }} />
  );

  if (editType === 'date') return (
    <input ref={inputRef as React.Ref<HTMLInputElement>} type="date"
      value={val} onChange={e => setVal(e.target.value)}
      onBlur={() => onSave(val)} onKeyDown={handleKey}
      className={cls} style={{ minWidth: 130 }} />
  );

  return (
    <input ref={inputRef as React.Ref<HTMLInputElement>} type="text"
      value={val} onChange={e => setVal(e.target.value)}
      onBlur={() => onSave(val)} onKeyDown={handleKey}
      className={cls} style={{ minWidth: 110 }} />
  );
}

// ---------- Main Page ----------
type Col = {
  label: string;
  render: (l: Lancamento) => React.ReactNode;
  getValue: (l: Lancamento) => string;
  editKey?: keyof Lancamento;
  editType?: EditType;
};

type EditingCell = { id: string; key: keyof Lancamento };

export default function HomePage() {
  const router = useRouter();
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<Lancamento | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [openFilter, setOpenFilter] = useState<string | null>(null);
  const [columnFilters, setColumnFilters] = useState<Record<string, string[]>>({});
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [pagina, setPagina] = useState(1);

  const [planoLista, setPlanoLista] = useState<PlanoConta[]>([]);
  const [centroOpcoes, setCentroOpcoes] = useState<string[]>([]);
  const [bancoOpcoes, setBancoOpcoes] = useState<string[]>([]);

  const load = useCallback(async () => {
    const res = await fetch('/api/lancamentos');
    if (res.status === 401) { router.push('/login'); return; }
    setLancamentos(await res.json());
    setLoading(false);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    fetch('/api/plano-contas').then(r => r.json())
      .then((d: PlanoConta[]) => setPlanoLista(d.filter(x => x.nome).sort((a, b) => a.nome.localeCompare(b.nome))));
    fetch('/api/centro-custo').then(r => r.json()).then(setCentroOpcoes);
    fetch('/api/caixas').then(r => r.json())
      .then((d: { nome: string }[]) => setBancoOpcoes(d.map(c => c.nome)));
  }, []);

  async function handleSave(data: Partial<Lancamento>[]) {
    if (editing) {
      await fetch(`/api/lancamentos/${editing.id}`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data[0]),
      });
    } else {
      for (const lancamento of data) {
        await fetch('/api/lancamentos', {
          method: 'POST', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(lancamento),
        });
      }
    }
    setShowModal(false);
    setEditing(null);
    load();
  }

  async function handleDelete(id: string) {
    if (!confirm('Tem certeza que deseja excluir este lançamento?')) return;
    setDeleting(id);
    await fetch(`/api/lancamentos/${id}`, { method: 'DELETE' });
    setDeleting(null);
    load();
  }

  async function saveCellEdit(id: string, key: keyof Lancamento, value: string) {
    const lancamento = lancamentos.find(l => l.id === id);
    if (!lancamento) { setEditingCell(null); return; }
    const updated = { ...lancamento, [key]: value };
    if (key === 'planoConta') {
      const p = planoLista.find(x => x.nome === value);
      updated.tipo = p?.tipo || '';
      updated.categoria = p?.categoria || '';
      updated.subcategoria = p?.subcategoria || '';
    }
    await fetch(`/api/lancamentos/${id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updated),
    });
    setEditingCell(null);
    load();
  }

  const cols: Col[] = [
    { label: 'Emissão',        render: l => fmt(l.emissao),               getValue: l => fmt(l.emissao),               editKey: 'emissao',           editType: 'date' },
    { label: 'Vencimento',     render: l => fmt(l.vencimento),            getValue: l => fmt(l.vencimento),            editKey: 'vencimento',        editType: 'date' },
    { label: 'Parcela',        render: l => l.parcela || '—',             getValue: l => l.parcela || '',              editKey: 'parcela',           editType: 'text' },
    { label: 'Baixa',          render: l => fmt(l.baixa),                 getValue: l => fmt(l.baixa),                 editKey: 'baixa',             editType: 'date' },
    {
      label: 'Status',
      render: l => { const s = getStatus(l); return <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${s.cls}`}>{s.label}</span>; },
      getValue: l => getStatus(l).label,
    },
    { label: 'Cliente',        render: l => l.cliente || '—',             getValue: l => l.cliente || '',              editKey: 'cliente',           editType: 'text' },
    { label: 'Descrição',      render: l => l.descricao || '—',           getValue: l => l.descricao || '',            editKey: 'descricao',         editType: 'text' },
    { label: 'Observação',     render: l => l.observacao || '—',          getValue: l => l.observacao || '',           editKey: 'observacao',        editType: 'text' },
    { label: 'Plano de Conta', render: l => l.planoConta || '—',          getValue: l => l.planoConta || '',           editKey: 'planoConta',        editType: 'plano' },
    { label: 'Centro de Custo',render: l => l.centroCusto || '—',  getValue: l => l.centroCusto || '',   editKey: 'centroCusto',editType: 'centro' },
    { label: 'Valor Parcela',  render: l => fmtVal(l.valorParcela),       getValue: l => fmtVal(l.valorParcela),       editKey: 'valorParcela',      editType: 'currency' },
    { label: 'Banco',          render: l => l.banco || '—',               getValue: l => l.banco || '',                editKey: 'banco',             editType: 'banco' },
  ];

  const HIDDEN_COLS = new Set(['Descrição', 'Banco']);
  const visibleCols = cols.filter(c => !HIDDEN_COLS.has(c.label));

  const filtered = lancamentos.filter(l => {
    if (search) {
      const hay = [l.cliente, l.descricao, l.banco, l.planoConta, l.centroCusto, l.observacao, l.obsPgto];
      if (!hay.some(v => v?.toLowerCase().includes(search.toLowerCase()))) return false;
    }
    for (const col of cols) {
      const active = columnFilters[col.label];
      if (!active || active.length === 0) continue;
      if (!active.includes(col.getValue(l))) return false;
    }
    return true;
  });

  const STATUS_ORDEM: Record<string, number> = { 'VENCIDO': 0, 'EM ABERTO': 1, 'BAIXADO': 2 };
  const filteredSorted = [...filtered].sort((a, b) =>
    (STATUS_ORDEM[getStatus(a).label] ?? 3) - (STATUS_ORDEM[getStatus(b).label] ?? 3)
  );

  const activeFilterCount = Object.values(columnFilters).filter(v => v && v.length > 0).length;

  const POR_PAGINA = 30;
  const totalPaginas = Math.max(1, Math.ceil(filteredSorted.length / POR_PAGINA));
  const paginaAtual = Math.min(pagina, totalPaginas);
  const paginados = filteredSorted.slice((paginaAtual - 1) * POR_PAGINA, paginaAtual * POR_PAGINA);

  function irPara(p: number) { setPagina(Math.max(1, Math.min(p, totalPaginas))); }
  function resetPagina() { setPagina(1); }

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Header />

      <main className="flex-1 overflow-auto p-6">
        <div className="flex flex-col sm:flex-row gap-3 mb-5 items-start sm:items-center">
          <button
            onClick={() => { setEditing(null); setShowModal(true); }}
            className="bg-[#ff820d] hover:bg-[#e5740b] text-white font-semibold px-5 py-2.5 rounded-lg transition shadow"
          >
            + Novo Lançamento
          </button>
          <input
            type="text"
            placeholder="Buscar por descrição, banco, plano de conta..."
            value={search}
            onChange={e => { setSearch(e.target.value); resetPagina(); }}
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#ff820d] bg-white"
          />
          {activeFilterCount > 0 && (
            <button
              onClick={() => setColumnFilters({})}
              className="text-sm bg-red-100 hover:bg-red-200 text-red-700 font-semibold px-4 py-2 rounded-lg transition whitespace-nowrap"
            >
              Limpar {activeFilterCount} filtro{activeFilterCount > 1 ? 's' : ''}
            </button>
          )}
          <span className="text-sm text-gray-500 whitespace-nowrap">
            {filtered.length} registro{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="bg-white rounded-xl shadow overflow-auto">
          {loading ? (
            <div className="p-12 text-center text-gray-400">Carregando...</div>
          ) : (<>
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#00193c] text-white text-xs uppercase tracking-wider">
                  {visibleCols.map(c => {
                    const isActive = !!(columnFilters[c.label]?.length);
                    const uniqueVals = [...new Set(lancamentos.map(l => c.getValue(l)))].sort();
                    return (
                      <th key={c.label} className="relative px-4 py-3 text-left font-semibold whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <span>{c.label}</span>
                          <button
                            onClick={e => { e.stopPropagation(); setOpenFilter(openFilter === c.label ? null : c.label); }}
                            title="Filtrar"
                            className={`flex items-center justify-center w-5 h-5 rounded transition hover:bg-[#e5740b] ${isActive ? 'text-yellow-300' : 'text-[#7fb3e0] hover:text-white'}`}
                          >
                            {isActive ? '▼' : '⌄'}
                          </button>
                        </div>
                        {openFilter === c.label && (
                          <ColumnFilter
                            values={uniqueVals}
                            selected={columnFilters[c.label] || []}
                            onChange={vals => { setColumnFilters(f => ({ ...f, [c.label]: vals })); resetPagina(); }}
                            onClose={() => setOpenFilter(null)}
                          />
                        )}
                      </th>
                    );
                  })}
                  <th className="px-4 py-3 text-left font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody>
                {paginados.length === 0 ? (
                  <tr>
                    <td colSpan={visibleCols.length + 1} className="px-4 py-12 text-center text-gray-400">
                      Nenhum resultado encontrado.
                    </td>
                  </tr>
                ) : paginados.map((l, i) => (
                  <tr
                    key={l.id}
                    className={`border-t border-gray-100 transition ${
                      getStatus(l).label === 'VENCIDO'
                        ? 'bg-red-100 hover:bg-red-200'
                        : i % 2 === 0 ? 'bg-white hover:bg-[#eceef5]' : 'bg-gray-50 hover:bg-[#eceef5]'
                    }`}
                  >
                    {visibleCols.map(c => {
                      const isActive = editingCell?.id === l.id && editingCell.key === c.editKey && !!c.editKey;
                      return (
                        <td
                          key={c.label}
                          className={`px-4 py-2.5 whitespace-nowrap text-gray-700 ${c.editKey ? 'cursor-cell select-none' : ''}`}
                          title={c.editKey ? 'Duplo clique para editar' : undefined}
                          onDoubleClick={() => {
                            if (!c.editKey || !c.editType) return;
                            setEditingCell({ id: l.id, key: c.editKey });
                            setOpenFilter(null);
                          }}
                        >
                          {isActive && c.editKey && c.editType
                            ? <InlineCellEditor
                                editType={c.editType}
                                value={(l[c.editKey] as string) || ''}
                                onSave={val => saveCellEdit(l.id, c.editKey!, val)}
                                onCancel={() => setEditingCell(null)}
                                planoLista={planoLista}
                                centroOpcoes={centroOpcoes}
                                bancoOpcoes={bancoOpcoes}
                              />
                            : c.render(l)
                          }
                        </td>
                      );
                    })}
                    <td className="px-4 py-2.5 whitespace-nowrap">
                      <div className="flex gap-2">
                        <button
                          onClick={() => { setEditing(l); setShowModal(true); }}
                          className="text-xs bg-yellow-100 hover:bg-yellow-200 text-yellow-800 font-semibold px-3 py-1.5 rounded-lg transition"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleDelete(l.id)}
                          disabled={deleting === l.id}
                          className="text-xs bg-red-100 hover:bg-red-200 text-red-700 font-semibold px-3 py-1.5 rounded-lg transition disabled:opacity-50"
                        >
                          {deleting === l.id ? '...' : 'Excluir'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {totalPaginas > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-gray-100 text-sm">
                <span className="text-gray-500 text-xs">
                  Mostrando {(paginaAtual - 1) * POR_PAGINA + 1}–{Math.min(paginaAtual * POR_PAGINA, filtered.length)} de {filtered.length}
                </span>
                <div className="flex items-center gap-1">
                  <button onClick={() => irPara(1)} disabled={paginaAtual === 1}
                    className="px-2 py-1 rounded text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-medium">«</button>
                  <button onClick={() => irPara(paginaAtual - 1)} disabled={paginaAtual === 1}
                    className="px-2 py-1 rounded text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-medium">‹</button>
                  {Array.from({ length: totalPaginas }, (_, i) => i + 1)
                    .filter(p => p === 1 || p === totalPaginas || Math.abs(p - paginaAtual) <= 2)
                    .reduce<(number | '...')[]>((acc, p, idx, arr) => {
                      if (idx > 0 && (p as number) - (arr[idx - 1] as number) > 1) acc.push('...');
                      acc.push(p);
                      return acc;
                    }, [])
                    .map((p, i) => p === '...'
                      ? <span key={`e${i}`} className="px-2 text-gray-400 text-xs">…</span>
                      : <button key={p} onClick={() => irPara(p as number)}
                          className={`px-2.5 py-1 rounded text-xs font-medium transition ${paginaAtual === p ? 'bg-[#ff820d] text-white' : 'text-gray-600 hover:bg-gray-100'}`}>
                          {p}
                        </button>
                    )}
                  <button onClick={() => irPara(paginaAtual + 1)} disabled={paginaAtual === totalPaginas}
                    className="px-2 py-1 rounded text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-medium">›</button>
                  <button onClick={() => irPara(totalPaginas)} disabled={paginaAtual === totalPaginas}
                    className="px-2 py-1 rounded text-gray-500 hover:bg-gray-100 disabled:opacity-30 disabled:cursor-not-allowed text-xs font-medium">»</button>
                </div>
              </div>
            )}
          </>)}
        </div>
      </main>

      {showModal && (
        <ModalLancamento
          onClose={() => { setShowModal(false); setEditing(null); }}
          onSave={handleSave}
          initial={editing}
        />
      )}
    </div>
  );
}
