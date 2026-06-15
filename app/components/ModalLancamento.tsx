'use client';
import { useState, useEffect } from 'react';
import { Lancamento } from '@/lib/data';

type Props = {
  onClose: () => void;
  onSave: (data: Partial<Lancamento>[]) => void;
  initial?: Lancamento | null;
};

type PlanoConta = { nome: string; tipo: string; categoria: string; subcategoria: string };

type Mode = 'formulario' | 'planilha';

// ─── helpers ───────────────────────────────────────────────
function today() { return new Date().toISOString().split('T')[0]; }

function addMonths(dateStr: string, months: number): string {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const targetMonth = m - 1 + months;
  const year = y + Math.floor(targetMonth / 12);
  const month = ((targetMonth % 12) + 12) % 12;
  const lastDay = new Date(year, month + 1, 0).getDate();
  const day = Math.min(d, lastDay);
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function expandParcelas(row: Partial<Lancamento> & { numParcelas?: number }): Partial<Lancamento>[] {
  const n = row.numParcelas ?? 1;
  if (n <= 1) return [{ ...row }];
  return Array.from({ length: n }, (_, i) => ({
    ...row,
    parcela: `${i + 1}/${n}`,
    vencimento: addMonths(row.vencimento || '', i),
  }));
}

const emptyForm: Partial<Lancamento> = {
  cliente: '', emissao: today(), vencimento: '', parcela: '', baixa: '',
  descricao: '', observacao: '', planoConta: '',
  tipo: '', categoria: '', subcategoria: '',
  centroCusto: '', valorParcela: '', banco: '', obsPgto: '',
};

type SheetRow = Partial<Lancamento> & { _id: string; numParcelas: number };

function newSheetRow(): SheetRow {
  return {
    _id: Math.random().toString(36).slice(2),
    cliente: '', emissao: today(), vencimento: '', numParcelas: 1, parcela: '',
    descricao: '', observacao: '', planoConta: '',
    tipo: '', categoria: '', subcategoria: '',
    centroCusto: '', valorParcela: '', banco: '', obsPgto: '', baixa: '',
  };
}

// ─── component ─────────────────────────────────────────────
export default function ModalLancamento({ onClose, onSave, initial }: Props) {
  const isEditing = !!initial;
  const [mode, setMode] = useState<Mode>('formulario');

  // ── Form mode state ──
  const [form, setForm] = useState<Partial<Lancamento>>({ ...emptyForm });
  const [numParcelas, setNumParcelas] = useState(1);

  // ── Planilha mode state ──
  const [rows, setRows] = useState<SheetRow[]>([newSheetRow()]);

  // ── Shared lookup data ──
  const [planoLista, setPlanoLista] = useState<PlanoConta[]>([]);
  const [centroOpcoes, setCentroOpcoes] = useState<string[]>([]);
  const [bancoOpcoes, setBancoOpcoes] = useState<string[]>([]);

  useEffect(() => {
    setForm(initial ? { ...initial } : { ...emptyForm, emissao: today() });
    setNumParcelas(1);
    setRows([newSheetRow()]);
    setMode('formulario');
  }, [initial]);

  useEffect(() => {
    fetch('/api/plano-contas').then(r => r.json())
      .then((d: PlanoConta[]) => setPlanoLista(d.filter(x => x.nome).sort((a, b) => a.nome.localeCompare(b.nome))));
    fetch('/api/centro-custo').then(r => r.json()).then(setCentroOpcoes);
    fetch('/api/caixas').then(r => r.json())
      .then((d: { nome: string }[]) => setBancoOpcoes(d.map(c => c.nome)));
  }, []);

  // Quando planoLista carrega, preenche tipo/categoria/subcategoria se estiverem vazios
  useEffect(() => {
    if (!planoLista.length) return;
    setForm(f => {
      if (!f.planoConta) return f;
      if (f.tipo && f.categoria && f.subcategoria) return f;
      const p = planoLista.find(x => x.nome === f.planoConta);
      if (!p) return f;
      return { ...f, tipo: p.tipo, categoria: p.categoria, subcategoria: p.subcategoria };
    });
  }, [planoLista]);

  // ── Form helpers ──
  function setField(key: keyof Lancamento, value: string) {
    setForm(f => ({ ...f, [key]: value }));
  }

  function handlePlanoConta(nome: string) {
    const p = planoLista.find(x => x.nome === nome);
    setForm(f => ({ ...f, planoConta: nome, tipo: p?.tipo || '', categoria: p?.categoria || '', subcategoria: p?.subcategoria || '' }));
  }

  function handleCurrency(raw: string) {
    const digits = raw.replace(/\D/g, '');
    if (!digits) { setField('valorParcela', ''); return; }
    setField('valorParcela', (parseInt(digits) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));
  }

  // ── Planilha helpers ──
  function updateRow(id: string, key: keyof SheetRow, value: string | number) {
    setRows(rs => rs.map(r => {
      if (r._id !== id) return r;
      if (key === 'planoConta') {
        const p = planoLista.find(x => x.nome === value);
        return { ...r, planoConta: value as string, tipo: p?.tipo || '', categoria: p?.categoria || '', subcategoria: p?.subcategoria || '' };
      }
      return { ...r, [key]: value };
    }));
  }

  function updateRowCurrency(id: string, raw: string) {
    const digits = raw.replace(/\D/g, '');
    const val = digits ? (parseInt(digits) / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }) : '';
    setRows(rs => rs.map(r => r._id === id ? { ...r, valorParcela: val } : r));
  }

  function addRow() { setRows(rs => [...rs, newSheetRow()]); }
  function removeRow(id: string) { setRows(rs => rs.length > 1 ? rs.filter(r => r._id !== id) : rs); }

  // ── Submit ──
  function handleSubmit(e: { preventDefault(): void }) {
    e.preventDefault();
    if (mode === 'formulario' || isEditing) {
      onSave(expandParcelas({ ...form, numParcelas }));
    } else {
      const all = rows.flatMap(r => expandParcelas(r));
      onSave(all);
    }
  }

  // ── Shared input classes ──
  const inp = 'w-full border border-gray-300 rounded-lg px-3 py-2 text-sm text-black focus:outline-none focus:ring-2 focus:ring-[#ff820d]';
  const inpSm = 'w-full border border-gray-300 rounded px-2 py-1.5 text-xs text-black focus:outline-none focus:ring-1 focus:ring-[#ff820d] bg-white';
  const labelCls = 'block text-xs font-semibold text-gray-600 mb-1 uppercase tracking-wide';

  const field = (label: string, key: keyof Lancamento, type = 'text', required = false) => (
    <div>
      <label className={labelCls}>{label}{required && <span className="text-red-500 ml-0.5">*</span>}</label>
      <input type={type} required={required} value={(form[key] as string) || ''}
        onChange={e => setField(key, e.target.value)} className={inp} />
    </div>
  );

  const totalLancamentos = mode === 'planilha'
    ? rows.reduce((s, r) => s + Math.max(1, r.numParcelas), 0)
    : numParcelas;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className={`bg-white rounded-2xl shadow-2xl w-full max-h-[92vh] overflow-y-auto transition-all ${mode === 'planilha' ? 'max-w-7xl' : 'max-w-2xl'}`}>

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white z-10">
          <h2 className="text-lg font-bold text-[#00193c]">
            {isEditing ? 'Editar Lançamento' : 'Novo Lançamento'}
          </h2>
          <div className="flex items-center gap-3">
            {/* Mode toggle — only for new records */}
            {!isEditing && (
              <div className="flex rounded-lg border border-gray-200 overflow-hidden text-xs font-semibold">
                <button type="button"
                  onClick={() => setMode('formulario')}
                  className={`px-4 py-1.5 transition ${mode === 'formulario' ? 'bg-[#ff820d] text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
                  Formulário
                </button>
                <button type="button"
                  onClick={() => setMode('planilha')}
                  className={`px-4 py-1.5 transition ${mode === 'planilha' ? 'bg-[#ff820d] text-white' : 'text-gray-600 hover:bg-gray-50'}`}>
                  Planilha
                </button>
              </div>
            )}
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">&times;</button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">

          {/* ══════════════ FORMULÁRIO MODE ══════════════ */}
          {(mode === 'formulario' || isEditing) && (
            <>
              <div className="grid grid-cols-2 gap-4">
                {field('Emissão', 'emissao', 'date', true)}
                {field('Vencimento', 'vencimento', 'date', true)}
              </div>

              <div className="grid grid-cols-2 gap-4">
                {!isEditing && (
                  <div>
                    <label className={labelCls}>Nº de Parcelas</label>
                    <input type="number" min={1} max={360} value={numParcelas}
                      onChange={e => setNumParcelas(Math.max(1, parseInt(e.target.value) || 1))}
                      className={inp} />
                  </div>
                )}
                {(isEditing || numParcelas === 1)
                  ? field('Parcela', 'parcela')
                  : (
                    <div>
                      <label className={labelCls}>Parcelas geradas</label>
                      <div className="border border-[#b3d0ea] rounded-lg px-3 py-2 text-sm bg-[#eceef5] text-[#ff820d] font-medium">
                        {numParcelas} lançamentos: 1/{numParcelas} → {numParcelas}/{numParcelas}
                      </div>
                    </div>
                  )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                {field('Cliente', 'cliente')}
                {field('Descrição', 'descricao')}
              </div>
              <div className="grid grid-cols-1 gap-4">
                {field('Observação', 'observacao')}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Plano de Conta</label>
                  <select value={form.planoConta || ''} onChange={e => handlePlanoConta(e.target.value)}
                    className={inp + ' bg-white'}>
                    <option value="">Selecione...</option>
                    {planoLista.map(p => <option key={p.nome} value={p.nome}>{p.nome}</option>)}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Centro de Custo</label>
                  <select value={form.centroCusto || ''} onChange={e => setField('centroCusto', e.target.value)}
                    className={inp + ' bg-white'}>
                    <option value="">Selecione...</option>
                    {centroOpcoes.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                {(['tipo', 'categoria', 'subcategoria'] as const).map(key => (
                  <div key={key}>
                    <label className={labelCls}>{key.charAt(0).toUpperCase() + key.slice(1)}</label>
                    <input type="text" readOnly value={(form[key] as string) || ''}
                      className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-500 bg-gray-50 cursor-not-allowed" />
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Valor Parcela</label>
                  <input type="text" inputMode="numeric" placeholder="R$ 0,00"
                    value={form.valorParcela || ''} onChange={e => handleCurrency(e.target.value)} className={inp} />
                </div>
                <div>
                  <label className={labelCls}>Banco / Caixa</label>
                  <select value={form.banco || ''} onChange={e => setField('banco', e.target.value)}
                    className={inp + ' bg-white'}>
                    <option value="">Selecione...</option>
                    {bancoOpcoes.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                </div>
              </div>

              {field('Baixa', 'baixa', 'date')}
              {field('Obs. Pagamento', 'obsPgto')}
            </>
          )}

          {/* ══════════════ PLANILHA MODE ══════════════ */}
          {mode === 'planilha' && !isEditing && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="bg-[#00193c] text-white uppercase tracking-wide">
                    {['Emissão*','Vencimento*','Nº Parc','Cliente','Descrição','Observação','Plano de Conta','C. Custo','Valor Parcela','Banco/Caixa','Baixa',''].map(h => (
                      <th key={h} className="px-2 py-2 text-left font-semibold whitespace-nowrap border-r border-[#001a3e] last:border-0">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row, i) => (
                    <tr key={row._id} className={i % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                      {/* Emissão */}
                      <td className="px-1 py-1 border-b border-gray-100">
                        <input type="date" value={row.emissao || ''} required
                          onChange={e => updateRow(row._id, 'emissao', e.target.value)} className={inpSm} style={{minWidth:120}} />
                      </td>
                      {/* Vencimento */}
                      <td className="px-1 py-1 border-b border-gray-100">
                        <input type="date" value={row.vencimento || ''} required
                          onChange={e => updateRow(row._id, 'vencimento', e.target.value)} className={inpSm} style={{minWidth:120}} />
                      </td>
                      {/* Nº Parcelas */}
                      <td className="px-1 py-1 border-b border-gray-100">
                        <input type="number" min={1} max={360} value={row.numParcelas}
                          onChange={e => updateRow(row._id, 'numParcelas', Math.max(1, parseInt(e.target.value) || 1))}
                          className={inpSm} style={{minWidth:60}} />
                      </td>
                      {/* Cliente */}
                      <td className="px-1 py-1 border-b border-gray-100">
                        <input type="text" value={row.cliente || ''}
                          onChange={e => updateRow(row._id, 'cliente', e.target.value)} className={inpSm} style={{minWidth:130}} />
                      </td>
                      {/* Descrição */}
                      <td className="px-1 py-1 border-b border-gray-100">
                        <input type="text" value={row.descricao || ''}
                          onChange={e => updateRow(row._id, 'descricao', e.target.value)} className={inpSm} style={{minWidth:130}} />
                      </td>
                      {/* Observação */}
                      <td className="px-1 py-1 border-b border-gray-100">
                        <input type="text" value={row.observacao || ''}
                          onChange={e => updateRow(row._id, 'observacao', e.target.value)} className={inpSm} style={{minWidth:110}} />
                      </td>
                      {/* Plano de Conta */}
                      <td className="px-1 py-1 border-b border-gray-100">
                        <select value={row.planoConta || ''} onChange={e => updateRow(row._id, 'planoConta', e.target.value)}
                          className={inpSm} style={{minWidth:160}}>
                          <option value="">—</option>
                          {planoLista.map(p => <option key={p.nome} value={p.nome}>{p.nome}</option>)}
                        </select>
                      </td>
                      {/* Centro de Custo */}
                      <td className="px-1 py-1 border-b border-gray-100">
                        <select value={row.centroCusto || ''} onChange={e => updateRow(row._id, 'centroCusto', e.target.value)}
                          className={inpSm} style={{minWidth:150}}>
                          <option value="">—</option>
                          {centroOpcoes.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                      </td>
                      {/* Valor Parcela */}
                      <td className="px-1 py-1 border-b border-gray-100">
                        <input type="text" inputMode="numeric" placeholder="R$ 0,00"
                          value={row.valorParcela || ''} onChange={e => updateRowCurrency(row._id, e.target.value)}
                          className={inpSm} style={{minWidth:110}} />
                      </td>
                      {/* Banco/Caixa */}
                      <td className="px-1 py-1 border-b border-gray-100">
                        <select value={row.banco || ''} onChange={e => updateRow(row._id, 'banco', e.target.value)}
                          className={inpSm} style={{minWidth:130}}>
                          <option value="">—</option>
                          {bancoOpcoes.map(b => <option key={b} value={b}>{b}</option>)}
                        </select>
                      </td>
                      {/* Baixa */}
                      <td className="px-1 py-1 border-b border-gray-100">
                        <input type="date" value={row.baixa || ''}
                          onChange={e => updateRow(row._id, 'baixa', e.target.value)} className={inpSm} style={{minWidth:120}} />
                      </td>
                      {/* Delete row */}
                      <td className="px-1 py-1 border-b border-gray-100 text-center">
                        <button type="button" onClick={() => removeRow(row._id)}
                          className="text-red-400 hover:text-red-600 font-bold text-base leading-none px-1">×</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <button type="button" onClick={addRow}
                className="mt-3 text-sm text-[#ff820d] hover:text-[#e5740b] font-semibold flex items-center gap-1 transition">
                + Adicionar linha
              </button>

              <p className="text-xs text-gray-400 mt-1">
                {rows.length} linha{rows.length !== 1 ? 's' : ''} · {totalLancamentos} lançamento{totalLancamentos !== 1 ? 's' : ''} serão criados
              </p>
            </div>
          )}

          {/* ── Actions ── */}
          <div className="flex gap-3 pt-2">
            <button type="submit"
              className="flex-1 bg-[#ff820d] hover:bg-[#e5740b] text-white font-semibold py-2.5 rounded-lg transition">
              {isEditing
                ? 'Salvar Alterações'
                : totalLancamentos > 1
                  ? `Adicionar ${totalLancamentos} Lançamentos`
                  : 'Adicionar'}
            </button>
            <button type="button" onClick={onClose}
              className="flex-1 border border-gray-300 hover:bg-gray-50 text-gray-700 font-semibold py-2.5 rounded-lg transition">
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
