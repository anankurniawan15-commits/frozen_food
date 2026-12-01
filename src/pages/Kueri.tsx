import { useDbVersion, all } from '../db/db';
import { PageHead, Panel } from '../ui';

type Qbe = { table: string; cols: string[]; row: Record<string, string> };
type Perintah = {
  no: number;
  group: string;
  title: string;
  aljabar: string[];
  kalkulus: string;
  qbe: Qbe[];
  sql: string;
  expected: string[];
};

const T = {
  Bahan: ['id_bahan', 'nm_bahan', 'satuan', 'stok', 'stok_min', 'harga'],
  Produk: ['id_prod', 'nm_prod', 'hrg_jual', 'stok'],
  Resep: ['id_prod', 'id_bahan', 'takaran'],
  Pengguna: ['id_user', 'nama', 'username', 'password', 'role'],
  Penjualan: ['id_jual', 'tgl', 'total', 'id_user'],
  Detail: ['id_jual', 'id_prod', 'jumlah', 'harga'],
};

const PERINTAH: Perintah[] = [
  {
    no: 1,
    group: 'Satu tabel',
    title: 'Bahan baku yang stoknya di bawah stok minimum',
    aljabar: ['π nm_bahan (σ stok < stok_min (Bahan))'],
    kalkulus: 'BX.nm_bahan WHERE BX.stok < BX.stok_min',
    qbe: [{ table: 'Bahan', cols: T.Bahan, row: { nm_bahan: 'P.', stok: '< _M', stok_min: '_M' } }],
    sql: 'SELECT nm_bahan\n  FROM bahan\n WHERE stok < stok_min;',
    expected: ['Tepung Tapioka', 'Telur'],
  },
  {
    no: 2,
    group: 'Satu tabel',
    title: 'Kode, nama, dan harga jual produk dengan harga jual lebih dari 25.000',
    aljabar: ['π id_prod, nm_prod, hrg_jual (σ hrg_jual > 25000 (Produk))'],
    kalkulus: 'PX.id_prod, PX.nm_prod, PX.hrg_jual WHERE PX.hrg_jual > 25000',
    qbe: [{ table: 'Produk', cols: T.Produk, row: { id_prod: 'P.', nm_prod: 'P.', hrg_jual: 'P. > 25000' } }],
    sql: 'SELECT id_prod, nm_prod, hrg_jual\n  FROM produk\n WHERE hrg_jual > 25000;',
    expected: ['P02 · Dimsum Ayam · 30000', 'P04 · Bakso Ayam · 28000'],
  },
  {
    no: 3,
    group: 'Dua tabel',
    title: 'Bahan baku penyusun resep produk P01',
    aljabar: [
      "π nm_bahan (σ Bahan.id_bahan = Resep.id_bahan ∧ Resep.id_prod = 'P01' (Bahan × Resep))",
      "π nm_bahan (σ id_prod = 'P01' (Bahan ⋈ Resep))",
    ],
    kalkulus: "BX.nm_bahan WHERE ∃RX (BX.id_bahan = RX.id_bahan AND RX.id_prod = 'P01')",
    qbe: [
      { table: 'Bahan', cols: T.Bahan, row: { id_bahan: '_B', nm_bahan: 'P.' } },
      { table: 'Resep', cols: T.Resep, row: { id_prod: 'P01', id_bahan: '_B' } },
    ],
    sql: "SELECT b.nm_bahan\n  FROM bahan b\n  JOIN resep r ON r.id_bahan = b.id_bahan\n WHERE r.id_prod = 'P01';",
    expected: ['Daging Ayam', 'Tepung Tapioka', 'Telur'],
  },
  {
    no: 4,
    group: 'Dua tabel',
    title: 'Pengguna yang melayani penjualan pada 5 Oktober 2026',
    aljabar: [
      "π nama (σ Pengguna.id_user = Penjualan.id_user ∧ tgl = '2026-10-05' (Pengguna × Penjualan))",
      "π nama (σ tgl = '2026-10-05' (Pengguna ⋈ Penjualan))",
    ],
    kalkulus: "UX.nama WHERE ∃JX (UX.id_user = JX.id_user AND JX.tgl = '2026-10-05')",
    qbe: [
      { table: 'Pengguna', cols: T.Pengguna, row: { id_user: '_U', nama: 'P.' } },
      { table: 'Penjualan', cols: T.Penjualan, row: { tgl: '2026-10-05', id_user: '_U' } },
    ],
    sql: "SELECT DISTINCT u.nama\n  FROM pengguna u\n  JOIN penjualan j ON j.id_user = u.id_user\n WHERE j.tgl = '2026-10-05';",
    expected: ['Raihan', 'Syahdu'],
  },
  {
    no: 5,
    group: 'Tiga tabel',
    title: 'Produk yang terjual pada 5 Oktober 2026',
    aljabar: [
      "π nm_prod (σ Produk.id_prod = Detail.id_prod ∧ Detail.id_jual = Penjualan.id_jual ∧ tgl = '2026-10-05' (Produk × Detail × Penjualan))",
      "π nm_prod (σ tgl = '2026-10-05' (Produk ⋈ Detail ⋈ Penjualan))",
    ],
    kalkulus:
      "PX.nm_prod WHERE ∃DX (PX.id_prod = DX.id_prod AND ∃JX (DX.id_jual = JX.id_jual AND JX.tgl = '2026-10-05'))",
    qbe: [
      { table: 'Produk', cols: T.Produk, row: { id_prod: '_P', nm_prod: 'P.' } },
      { table: 'Detail', cols: T.Detail, row: { id_jual: '_J', id_prod: '_P' } },
      { table: 'Penjualan', cols: T.Penjualan, row: { id_jual: '_J', tgl: '2026-10-05' } },
    ],
    sql:
      "SELECT DISTINCT p.nm_prod\n  FROM produk p\n  JOIN detail d    ON d.id_prod = p.id_prod\n  JOIN penjualan j ON j.id_jual = d.id_jual\n WHERE j.tgl = '2026-10-05';",
    expected: ['Nugget Ayam', 'Dimsum Ayam', 'Risoles'],
  },
  {
    no: 6,
    group: 'Tiga tabel',
    title: 'Produk yang memakai Bawang Putih dalam resepnya',
    aljabar: [
      "π nm_prod (σ Produk.id_prod = Resep.id_prod ∧ Resep.id_bahan = Bahan.id_bahan ∧ nm_bahan = 'Bawang Putih' (Produk × Resep × Bahan))",
    ],
    kalkulus:
      "PX.nm_prod WHERE ∃RX (PX.id_prod = RX.id_prod AND ∃BX (RX.id_bahan = BX.id_bahan AND BX.nm_bahan = 'Bawang Putih'))",
    qbe: [
      { table: 'Produk', cols: T.Produk, row: { id_prod: '_P', nm_prod: 'P.' } },
      { table: 'Resep', cols: T.Resep, row: { id_prod: '_P', id_bahan: '_B' } },
      { table: 'Bahan', cols: T.Bahan, row: { id_bahan: '_B', nm_bahan: 'Bawang Putih' } },
    ],
    sql:
      "SELECT p.nm_prod\n  FROM produk p\n  JOIN resep r ON r.id_prod = p.id_prod\n  JOIN bahan b ON b.id_bahan = r.id_bahan\n WHERE b.nm_bahan = 'Bawang Putih';",
    expected: ['Dimsum Ayam', 'Bakso Ayam', 'Lumpia Ayam'],
  },
];

