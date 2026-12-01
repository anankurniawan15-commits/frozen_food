import { useState, type FormEvent } from 'react';
import type { QueryExecResult } from 'sql.js';
import { execReadOnly, resetDatabase } from '../db/db';
import { useAuth } from '../lib/auth';
import { Notice, PageHead, Panel } from '../ui';
import schemaSql from '../db/schema.sql?raw';
import triggerSql from '../db/triggers.sql?raw';

const CONTOH = [
  {
    label: 'Penjualan per kasir',
    sql: `SELECT u.nama, COUNT(*) AS transaksi, SUM(j.total) AS omzet
  FROM penjualan j JOIN pengguna u ON u.id_user = j.id_user
 GROUP BY u.id_user ORDER BY omzet DESC;`,
  },
  {
    label: 'Bahan paling mahal per resep',
    sql: `SELECT p.nm_prod, b.nm_bahan, r.takaran * b.harga AS biaya
  FROM resep r
  JOIN produk p ON p.id_prod = r.id_prod
  JOIN bahan b ON b.id_bahan = r.id_bahan
 WHERE r.takaran * b.harga = (SELECT MAX(r2.takaran * b2.harga) FROM resep r2
                                JOIN bahan b2 ON b2.id_bahan = r2.id_bahan
                               WHERE r2.id_prod = r.id_prod);`,
  },
  {
    label: 'Produk tak pernah terjual',
    sql: `SELECT id_prod, nm_prod FROM produk
 WHERE id_prod NOT IN (SELECT id_prod FROM detail);`,
  },
];

const BLOCKED = /\b(begin|commit|end|rollback|release|savepoint|attach|detach|vacuum|pragma)\b/i;

export default function Konsol() {
  const { logout } = useAuth();
  const [sql, setSql] = useState(CONTOH[0].sql);
  const [res, setRes] = useState<QueryExecResult[] | null>(null);
  const [err, setErr] = useState('');
  const [ms, setMs] = useState(0);
  const [showSchema, setShowSchema] = useState(false);

  function run(e?: FormEvent) {
    e?.preventDefault();
    setErr('');
    if (BLOCKED.test(sql)) {
      setRes(null);
      setErr('Perintah kontrol transaksi dan PRAGMA tidak diizinkan di konsol.');
      return;
    }
    const t = performance.now();
    try {
      setRes(execReadOnly(sql));
      setMs(performance.now() - t);
    } catch (x) {
      setRes(null);
      setErr(x instanceof Error ? x.message : String(x));
    }
  }

  function reset() {
    if (!confirm('Kembalikan seluruh data ke data contoh laporan? Semua transaksi yang dicatat di peramban ini akan hilang.')) return;
    resetDatabase();
    logout();
  }

  return (
    <>
      <PageHead
        title="Konsol SQL"
        desc="Jalankan kueri SQLite ke basis data. Semua perubahan otomatis dibatalkan setelah kueri selesai, jadi konsol ini aman untuk bereksperimen."
        actions={
          <button className="btn" onClick={() => setShowSchema((s) => !s)}>
            {showSchema ? 'Sembunyikan skema' : 'Lihat skema DDL'}
          </button>
        }
      />
      {showSchema && (
        <Panel title="Skema & trigger">
          <pre className="sql tall">{schemaSql + '\n' + triggerSql}</pre>
        </Panel>
      )}
      <Panel>
        <form onSubmit={run}>
          <div className="chips">
            {CONTOH.map((c) => (
              <button type="button" key={c.label} className="chip" onClick={() => setSql(c.sql)}>
                {c.label}
              </button>
            ))}
          </div>
          <textarea
            className="code"
            value={sql}
            spellCheck={false}
            rows={8}
            onChange={(e) => setSql(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) run();
            }}
            aria-label="Perintah SQL"
          />
          <div className="form-actions">
            <button className="btn primary">Jalankan</button>
            <span className="muted small">Ctrl + Enter</span>
          </div>
        </form>
      </Panel>
      {err && <Notice kind="error">{err}</Notice>}
      {res && (
        <Panel flush title={`${res.length ? res[res.length - 1].values.length : 0} baris`} aside={<span className="muted">{ms.toFixed(1)} ms</span>}>
          {res.length === 0 ? (
            <p className="empty">Perintah berjalan tanpa hasil baris (dan perubahannya sudah dibatalkan).</p>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    {res[res.length - 1].columns.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {res[res.length - 1].values.slice(0, 500).map((r, i) => (
                    <tr key={i}>
                      {r.map((v, k) => (
                        <td key={k} className={typeof v === 'number' ? 'r num' : ''}>
                          {v === null ? <span className="muted">NULL</span> : String(v)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}
      <Panel title="Data contoh">
        <p className="small">
          Data disimpan di peramban ini (localStorage). Mengembalikan data contoh akan menghapus semua pencatatan baru dan
          mengeluarkan Anda dari sesi.
        </p>
        <button className="btn danger" onClick={reset}>
          Kembalikan ke data contoh
        </button>
      </Panel>
    </>
  );
}
