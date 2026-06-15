'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Header from '../components/Header';

type PlanoConta = {
  nome: string;
  tipo: string;
  categoria: string;
  subcategoria: string;
};

const tipoBadge: Record<string, string> = {
  'DESPESAS':        'bg-red-100 text-red-700',
  'RECEITAS':        'bg-green-100 text-green-700',
  'NÃO SENSIBILIZ.': 'bg-gray-100 text-gray-600',
};

export default function PlanoContasPage() {
  const router = useRouter();
  const [dados, setDados] = useState<PlanoConta[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/api/plano-contas')
      .then(res => {
        if (res.status === 401) { router.push('/login'); return null; }
        return res.json();
      })
      .then(data => { if (data) { setDados(data); setLoading(false); } });
  }, [router]);

  const filtered = dados.filter(d =>
    [d.nome, d.tipo, d.categoria, d.subcategoria]
      .some(v => v?.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Header />

      <main className="flex-1 overflow-auto p-6">
        <div className="flex flex-col sm:flex-row gap-3 mb-5 items-start sm:items-center">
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
                </tr>
              </thead>
              <tbody>
                {filtered.map((d, i) => (
                  <tr
                    key={i}
                    className={`border-t border-gray-100 hover:bg-[#eceef5] transition ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}
                  >
                    <td className="px-4 py-3 font-medium text-gray-900">{d.nome || '—'}</td>
                    <td className="px-4 py-3">
                      {d.tipo ? (
                        <span className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold ${tipoBadge[d.tipo] || 'bg-gray-100 text-gray-600'}`}>
                          {d.tipo}
                        </span>
                      ) : '—'}
                    </td>
                    <td className="px-4 py-3 text-gray-700">{d.categoria || '—'}</td>
                    <td className="px-4 py-3 text-gray-700">{d.subcategoria || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  );
}
