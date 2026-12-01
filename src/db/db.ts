import initSqlJs, { type Database, type SqlValue, type QueryExecResult } from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';
import { useMemo, useSyncExternalStore } from 'react';
import schemaSql from './schema.sql?raw';
import seedSql from './seed.sql?raw';
import triggerSql from './triggers.sql?raw';

const STORAGE_KEY = 'ff-hpp:db:v2'; // v2: data contoh + 4 produk tambahan

let db: Database | null = null;
let version = 0;
const listeners = new Set<() => void>();

type Params = SqlValue[];
export type Row = Record<string, SqlValue>;

function conn(): Database {
  if (!db) throw new Error('Basis data belum siap');
  return db;
}

function toBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(s);
}

function fromBase64(b64: string): Uint8Array {
  const s = atob(b64);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

function loadSaved(): Uint8Array | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? fromBase64(raw) : null;
  } catch {
    return null;
  }
}

function persist() {
  const d = conn();
  const bytes = d.export();
  // export() menutup statement terbuka dan mengembalikan PRAGMA ke default.
  d.exec('PRAGMA foreign_keys = ON');
  try {
    localStorage.setItem(STORAGE_KEY, toBase64(bytes));
  } catch {
    // Penyimpanan penuh atau diblokir: data tetap berjalan di memori sesi ini.
  }
}

function notify() {
  version++;
  listeners.forEach((l) => l());
}

function freshDatabase(SQL: Awaited<ReturnType<typeof initSqlJs>>): Database {
  const d = new SQL.Database();
  d.exec(schemaSql);
  d.exec(seedSql);
  d.exec(triggerSql);
  return d;
}

let SQLModule: Awaited<ReturnType<typeof initSqlJs>> | null = null;

export async function openDatabase(): Promise<void> {
  SQLModule = await initSqlJs({ locateFile: () => wasmUrl });
  const saved = loadSaved();
  if (saved) {
    try {
      db = new SQLModule.Database(saved);
      db.exec('SELECT 1 FROM detail LIMIT 1');
    } catch {
      db = freshDatabase(SQLModule);
    }
  } else {
    db = freshDatabase(SQLModule);
  }
  db.exec('PRAGMA foreign_keys = ON');
  persist();
}

export function resetDatabase() {
  if (!SQLModule) return;
  conn().close();
  db = freshDatabase(SQLModule);
  db.exec('PRAGMA foreign_keys = ON');
  persist();
  notify();
}

export function all<T = Row>(sql: string, params: Params = []): T[] {
  const st = conn().prepare(sql);
  try {
    st.bind(params);
    const rows: Row[] = [];
    while (st.step()) rows.push(st.getAsObject());
    return rows as T[];
  } finally {
    st.free();
  }
}

export function one<T = Row>(sql: string, params: Params = []): T | undefined {
  return all<T>(sql, params)[0];
}

/** Menjalankan beberapa perintah tulis sebagai satu transaksi atomik. */
export function transaction(fn: (run: (sql: string, params?: Params) => void) => void) {
  const d = conn();
  d.exec('BEGIN');
  try {
    fn((sql, params = []) => d.run(sql, params));
    d.exec('COMMIT');
  } catch (e) {
    d.exec('ROLLBACK');
    throw translateError(e);
  }
  persist();
  notify();
}

/** Menjalankan SQL bebas lalu membatalkan semua efeknya (untuk konsol baca). */
export function execReadOnly(sql: string): QueryExecResult[] {
  const d = conn();
  d.exec('SAVEPOINT konsol');
  try {
    return d.exec(sql);
  } finally {
    d.exec('ROLLBACK TO konsol');
    d.exec('RELEASE konsol');
  }
}

export function translateError(e: unknown): Error {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.includes('FOREIGN KEY constraint failed'))
    return new Error('Data ini masih dipakai di tabel lain, sehingga tidak bisa dihapus atau diubah.');
  if (msg.includes('UNIQUE constraint failed: bahan.nm_bahan')) return new Error('Nama bahan sudah terdaftar.');
  if (msg.includes('UNIQUE constraint failed: produk.nm_prod')) return new Error('Nama produk sudah terdaftar.');
  if (msg.includes('UNIQUE constraint failed: pengguna.username')) return new Error('Username sudah dipakai.');
  if (msg.includes('UNIQUE constraint failed: resep')) return new Error('Bahan ini sudah ada di resep.');
  if (msg.includes('CHECK constraint failed: stok >= 0'))
    return new Error('Stok bahan tidak mencukupi untuk transaksi ini.');
  return new Error(msg);
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useDbVersion() {
  return useSyncExternalStore(subscribe, () => version);
}

export function useQuery<T = Row>(sql: string, params: Params = []): T[] {
  const v = useDbVersion();
  const key = JSON.stringify(params);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => all<T>(sql, params), [v, sql, key]);
}

/** Kode berikutnya untuk tabel, mis. nextId('bahan','id_bahan','B',2) -> "B10". */
export function nextId(table: string, col: string, prefix: string, width: number): string {
  const r = one<{ n: number | null }>(
    `SELECT MAX(CAST(SUBSTR(${col}, ${prefix.length + 1}) AS INTEGER)) AS n FROM ${table} WHERE ${col} LIKE ?`,
    [prefix + '%'],
  );
  const n = (r?.n ?? 0) + 1;
  return prefix + String(n).padStart(width, '0');
}
