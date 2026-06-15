import fs from 'fs';
import path from 'path';

const DATA_DIR = path.join(process.cwd(), 'data');

export type Lancamento = {
  id: string;
  cliente: string;
  emissao: string;
  vencimento: string;
  parcela: string;
  baixa: string;
  descricao: string;
  observacao: string;
  planoConta: string;
  tipo: string;
  categoria: string;
  subcategoria: string;
  centroCusto: string;
  valorParcela: string;
  banco: string;
  obsPgto: string;
  createdAt: string;
};

export function getLancamentos(): Lancamento[] {
  const file = path.join(DATA_DIR, 'lancamentos.json');
  const raw = fs.readFileSync(file, 'utf-8');
  return JSON.parse(raw).lancamentos;
}

export function saveLancamentos(lancamentos: Lancamento[]) {
  const file = path.join(DATA_DIR, 'lancamentos.json');
  fs.writeFileSync(file, JSON.stringify({ lancamentos }, null, 2));
}

export type Caixa = {
  id: string;
  nome: string;
  tipo: 'BANCO' | 'CAIXA';
  saldoInicial: number;
  createdAt: string;
};

export function getCaixas(): Caixa[] {
  const file = path.join(DATA_DIR, 'caixas.json');
  if (!fs.existsSync(file)) return [];
  const raw = fs.readFileSync(file, 'utf-8');
  return JSON.parse(raw).caixas;
}

export function saveCaixas(caixas: Caixa[]) {
  const file = path.join(DATA_DIR, 'caixas.json');
  fs.writeFileSync(file, JSON.stringify({ caixas }, null, 2));
}

export type User = { id: string; username: string; password: string };

export function getUsers(): User[] {
  const file = path.join(DATA_DIR, 'users.json');
  const raw = fs.readFileSync(file, 'utf-8');
  return JSON.parse(raw).users;
}

export function saveUsers(users: User[]) {
  const file = path.join(DATA_DIR, 'users.json');
  fs.writeFileSync(file, JSON.stringify({ users }, null, 2));
}
