import { useState, type FormEvent } from 'react';
import { nextId, transaction, useQuery } from '../db/db';
import { useUser } from '../lib/auth';
import { parseNum, qty, rp } from '../lib/format';
import { Field, PageHead, Panel, Readonly, StockBadge, useFlash } from '../ui';

type Bahan = {
  id_bahan: string;
  nm_bahan: string;
  satuan: string;
  stok: number;
  stok_min: number;
  harga: number;
  dipakai: number;
};

const blank = { id_bahan: '', nm_bahan: '', satuan: 'kg', stok: '0', stok_min: '0', harga: '' };

export default function Bahan() {
  const user = useUser();
  const canEdit = user.role === 'Pemilik';
  const flash = useFlash();
  const [filter, setFilter] = useState<'semua' | 'kurang'>('semua');
  const [form, setForm] = useState(blank);
  const editing = form.id_bahan !== '';

  const rows = useQuery<Bahan>(
    `SELECT b.*, (SELECT COUNT(*) FROM resep r WHERE r.id_bahan = b.id_bahan) AS dipakai
       FROM bahan b ${filter === 'kurang' ? 'WHERE stok < stok_min' : ''}
      ORDER BY b.id_bahan`,
  );
  const nilai = rows.reduce((s, b) => s + b.stok * b.harga, 0);

  function pick(b: Bahan) {
    flash.clear();
    setForm({
      id_bahan: b.id_bahan,
      nm_bahan: b.nm_bahan,
      satuan: b.satuan,
      stok: String(b.stok).replace('.', ','),
      stok_min: String(b.stok_min).replace('.', ','),
      harga: String(b.harga),
    });
  }

  function save(e: FormEvent) {
    e.preventDefault();
    const stok = parseNum(form.stok);
    const min = parseNum(form.stok_min);
    const harga = parseNum(form.harga, { thousands: true });
    if (!form.nm_bahan.trim()) return flash.error('Nama bahan wajib diisi.');
    if (![stok, min, harga].every((n) => Number.isFinite(n) && n >= 0))
      return flash.error('Stok, stok minimum, dan harga harus berupa angka ≥ 0.');
    try {
      transaction((run) => {
        if (editing) {
          run('UPDATE bahan SET nm_bahan=?, satuan=?, stok=?, stok_min=?, harga=? WHERE id_bahan=?', [
            form.nm_bahan.trim(),
            form.satuan.trim(),
            stok,
            min,
            Math.round(harga),
            form.id_bahan,
          ]);
        } else {
          run('INSERT INTO bahan VALUES (?,?,?,?,?,?)', [
            nextId('bahan', 'id_bahan', 'B', 2),
            form.nm_bahan.trim(),
            form.satuan.trim(),
            stok,
            min,
            Math.round(harga),
          ]);
        }
      });
      flash.ok(editing ? `${form.nm_bahan} diperbarui.` : `${form.nm_bahan} ditambahkan.`);
      setForm(blank);
    } catch (err) {
      flash.error(err);
    }
  }

  function remove() {
    if (!confirm(`Hapus bahan ${form.nm_bahan}?`)) return;
    try {
      transaction((run) => run('DELETE FROM bahan WHERE id_bahan = ?', [form.id_bahan]));
      flash.ok(`${form.nm_bahan} dihapus.`);
      setForm(blank);
    } catch (err) {
      flash.error(err);
    }
  }

  return (
    <>
      <PageHead
        title="Bahan baku"
        desc="Stok bertambah lewat pembelian dan berkurang otomatis saat produksi. Harga mengikuti pembelian terakhir."
      />
      {!canEdit && <Readonly role={user.role} />}
      <div className={canEdit ? 'split' : ''}>
        <Panel
          flush
          title={`${rows.length} bahan · nilai persediaan ${rp(nilai)}`}
          aside={
            <div className="seg" role="group" aria-label="Saring">
              <button className={filter === 'semua' ? 'on' : ''} onClick={() => setFilter('semua')}>
                Semua
              </button>
              <button className={filter === 'kurang' ? 'on' : ''} onClick={() => setFilter('kurang')}>
                Di bawah minimum
              </button>
            </div>
          }
        >
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Kode</th>
                  <th>Nama</th>
                  <th className="r">Stok</th>
                  <th className="r">Min.</th>
                  <th className="r">Harga / satuan</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => (
                  <tr
                    key={b.id_bahan}
                    className={(canEdit ? 'pick' : '') + (form.id_bahan === b.id_bahan ? ' selected' : '')}
                    onClick={canEdit ? () => pick(b) : undefined}
                  >
                    <td className="mono">{b.id_bahan}</td>
                    <td>
                      {b.nm_bahan}
                      <div className="sub">dipakai di {b.dipakai} resep</div>
                    </td>
                    <td className="r num">
                      {qty(b.stok)} <span className="muted">{b.satuan}</span>
                    </td>
                    <td className="r num muted">{qty(b.stok_min)}</td>
                    <td className="r num">{rp(b.harga)}</td>
                    <td>
                      <StockBadge stok={b.stok} min={b.stok_min} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        {canEdit && (
          <Panel title={editing ? `Ubah ${form.id_bahan}` : 'Bahan baru'}>
            <form className="form" onSubmit={save}>
              <Field label="Nama bahan" wide>
                <input value={form.nm_bahan} onChange={(e) => setForm({ ...form, nm_bahan: e.target.value })} />
              </Field>
              <Field label="Satuan">
                <input
                  value={form.satuan}
                  list="satuan-list"
                  onChange={(e) => setForm({ ...form, satuan: e.target.value })}
                />
                <datalist id="satuan-list">
                  <option value="kg" />
                  <option value="gram" />
                  <option value="liter" />
                  <option value="pak" />
                  <option value="butir" />
                </datalist>
              </Field>
              <Field label="Harga / satuan (Rp)">
                <input
                  inputMode="numeric"
                  value={form.harga}
                  onChange={(e) => setForm({ ...form, harga: e.target.value })}
                />
              </Field>
              <Field label="Stok" hint={editing ? 'Koreksi stok opname' : 'Stok awal'}>
                <input inputMode="decimal" value={form.stok} onChange={(e) => setForm({ ...form, stok: e.target.value })} />
              </Field>
              <Field label="Stok minimum">
                <input
                  inputMode="decimal"
                  value={form.stok_min}
                  onChange={(e) => setForm({ ...form, stok_min: e.target.value })}
                />
              </Field>
              {flash.node}
              <div className="form-actions wide">
                <button className="btn primary">{editing ? 'Simpan perubahan' : 'Tambah bahan'}</button>
                {editing && (
                  <>
                    <button type="button" className="btn" onClick={() => setForm(blank)}>
                      Batal
                    </button>
                    <button type="button" className="btn danger push" onClick={remove}>
                      Hapus
                    </button>
                  </>
                )}
              </div>
            </form>
          </Panel>
        )}
      </div>
    </>
  );
}
