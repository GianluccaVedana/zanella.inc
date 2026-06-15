'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Header from '../components/Header';

type PlanoConta = { nome: string; tipo: string; categoria: string; subcategoria: string };

const TIPOS = ['DESPESAS', 'RECEITAS', 'NÃO SENSIBILIZ.', ''];

const tipoBadge: Record<string, string> = {
  'DESPESAS':        'bg-red-100 text-red-700',
  'RECEITAS':        'bg-green-100 text-green-700',
  'NÃO SENSIBILIZ.': 'bg-gray-100 text-gray-600',
};

type EditingCell = { nome: string; field: keyof PlanoConta };

const empty: PlanoConta = { nome: '', tipo: '', categoria: '', subcategoria: '' };

export default function PlanoContasPage() {
  const router = useRouter();
  const [dados, setDados] = useState<PlanoConta[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editingCell, setEditingCell] = useState<EditingCell | null>(null);
  const [editValue, setEditValue] = useState('');
  const [newRow, setNewRow] = useState<PlanoConta | null>(null);
  const [saving, setSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement | HTMLSelectElement>(null);

  async function load() {
    const res = await fetch('/api/plano-contas');
    if (res.status === 401) { router.push('/login'); return; }
    setDados(await res.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  useEffect(() => {
    (inputRef.current as HTMLInputElement | null)?.focus();
  }, [editingCell, newRow]);

  const filtered = dados.filter(d =>
    [d.nome, d.tipo, d.categoria, d.subcategoria]
      .some(v => v?.toLowerCase().includes(search.toLowerCase()))
  );

  function startEdit(nome: string, field: keyof PlanoConta, value: string) {
    setEditingCell({ nome, field });
    setEditValue(value);
  }

  async function saveCell() {
    if (!editingCell) return;
    const original = dados.find(d => d.nome === editingCell.nome);
    if (!original) { setEditingCell(null); return; }
    const updated = { ...original, [editingCell.field]: editValue };
    setSaving(true);
    await fetch('/api/plano-contas', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ originalNome: original.nome, ...updated }),
    });
    setSaving(false);
    setEditingCell(null);
    load();
  }

  function cancelCell() { setEditingCell(null); }

  function handleKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter') { e.preventDefault(); saveCell(); }
    if (e.key === 'Escape') cancelCell();
  }

  async function handleDelete(nome: string) {
    if (!confirm(`Excluir "${nome}"?`)) return;
    await fetch('/api/plano-contas', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome }),
    });
    load();
  }

  async function saveNewRow() {
    if (!newRow?.nome.trim()) return;
    setSaving(true);
    const res = await fetch('/api/plano-contas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newRow),
    });
    setSaving(false);
    if (res.status === 409) { alert('Já existe um registro com esse nome.'); return; }
    setNewRow(null);
    load();
  }

  function newRowKey(e: React.KeyboardEvent) {
    if (e.key === 'Enter') { e.preventDefault(); saveNewRow(); }
    if (e.key === 'Escape') setNewRow(null);
  }

  const inp = 'border border-[#7fb3e0] rounded px-2 py-1 text-xs text-black focus:outline-none focus:ring-2 focus:ring-[#ff820d] bg-white w-full';

  function renderCell(d: PlanoConta, field: keyof PlanoConta) {
    const isEditing = editingCell?.nome === d.nome && editingCell.field === field;

    if (isEditing) {
      if (field === 'tipo') return (
        <select ref={inputRef as React.Ref<HTMLSelectElement>} value={editValue}
          onChange={e => setEditValue(e.target.value)} onBlur={saveCell} onKeyDown={handleKey}
          className={inp} style={{ minWidth: 140 }}>
          {TIPOS.map(t => <option key={t} value={t}>{t || '—'}</option>)}
        </select>
      );
      return (
        <input ref={inputRef as React.Ref<HTMLInputElement>} type="text" value={editValue}
          onChange={e => setEditValue(e.target.value)} onBlur={saveCell} onKeyDown={handleKey}
          className={inp} style={{ minWidth: field === 'nome' ? 200 : 160 }} />
      );
    }

    if (field === 'tipo') return d.tipo
      ? <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${tipoBadge[d.tipo] || 'bg-gray-100 text-gray-600'}`}>{d.tipo}</span>
      : <span className="text-gray-300">—</span>;

    return <span className={d[field] ? 'text-gray-700' : 'text-gray-300'}>{d[field] || '—'}</span>;
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Header />

      <main className="flex-1 overflow-auto p-6">
        <div className="flex flex-col sm:flex-row gap-3 mb-5 items-start sm:items-center">
          <button
            onClick={() => { setNewRow({ ...empty }); setEditingCell(null); }}
            className="bg-[#ff820d] hover:bg-[#e5740b] text-white font-semibold px-5 py-2.5 rounded-lg transition shadow whitespace-nowrap"
          >
            + Novo
          </button>
          <input
            type="text"
            placeholder="Buscar por nome, tipo, categoria..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="flex-1 border border-gray-300 rounded-lg px-4 py-2.5 text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#ff820d] bg-white"
          />
          <span className="text-sm text-gray-500 whitespace-nowrap">
            {filtered.length} registro{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>

        <div className="bg-white rounded-xl shadow overflow-auto">
          {loading ? (
            <div className="p-12 text-center text-gray-400">Carregando...</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#00193c] text-white text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 text-left font-semibold">Nome</th>
                  <th className="px-4 py-3 text-left font-semibold">Tipo</th>
                  <th className="px-4 py-3 text-left font-semibold">Categoria</th>
                  <th className="px-4 py-3 text-left font-semibold">Subcategoria</th>
                  <th className="px-4 py-3 text-left font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody>
                {/* Nova linha */}
                {newRow && (
                  <tr className="bg-[#fff8f0] border-b-2 border-[#ff820d]">
                    <td className="px-4 py-2">
                      <input ref={inputRef as React.Ref<HTMLInputElement>} type="text" placeholder="Nome*"
                        value={newRow.nome} onChange={e => setNewRow(r => ({ ...r!, nome: e.target.value }))}
                        onKeyDown={newRowKey} className={inp} style={{ minWidth: 200 }} />
                    </td>
                    <td className="px-4 py-2">
                      <select value={newRow.tipo} onChange={e => setNewRow(r => ({ ...r!, tipo: e.target.value }))}
                        onKeyDown={newRowKey} className={inp} style={{ minWidth: 140 }}>
                        {TIPOS.map(t => <option key={t} value={t}>{t || '—'}</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-2">
                      <input type="text" placeholder="Categoria" value={newRow.categoria}
                        onChange={e => setNewRow(r => ({ ...r!, categoria: e.target.value }))}
                        onKeyDown={newRowKey} className={inp} style={{ minWidth: 160 }} />
                    </td>
                    <td className="px-4 py-2">
                      <input type="text" placeholder="Subcategoria" value={newRow.subcategoria}
                        onChange={e => setNewRow(r => ({ ...r!, subcategoria: e.target.value }))}
                        onKeyDown={newRowKey} className={inp} style={{ minWidth: 160 }} />
                    </td>
                    <td className="px-4 py-2">
                      <div className="flex gap-2">
                        <button onClick={saveNewRow} disabled={saving || !newRow.nome.trim()}
                          className="text-xs bg-[#ff820d] hover:bg-[#e5740b] text-white font-semibold px-3 py-1.5 rounded-lg transition disabled:opacity-50">
                          {saving ? '...' : 'Salvar'}
                        </button>
                        <button onClick={() => setNewRow(null)}
                          className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold px-3 py-1.5 rounded-lg transition">
                          Cancelar
                        </button>
                      </div>
                    </td>
                  </tr>
                )}

                {filtered.map((d, i) => (
                  <tr
                    key={d.nome}
                    className={`border-t border-gray-100 hover:bg-[#eceef5] transition ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                  >
                    {(['nome', 'tipo', 'categoria', 'subcategoria'] as const).map(field => (
                      <td
                        key={field}
                        className="px-4 py-2.5 cursor-cell"
                        title="Duplo clique para editar"
                        onDoubleClick={() => startEdit(d.nome, field, d[field])}
                      >
                        {renderCell(d, field)}
                      </td>
                    ))}
                    <td className="px-4 py-2.5">
                      <button
                        onClick={() => handleDelete(d.nome)}
                        className="text-xs bg-red-100 hover:bg-red-200 text-red-700 font-semibold px-3 py-1.5 rounded-lg transition"
                      >
                        Excluir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <p className="text-xs text-gray-400 mt-3">Duplo clique em qualquer célula para editar · Enter para salvar · Esc para cancelar</p>
      </main>
    </div>
  );
}
