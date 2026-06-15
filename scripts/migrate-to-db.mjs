/**
 * Migra os dados dos arquivos JSON para o banco MySQL.
 * Execute UMA única vez após configurar o banco:
 *   node scripts/migrate-to-db.mjs
 */

import mysql from 'mysql2/promise';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA = path.join(__dirname, '..', 'data');

const pool = mysql.createPool({
  host:     process.env.DB_HOST     || 'localhost',
  port:     parseInt(process.env.DB_PORT || '3306'),
  user:     process.env.DB_USER     || 'zanella_user',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME     || 'zanella_inc',
  waitForConnections: true,
  connectionLimit: 5,
  multipleStatements: true,
});

async function run() {
  const conn = await pool.getConnection();
  console.log('Conectado ao banco. Criando tabelas...');

  await conn.query(`
    CREATE TABLE IF NOT EXISTS lancamentos (
      id VARCHAR(50) PRIMARY KEY,
      cliente TEXT, emissao VARCHAR(10), vencimento VARCHAR(10),
      parcela VARCHAR(20), baixa VARCHAR(10), descricao TEXT,
      observacao TEXT, planoConta VARCHAR(255), tipo VARCHAR(50),
      categoria VARCHAR(100), subcategoria VARCHAR(100),
      centroCusto VARCHAR(255), valorParcela VARCHAR(50),
      banco VARCHAR(255), obsPgto TEXT, createdAt VARCHAR(30)
    ) CHARACTER SET utf8mb4;

    CREATE TABLE IF NOT EXISTS plano_contas (
      nome VARCHAR(255) PRIMARY KEY,
      tipo VARCHAR(50), categoria VARCHAR(100), subcategoria VARCHAR(100)
    ) CHARACTER SET utf8mb4;

    CREATE TABLE IF NOT EXISTS centro_custo (
      nome VARCHAR(255) PRIMARY KEY
    ) CHARACTER SET utf8mb4;

    CREATE TABLE IF NOT EXISTS caixas (
      id VARCHAR(50) PRIMARY KEY,
      nome VARCHAR(255), tipo VARCHAR(10),
      saldoInicial DECIMAL(15,2), createdAt VARCHAR(30)
    ) CHARACTER SET utf8mb4;

    CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(50) PRIMARY KEY,
      username VARCHAR(100) UNIQUE NOT NULL,
      password TEXT NOT NULL
    ) CHARACTER SET utf8mb4;
  `);
  console.log('Tabelas criadas.');

  // ── Plano de Contas ──────────────────────────────────────
  const plano = JSON.parse(fs.readFileSync(path.join(DATA, 'plano-contas.json'), 'utf-8'));
  let pc = 0;
  for (const p of plano.planoContas) {
    await conn.query(
      'INSERT IGNORE INTO plano_contas (nome, tipo, categoria, subcategoria) VALUES (?,?,?,?)',
      [p.nome, p.tipo||'', p.categoria||'', p.subcategoria||'']
    );
    pc++;
  }
  console.log(`Plano de contas: ${pc} registros.`);

  // ── Centro de Custo ──────────────────────────────────────
  const cc = JSON.parse(fs.readFileSync(path.join(DATA, 'centro-custo.json'), 'utf-8'));
  let ccN = 0;
  for (const nome of cc.centroCusto) {
    await conn.query('INSERT IGNORE INTO centro_custo (nome) VALUES (?)', [nome]);
    ccN++;
  }
  console.log(`Centro de custo: ${ccN} registros.`);

  // ── Caixas ───────────────────────────────────────────────
  const caixas = JSON.parse(fs.readFileSync(path.join(DATA, 'caixas.json'), 'utf-8'));
  let cxN = 0;
  for (const c of caixas.caixas) {
    await conn.query(
      'INSERT IGNORE INTO caixas (id, nome, tipo, saldoInicial, createdAt) VALUES (?,?,?,?,?)',
      [c.id, c.nome, c.tipo, c.saldoInicial||0, c.createdAt||'']
    );
    cxN++;
  }
  console.log(`Caixas: ${cxN} registros.`);

  // ── Usuários ─────────────────────────────────────────────
  const usersFile = path.join(DATA, 'users.json');
  if (fs.existsSync(usersFile)) {
    const usersData = JSON.parse(fs.readFileSync(usersFile, 'utf-8'));
    let uN = 0;
    for (const u of (usersData.users || [])) {
      await conn.query(
        'INSERT IGNORE INTO users (id, username, password) VALUES (?,?,?)',
        [u.id, u.username, u.password]
      );
      uN++;
    }
    console.log(`Usuários: ${uN} registros.`);
  }

  // ── Lançamentos ──────────────────────────────────────────
  const lanc = JSON.parse(fs.readFileSync(path.join(DATA, 'lancamentos.json'), 'utf-8'));
  const total = lanc.lancamentos.length;
  console.log(`Lançamentos: ${total} registros. Importando...`);

  const BATCH = 500;
  let inserted = 0;
  for (let i = 0; i < total; i += BATCH) {
    const chunk = lanc.lancamentos.slice(i, i + BATCH);
    for (const l of chunk) {
      await conn.query(
        `INSERT IGNORE INTO lancamentos
          (id, cliente, emissao, vencimento, parcela, baixa, descricao, observacao,
           planoConta, tipo, categoria, subcategoria, centroCusto, valorParcela, banco, obsPgto, createdAt)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
        [l.id, l.cliente||'', l.emissao||'', l.vencimento||'', l.parcela||'',
         l.baixa||'', l.descricao||'', l.observacao||'', l.planoConta||'',
         l.tipo||'', l.categoria||'', l.subcategoria||'', l.centroCusto||'',
         l.valorParcela||'', l.banco||'', l.obsPgto||'', l.createdAt||'']
      );
      inserted++;
    }
    process.stdout.write(`\r  ${inserted}/${total}`);
  }
  console.log(`\nLançamentos inseridos: ${inserted}`);

  conn.release();
  await pool.end();
  console.log('\nMigração concluída com sucesso!');
}

run().catch(err => { console.error('Erro:', err.message); process.exit(1); });
