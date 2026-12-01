import { useState, type FormEvent } from 'react';
import { nextId, transaction, useQuery } from '../db/db';
import { useUser } from '../lib/auth';
import { bulan, num, parseNum, qty, rp, tgl, today } from '../lib/format';
import { Field, PageHead, Panel, useFlash } from '../ui';

type Row = {
  id_beli: string;
  tgl: string;
  jumlah: number;
  harga: number;
  nm_bahan: string;
  satuan: string;
  nama: string;
};

export default function Pembelian() {
  const user = useUser();
  const flash = useFlash();
  const bahan = useQuery<{ id_bahan: string; nm_bahan: string; satuan: string; harga: number; stok: number; stok_min: number }>(
    'SELECT id_bahan, nm_bahan, satuan, harga, stok, stok_min FROM bahan ORDER BY stok >= stok_min, nm_bahan',
  );
  const [f, setF] = useState({ tgl: today(), id_bahan: '', jumlah: '', harga: '' });
  const [month, setMonth] = useState('');
  const months = useQuery<{ ym: string }>('SELECT DISTINCT SUBSTR(tgl,1,7) AS ym FROM pembelian ORDER BY ym DESC');
  const rows = useQuery<Row>(
    `SELECT pb.id_beli, pb.tgl, pb.jumlah, pb.harga, b.nm_bahan, b.satuan, u.nama
       FROM pembelian pb
       JOIN bahan b ON b.id_bahan = pb.id_bahan
       JOIN pengguna u ON u.id_user = pb.id_user
      WHERE ? = '' OR SUBSTR(pb.tgl,1,7) = ?
      ORDER BY pb.tgl DESC, pb.id_beli DESC`,
    [month, month],
  );
  const chosen = bahan.find((b) => b.id_bahan === f.id_bahan);
  const jumlah = parseNum(f.jumlah);
  const harga = parseNum(f.harga, { thousands: true });
  const subtotal = Number.isFinite(jumlah) && Number.isFinite(harga) ? jumlah * harga : 0;
  const totalBulan = rows.reduce((s, r) => s + r.jumlah * r.harga, 0);

  function choose(id: string) {
    const b = bahan.find((x) => x.id_bahan === id);
    setF({ ...f, id_bahan: id, harga: b ? String(b.harga) : '' });
  }

  function save(e: FormEvent) {
    e.preventDefault();
    if (!chosen) return flash.error('Pilih bahan yang dibeli.');
    if (!Number.isFinite(jumlah) || jumlah <= 0) return flash.error('Jumlah harus lebih dari 0.');
    if (!Number.isFinite(harga) || harga < 0) return flash.error('Harga tidak valid.');
    if (!f.tgl) return flash.error('Tanggal wajib diisi.');
    const id = nextId('pembelian', 'id_beli', 'PB', 3);
    try {
      transaction((run) =>
        run('INSERT INTO pembelian VALUES (?,?,?,?,?,?)', [id, f.tgl, jumlah, Math.round(harga), chosen.id_bahan, user.id_user]),
      );
      const berubah = Math.round(harga) !== chosen.harga;
      flash.ok(
        `${id} tersimpan. Stok ${chosen.nm_bahan} kini ${qty(chosen.stok + jumlah)} ${chosen.satuan}` +
          (berubah ? `, harga diperbarui ${num(chosen.harga)} → ${num(harga)}.` : '.'),
      );
      setF({ tgl: f.tgl, id_bahan: '', jumlah: '', harga: '' });
    } catch (err) {
      flash.error(err);
    }
  }

  return (
    <>
      <PageHead
        title="Pembelian bahan"
        desc="Setiap pembelian menambah stok bahan. Harga per satuan yang dicatat menjadi harga bahan untuk perhitungan HPP berikutnya."
      />
      <div className="split form-left">
        <Panel title="Catat pembelian">
          <form className="form" onSubmit={save}>
            <Field label="Tanggal">
              <input type="date" value={f.tgl} onChange={(e) => setF({ ...f, tgl: e.target.value })} />
            </Field>
            <Field label="Bahan" wide>
              <select value={f.id_bahan} onChange={(e) => choose(e.target.value)}>
                <option value="">Pilih bahan…</option>
                {bahan.map((b) => (
                  <option key={b.id_bahan} value={b.id_bahan}>
                    {b.nm_bahan} — stok {qty(b.stok)} {b.satuan}
                    {b.stok < b.stok_min ? ' (di bawah minimum)' : ''}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={`Jumlah${chosen ? ` (${chosen.satuan})` : ''}`}>
              <input inputMode="decimal" value={f.jumlah} onChange={(e) => setF({ ...f, jumlah: e.target.value })} />
            </Field>
            <Field
              label="Harga / satuan (Rp)"
              hint={chosen && Math.round(harga) !== chosen.harga && Number.isFinite(harga) ? `sebelumnya ${num(chosen.harga)}` : undefined}
            >
              <input inputMode="numeric" value={f.harga} onChange={(e) => setF({ ...f, harga: e.target.value })} />
            </Field>
            <div className="total-line wide">
              <span>Subtotal</span>
              <b>{rp(subtotal)}</b>
            </div>
            {flash.node}
            <div className="form-actions wide">
              <button className="btn primary">Simpan pembelian</button>
            </div>
          </form>
        </Panel>

        <Panel
          flush
          title={`Riwayat · ${rows.length} catatan · ${rp(totalBulan)}`}
          aside={
            <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Bulan">
              <option value="">Semua bulan</option>
              {months.map((m) => (
                <option key={m.ym} value={m.ym}>
                  {bulan(m.ym)}
                </option>
              ))}
            </select>
          }
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Tanggal</th>
                  <th>Bahan</th>
                  <th className="r">Jumlah</th>
                  <th className="r">Harga</th>
                  <th className="r">Subtotal</th>
                  <th>Dicatat</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id_beli}>
                    <td className="mono">{r.id_beli}</td>
                    <td className="nowrap">{tgl(r.tgl)}</td>
                    <td>{r.nm_bahan}</td>
                    <td className="r num">
                      {qty(r.jumlah)} <span className="muted">{r.satuan}</span>
                    </td>
                    <td className="r num">{num(r.harga)}</td>
                    <td className="r num">{num(r.jumlah * r.harga)}</td>
                    <td>{r.nama}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>
    </>
  );
}
