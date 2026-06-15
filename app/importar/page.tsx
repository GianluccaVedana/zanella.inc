'use client';
import { useRef, useState } from 'react';

type Resultado = {
  inseridos: number;
  total: number;
  erros: { linha: number; erro: string }[];
};

const COLUNAS = [
  { campo: 'cliente',            exemplo: 'João Silva',          obrigatorio: false },
  { campo: 'emissao',            exemplo: '2026-01-15',          obrigatorio: false },
  { campo: 'vencimento',         exemplo: '2026-02-15',          obrigatorio: false },
  { campo: 'parcela',            exemplo: '1/12',                obrigatorio: false },
  { campo: 'baixa',              exemplo: '2026-01-20',          obrigatorio: false },
  { campo: 'descricao',          exemplo: 'Pagamento fornecedor', obrigatorio: true  },
  { campo: 'observacao',         exemplo: 'NF 1234',             obrigatorio: false },
  { campo: 'planoConta',         exemplo: 'CONTABILIDADE',       obrigatorio: true  },
  { campo: 'tipo',               exemplo: 'DESPESAS',            obrigatorio: false },
  { campo: 'categoria',          exemplo: 'DESPESA OPERACIONAL', obrigatorio: false },
  { campo: 'subcategoria',       exemplo: 'DESPESAS FIXAS',      obrigatorio: false },
  { campo: 'centroCusto', exemplo: 'CARTÓRIO',            obrigatorio: false },
  { campo: 'valorParcela',       exemplo: 'R$ 1.500,00',         obrigatorio: false },
  { campo: 'banco',              exemplo: 'Unicredi',            obrigatorio: false },
  { campo: 'obsPgto',            exemplo: 'PIX',                 obrigatorio: false },
];

export default function ImportarPage() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [carregando, setCarregando] = useState(false);
  const [resultado, setResultado] = useState<Resultado | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  function handleArquivo(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setArquivo(f);
    setResultado(null);
    setErro(null);
  }

  async function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (!arquivo) return;

    setCarregando(true);
    setErro(null);
    setResultado(null);

    const form = new FormData();
    form.append('file', arquivo);

    try {
      const res = await fetch('/api/lancamentos/importar', { method: 'POST', body: form });
      const data = await res.json();

      if (!res.ok) {
        setErro(data.error ?? 'Erro ao importar');
      } else {
        setResultado(data);
      }
    } catch {
      setErro('Falha na comunicação com o servidor');
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold text-gray-800 mb-1">Importação em Massa</h1>
      <p className="text-gray-500 mb-8 text-sm">
        Envie uma planilha <strong>.xlsx</strong> ou <strong>.csv</strong> com os lançamentos para importar.
        A primeira linha deve conter os nomes das colunas exatamente como listado abaixo.
      </p>

      {/* Estrutura esperada */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm mb-8 overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 bg-gray-50">
          <h2 className="font-semibold text-gray-700 text-sm">Estrutura da Planilha</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-gray-500 uppercase text-xs tracking-wider">
                <th className="px-4 py-3 text-left font-medium">Nome da Coluna</th>
                <th className="px-4 py-3 text-left font-medium">Exemplo</th>
                <th className="px-4 py-3 text-left font-medium">Obrigatório</th>
              </tr>
            </thead>
            <tbody>
              {COLUNAS.map((col, i) => (
                <tr key={col.campo} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}>
                  <td className="px-4 py-2.5 font-mono text-[#00193c] font-medium">{col.campo}</td>
                  <td className="px-4 py-2.5 text-gray-500">{col.exemplo}</td>
                  <td className="px-4 py-2.5">
                    {col.obrigatorio ? (
                      <span className="text-xs bg-red-100 text-red-600 font-medium px-2 py-0.5 rounded-full">Sim</span>
                    ) : (
                      <span className="text-xs bg-gray-100 text-gray-400 px-2 py-0.5 rounded-full">Não</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="px-6 py-3 border-t border-gray-100 bg-gray-50 text-xs text-gray-400">
          Datas devem estar no formato <strong>AAAA-MM-DD</strong> (ex: 2026-01-15). Linhas sem <strong>descricao</strong> e <strong>planoConta</strong> serão ignoradas.
        </div>
      </div>

      {/* Upload */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Arquivo (.xlsx ou .csv)</label>
            <div
              onClick={() => inputRef.current?.click()}
              className="border-2 border-dashed border-gray-300 rounded-lg px-6 py-8 text-center cursor-pointer hover:border-[#ff820d] hover:bg-orange-50 transition"
            >
              <svg className="w-10 h-10 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" strokeWidth={1.5} viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 13h6m-3-3v6m-9 1V7a2 2 0 012-2h6l2 2h6a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z" />
              </svg>
              {arquivo ? (
                <p className="text-sm font-medium text-[#00193c]">{arquivo.name}</p>
              ) : (
                <p className="text-sm text-gray-400">Clique para selecionar ou arraste o arquivo aqui</p>
              )}
              <input
                ref={inputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={handleArquivo}
                className="hidden"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!arquivo || carregando}
            className="self-start bg-[#ff820d] hover:bg-[#e5730c] disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-6 py-2.5 rounded-lg transition text-sm"
          >
            {carregando ? 'Importando...' : 'Importar Planilha'}
          </button>
        </form>

        {/* Erro */}
        {erro && (
          <div className="mt-5 flex items-start gap-3 bg-red-50 border border-red-200 rounded-lg px-4 py-3">
            <svg className="w-5 h-5 text-red-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p className="text-sm text-red-700">{erro}</p>
          </div>
        )}

        {/* Resultado */}
        {resultado && (
          <div className="mt-5 space-y-3">
            <div className="flex gap-3">
              <div className="flex-1 bg-green-50 border border-green-200 rounded-lg px-4 py-3 text-center">
                <p className="text-2xl font-bold text-green-600">{resultado.inseridos}</p>
                <p className="text-xs text-green-700 mt-0.5">Inseridos com sucesso</p>
              </div>
              <div className="flex-1 bg-gray-50 border border-gray-200 rounded-lg px-4 py-3 text-center">
                <p className="text-2xl font-bold text-gray-600">{resultado.total}</p>
                <p className="text-xs text-gray-500 mt-0.5">Total de linhas</p>
              </div>
              {resultado.erros.length > 0 && (
                <div className="flex-1 bg-yellow-50 border border-yellow-200 rounded-lg px-4 py-3 text-center">
                  <p className="text-2xl font-bold text-yellow-600">{resultado.erros.length}</p>
                  <p className="text-xs text-yellow-700 mt-0.5">Linhas com aviso</p>
                </div>
              )}
            </div>

            {resultado.erros.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg overflow-hidden">
                <p className="text-xs font-semibold text-yellow-800 px-4 py-2 border-b border-yellow-200">Avisos</p>
                <ul className="divide-y divide-yellow-100">
                  {resultado.erros.map((e, i) => (
                    <li key={i} className="px-4 py-2 text-xs text-yellow-800">
                      <strong>Linha {e.linha}:</strong> {e.erro}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
