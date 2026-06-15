'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import Header from '../components/Header';

type Usuario = { id: string; username: string };

const emptyForm = { username: '', password: '', confirmPassword: '' };

export default function UsuariosPage() {
  const router = useRouter();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editando, setEditando] = useState<Usuario | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [excluindo, setExcluindo] = useState<string | null>(null);
  const [erro, setErro] = useState('');

  const load = useCallback(async () => {
    const res = await fetch('/api/usuarios');
    if (res.status === 401) { router.push('/login'); return; }
    setUsuarios(await res.json());
    setLoading(false);
  }, [router]);

  useEffect(() => { load(); }, [load]);

  async function handleSalvar() {
    setErro('');
    if (!form.username.trim()) { setErro('Nome de usuário é obrigatório.'); return; }
    if (!editando && !form.password) { setErro('Senha é obrigatória.'); return; }
    if (form.password && form.password !== form.confirmPassword) {
      setErro('As senhas não coincidem.'); return;
    }

    setSalvando(true);
    const body: Record<string, string> = { username: form.username.trim() };
    if (form.password) body.password = form.password;

    const res = editando
      ? await fetch(`/api/usuarios/${editando.id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      : await fetch('/api/usuarios', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

    if (!res.ok) {
      const data = await res.json();
      setErro(data.error || 'Erro ao salvar.');
      setSalvando(false);
      return;
    }

    setForm(emptyForm);
    setEditando(null);
    setSalvando(false);
    load();
  }

  async function handleExcluir(id: string) {
    if (!confirm('Tem certeza que deseja excluir este usuário?')) return;
    setExcluindo(id);
    const res = await fetch(`/api/usuarios/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json();
      alert(data.error || 'Erro ao excluir.');
    }
    setExcluindo(null);
    load();
  }

  function iniciarEdicao(u: Usuario) {
    setEditando(u);
    setForm({ username: u.username, password: '', confirmPassword: '' });
    setErro('');
  }

  function cancelar() {
    setEditando(null);
    setForm(emptyForm);
    setErro('');
  }

  const inputCls = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#ff820d]';
  const labelCls = 'block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide';

  return (
    <div className="flex min-h-screen bg-gray-100">
      <Header />

      <main className="flex-1 overflow-auto p-6 space-y-6">
        {/* Formulário */}
        <div className="bg-white rounded-xl shadow p-6">
          <h2 className="text-base font-bold text-[#00193c] mb-4">
            {editando ? `Editar Usuário — ${editando.username}` : 'Novo Usuário'}
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>Nome de Usuário</label>
              <input
                type="text"
                value={form.username}
                onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                placeholder="Ex: joao.silva"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>
                {editando ? 'Nova Senha (deixe vazio para manter)' : 'Senha'}
              </label>
              <input
                type="password"
                value={form.password}
                onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                placeholder="••••••••"
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>Confirmar Senha</label>
              <input
                type="password"
                value={form.confirmPassword}
                onChange={e => setForm(f => ({ ...f, confirmPassword: e.target.value }))}
                placeholder="••••••••"
                className={inputCls}
              />
            </div>
          </div>

          {erro && (
            <p className="mt-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
              {erro}
            </p>
          )}

          <div className="flex gap-3 mt-4">
            <button
              onClick={handleSalvar}
              disabled={salvando}
              className="bg-[#ff820d] hover:bg-[#e5740b] text-white font-semibold px-6 py-2 rounded-lg transition disabled:opacity-50 text-sm"
            >
              {salvando ? 'Salvando...' : editando ? 'Salvar Alterações' : '+ Adicionar'}
            </button>
            {editando && (
              <button
                onClick={cancelar}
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
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#00193c] text-white text-xs uppercase tracking-wider">
                  <th className="px-4 py-3 text-left font-semibold w-12">#</th>
                  <th className="px-4 py-3 text-left font-semibold">Usuário</th>
                  <th className="px-4 py-3 text-left font-semibold">Tipo de Acesso</th>
                  <th className="px-4 py-3 text-left font-semibold">Ações</th>
                </tr>
              </thead>
              <tbody>
                {usuarios.length === 0 ? (
                  <tr><td colSpan={4} className="px-4 py-12 text-center text-gray-400">Nenhum usuário cadastrado.</td></tr>
                ) : usuarios.map((u, i) => (
                  <tr key={u.id} className={`border-t border-gray-100 hover:bg-[#eceef5] transition ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                    <td className="px-4 py-3 text-gray-400 text-xs">{i + 1}</td>
                    <td className="px-4 py-3 font-medium text-gray-900">{u.username}</td>
                    <td className="px-4 py-3">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#fff3e6] text-[#ff820d]">
                        Administrador
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex gap-2">
                        <button
                          onClick={() => iniciarEdicao(u)}
                          className="text-xs bg-yellow-100 hover:bg-yellow-200 text-yellow-800 font-semibold px-3 py-1.5 rounded-lg transition"
                        >
                          Editar
                        </button>
                        <button
                          onClick={() => handleExcluir(u.id)}
                          disabled={excluindo === u.id}
                          className="text-xs bg-red-100 hover:bg-red-200 text-red-700 font-semibold px-3 py-1.5 rounded-lg transition disabled:opacity-50"
                        >
                          {excluindo === u.id ? '...' : 'Excluir'}
                        </button>
                      </div>
                    </td>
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