function QbeGrid({ q }: { q: Qbe }) {
  return (
    <table className="qbe">
      <thead>
        <tr>
          <th>{q.table}</th>
          {q.cols.map((c) => (
            <th key={c}>{c}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        <tr>
          <td />
          {q.cols.map((c) => (
            <td key={c}>{q.row[c] ?? ''}</td>
          ))}
        </tr>
      </tbody>
    </table>
  );
}

function Result({ p }: { p: Perintah }) {
  useDbVersion();
  let cols: string[] = [];
  let rows: (string | number | null)[][] = [];
  let error = '';
  try {
    const data = all(p.sql);
    cols = data.length ? Object.keys(data[0]) : [];
    rows = data.map((r) => cols.map((c) => r[c] as string | number | null));
  } catch (e) {
    error = e instanceof Error ? e.message : String(e);
  }
  const got = rows.map((r) => r.join(' · ')).sort();
  const same = !error && JSON.stringify(got) === JSON.stringify([...p.expected].sort());

  return (
    <div className="result">
      <div className="result-head">
        <span>Hasil dari basis data saat ini</span>
        <span className={'badge ' + (same ? 'ok' : 'warn')}>
          {same ? 'Sama dengan table view di laporan' : 'Berbeda dari laporan (data sudah berubah)'}
        </span>
      </div>
      {error ? (
        <p className="bad-text">{error}</p>
      ) : rows.length === 0 ? (
        <p className="muted">Tidak ada baris.</p>
      ) : (
        <table className="mini">
          <thead>
            <tr>
              {cols.map((c) => (
                <th key={c}>{c}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={i}>
                {r.map((v, k) => (
                  <td key={k}>{v}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {!same && !error && <p className="muted small">Laporan: {p.expected.join('; ')}</p>}
    </div>
  );
}

export default function Kueri() {
  return (
    <>
      <PageHead
        title="Kueri relasional"
        desc="Enam kebutuhan informasi dari Bab 2.5 laporan, masing-masing dalam aljabar relasional, kalkulus relasional, QBE, dan SQL yang dijalankan langsung ke basis data."
      />
      <nav className="toc">
        {PERINTAH.map((p) => (
          <a key={p.no} href={`#/kueri`} onClick={(e) => {
            e.preventDefault();
            document.getElementById(`perintah-${p.no}`)?.scrollIntoView({ behavior: 'smooth' });
          }}>
            <span className="mono">{p.no}</span> {p.title}
          </a>
        ))}
      </nav>
      {PERINTAH.map((p) => (
        <div id={`perintah-${p.no}`} key={p.no}>
          <Panel
            title={
              <>
                <span className="mono muted">Perintah {p.no}</span> {p.title}
              </>
            }
            aside={<span className="tag">{p.group}</span>}
          >
            <div className="kueri">
              <div className="notation">
                <dl>
                  <dt>Aljabar relasional</dt>
                  {p.aljabar.map((a, i) => (
                    <dd key={i} className="mono">
                      {i > 0 && <span className="muted">natural join: </span>}
                      {a}
                    </dd>
                  ))}
                  <dt>Kalkulus relasional</dt>
                  <dd className="mono">{p.kalkulus}</dd>
                  <dt>Query By Example</dt>
                  <dd>
                    <div className="qbe-wrap">
                      {p.qbe.map((q) => (
                        <QbeGrid key={q.table} q={q} />
                      ))}
                    </div>
                  </dd>
                  <dt>SQL</dt>
                  <dd>
                    <pre className="sql">{p.sql}</pre>
                  </dd>
                </dl>
              </div>
              <Result p={p} />
            </div>
          </Panel>
        </div>
      ))}
    </>
  );
}
