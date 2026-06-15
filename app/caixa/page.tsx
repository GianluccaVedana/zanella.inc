'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Header from '../components/Header';

type Caixa = { id: string; nome: string; tipo: 'BANCO' | 'CAIXA'; saldoInicial: number };
type Lancamento = { banco: string; tipo: string; valorParcela: string };

function parseValor(val: string): number {
  if (!val) return 0;
  const n = parseFloat(val.replace(/[R$\s.]/g, '').replace(',', '.'));
  return isNaN(n) ? 0 : n;
}

function fmtBRL(n: number) {
  return n.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

const emptyForm: { nome: string; tipo: 'BANCO' | 'CAIXA'; saldoInicial: string } = { nome: '', tipo: 'BANCO', saldoInicial: '' };

export default function CaixaPage() {
  const router = useRouter();
  const [caixas, setCaixas] = useState<Caixa[]>([]);
  const [lancamentos, setLancamentos] = useState<Lancamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState<{ nome: string; tipo: 'BANCO' | 'CAIXA'; saldoInicial: string }>(emptyForm);
  const [editando, setEditando] = useState<Caixa | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState<string | null>(null);

  const load = useCallback(async () => {
    const [resCaixas, resLanc] = await Promise.all([
      fetch('/api/caixas'),
      fetch('/api/lancamentos'),
    ]);
    if (resCaixas.status === 401) { router.push('/login'); return; }
    setCaixas(await resCaixas.json());
    setLancamentos(await resLanc.json());
    setLoading(false);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  function calcSaldo(caixa: Caixa) {
    return lancamentos
      .filter(l => l.banco === caixa.nome)
      .reduce((acc, l) => {
        const val = parseValor(l.valorParcela);
        if (l.tipo === 'RECEITAS') return acc + val;
        if (l.tipo === 'DESPESAS') return acc - val;
        return acc;
      }, caixa.saldoInicial);
  }

  function calcEntradas(caixa: Caixa) {
    return lancamentos
      .filter(l => l.banco === caixa.nome && l.tipo === 'RECEITAS')
      .reduce((acc, l) => acc + parseValor(l.valorParcela), 0);
  }

  function calcSaidas(caixa: Caixa) {
    return lancamentos
      .filter(l => l.banco === caixa.nome && l.tipo === 'DESPESAS')
      .reduce((acc, l) => acc + parseValor(l.valorParcela), 0);
  }

  async function handleSalvar() {
    if (!form.nome.trim()) return;
    setSalvando(true);
    const body = {
      nome: form.nome.trim(),
      tipo: form.tipo,
      saldoInicial: parseFloat(form.saldoInicial.replace(/[R$\s.]/g, '').replace(',', '.')) || 0,
    };

    if (editando) {
      await fetch(`/api/caixas/${editando.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      setEditando(null);
    } else {
      await fetch('/api/caixas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
    }
    setForm(emptyForm);
    setSalvando(false);
    load();
  }

  async function handleExcluir(id: string) {
    setExcluindo(id);
    await fetch(`/api/caixas/${id}`, { method: 'DELETE' });
    setExcluindo(null);
    load();
  }

  function iniciarEdicao(c: Caixa) {
    setEditando(c);
    setForm({ nome: c.nome, tipo: c.tipo, saldoInicial: fmtBRL(c.saldoInicial) });
  }

  function handleSaldoInput(raw: string) {
    const digits = raw.replace(/\D/g, '');
    if (!digits) { setForm(f => ({ ...f, saldoInicial: '' })); return; }
    const cents = parseInt(digits, 10);
    const formatted = (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
    setForm(f => ({ ...f, saldoInicial: formatted }));
  }

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Header />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        {/* Formulário */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-base font-bold text-[#00193c] mb-4">
            {editando ? 'Editar Conta / Caixa' : 'Nova Conta / Caixa'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">Nome</label>
              <input
                type="text"
                value={form.nome}
                onChange={e => setForm(f => ({ ...f, nome: e.target.value }))}
                placeholder="Ex: Bradesco Corrente"
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#ff820d]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">Tipo</label>
              <select
                value={form.tipo}
                onChange={e => setForm(f => ({ ...f, tipo: e.target.value as 'BANCO' | 'CAIXA' }))}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#ff820d] bg-white"
              >
                <option value="BANCO">Banco</option>
                <option value="CAIXA">Caixa Físico</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide">Saldo Inicial</label>
              <input
                type="text"
                inputMode="numeric"
                placeholder="R$ 0,00"
                value={form.saldoInicial}
                onChange={e => handleSaldoInput(e.target.value)}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#ff820d]"
              />
            </div>
          </div>
          <div className="flex gap-3 mt-4">
            <button
              onClick={handleSalvar}
              disabled={salvando || !form.nome.trim()}
              className="bg-[#ff820d] hover:bg-[#e5740b] text-white font-semibold px-6 py-2 rounded-lg transition disabled:opacity-50 text-sm"
            >
              {salvando ? 'Salvando...' : editando ? 'Salvar Alterações' : '+ Adicionar'}
            </button>
            {editando && (
              <button
                onClick={() => { setEditando(null); setForm(emptyForm); }}
                className="border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold px-6 py-2 rounded-lg transition text-sm"
              >
                Cancelar
              </button>
            )}
          </div>
        </div>

        {/* Tabela */}
        <div className="bg-white rounded-xl shadow overflow-auto">
          {loading ? (
            <div className="p-12 text-center text-gray-400">Carregando...</div>
          ) : caixas.length === 0 ? (
            <div className="p-12 text-center text-gray-400">Nenhuma conta ou caixa cadastrado.</div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#00193c] text-white text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 text-left font-semibold">Nome</th>
                  <th className="px-4 py-3 text-left font-semibold">Tipo</th>
                  <th className="px-4 py-3 text-right font-semibold">Saldo Inicial</th>
                  <th className="px-4 py-3 text-right font-semibold text-green-300">Entradas</th>
                  <th className="px-4 py-3 text-right font-semibold text-red-300">Saídas</th>
                  <th className="px-4 py-3 text-right font-semibold">Saldo Atual</th>
                  <th className="px-4 py-3 text-left font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody>
                {caixas.map((c, i) => {
                  const saldo = calcSaldo(c);
                  return (
                    <tr key={c.id} className={`border-t border-gray-100 hover:bg-[#eceef5] transition ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                      <td className="px-4 py-3 font-medium text-gray-900">{c.nome}</td>
                      <td className="px-4 py-3">
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${c.tipo === 'BANCO' ? 'bg-[#fff3e6] text-[#ff820d]' : 'bg-amber-100 text-amber-700'}`}>
                          {c.tipo === 'BANCO' ? 'Banco' : 'Caixa Físico'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right text-gray-700">{fmtBRL(c.saldoInicial)}</td>
                      <td className="px-4 py-3 text-right text-green-600 font-medium">+{fmtBRL(calcEntradas(c))}</td>
                      <td className="px-4 py-3 text-right text-red-600 font-medium">-{fmtBRL(calcSaidas(c))}</td>
                      <td className={`px-4 py-3 text-right font-bold ${saldo >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                        {fmtBRL(saldo)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex gap-2">
                          <button
                            onClick={() => iniciarEdicao(c)}
                            className="text-xs bg-yellow-100 hover:bg-yellow-200 text-yellow-800 font-semibold px-3 py-1.5 rounded-lg transition"
                          >
                            Editar
                          </button>
                          <button
                            onClick={() => handleExcluir(c.id)}
                            disabled={excluindo === c.id}
                            className="text-xs bg-red-100 hover:bg-red-200 text-red-700 font-semibold px-3 py-1.5 rounded-lg transition disabled:opacity-50"
                          >
                            {excluindo === c.id ? '...' : 'Excluir'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
