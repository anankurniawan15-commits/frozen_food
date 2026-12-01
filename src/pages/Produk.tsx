import { useState, type FormEvent } from 'react';
import { nextId, one, transaction, useDbVersion, useQuery } from '../db/db';
import { useUser } from '../lib/auth';
import { num, parseNum, pct, pct2, qty, rp } from '../lib/format';
import { HPP_PRODUK_SQL, komponenHpp, totalHpp, type HppProduk } from '../lib/hpp';
import { Empty, Field, PageHead, Panel, Readonly, useFlash } from '../ui';
import { Icon } from '../icons';
import { ProductImage } from '../ProductArt';
import { removeFoto, saveFoto, useFoto } from '../lib/foto';

const blank = { id_prod: '', nm_prod: '', hrg_jual: '', stok: '0' };

export default function Produk() {
  const user = useUser();
  const canEdit = user.role === 'Pemilik';
  const rows = useQuery<HppProduk>(HPP_PRODUK_SQL);
  const [sel, setSel] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const current = creating ? null : rows.find((r) => r.id_prod === sel) ?? rows[0] ?? null;

  return (
    <>
      <PageHead
        title="Produk & resep"
        desc="Resep menentukan takaran bahan per pak. HPP dihitung ulang setiap kali resep atau harga bahan berubah."
        actions={
          canEdit && (
            <button className="btn primary" onClick={() => setCreating(true)}>
              <Icon name="plus" size={16} /> Produk baru
            </button>
          )
        }
      />
      {!canEdit && <Readonly role={user.role} />}
      <div className="pgrid">
        {rows.map((p) => {
          const m = p.hrg_jual ? ((p.hrg_jual - p.hpp) / p.hrg_jual) * 100 : 0;
          const on = !creating && current?.id_prod === p.id_prod;
          return (
            <button
              key={p.id_prod}
              className={'pcard' + (on ? ' on' : '')}
              onClick={() => {
                setCreating(false);
                setSel(p.id_prod);
              }}
              aria-pressed={on}
            >
              <ProductImage id={p.id_prod} name={p.nm_prod} />
              <span className="pcard-stock">{qty(p.stok)} pak</span>
              <span className="pcard-body">
                <span className="pcard-name">{p.nm_prod}</span>
                <span className="pcard-price">{rp(p.hrg_jual)}</span>
                <span className="pcard-meta">
                  <span>HPP {p.n_bahan ? num(p.hpp) : '—'}</span>
                  {p.n_bahan > 0 && <span className={'margin ' + (m < 15 ? 'low' : m < 35 ? 'mid' : 'high')}>{pct(m)}</span>}
                </span>
              </span>
            </button>
          );
        })}
        {canEdit && (
          <button className={'pcard add' + (creating ? ' on' : '')} onClick={() => setCreating(true)}>
            <span className="add-icon">
              <Icon name="plus" size={26} />
            </span>
            <span>Tambah produk</span>
          </button>
        )}
      </div>
      <div className="detail-wrap">
        {creating ? (
          <ProdukForm
            key="new"
            onDone={(id) => {
              setCreating(false);
              if (id) setSel(id);
            }}
          />
        ) : current ? (
          <Detail key={current.id_prod} p={current} canEdit={canEdit} onDeleted={() => setSel(null)} />
        ) : (
          <Panel>
            <Empty>Belum ada produk.</Empty>
          </Panel>
        )}
      </div>
    </>
  );
}

function ProdukForm({
  initial,
  onDone,
  onDelete,
}: {
  initial?: HppProduk;
  onDone: (id?: string) => void;
  onDelete?: () => void;
}) {
  const flash = useFlash();
  const [f, setF] = useState(
    initial
      ? { id_prod: initial.id_prod, nm_prod: initial.nm_prod, hrg_jual: String(initial.hrg_jual), stok: String(initial.stok) }
      : blank,
  );

  function save(e: FormEvent) {
    e.preventDefault();
    const harga = parseNum(f.hrg_jual, { thousands: true });
    const stok = parseNum(f.stok);
    if (!f.nm_prod.trim()) return flash.error('Nama produk wajib diisi.');
    if (!Number.isFinite(harga) || harga < 0) return flash.error('Harga jual tidak valid.');
    if (!Number.isInteger(stok) || stok < 0) return flash.error('Stok harus bilangan bulat ≥ 0.');
    try {
      let id = f.id_prod;
      transaction((run) => {
        if (id) {
          run('UPDATE produk SET nm_prod=?, hrg_jual=?, stok=? WHERE id_prod=?', [f.nm_prod.trim(), Math.round(harga), stok, id]);
        } else {
          id = nextId('produk', 'id_prod', 'P', 2);
          run('INSERT INTO produk VALUES (?,?,?,?)', [id, f.nm_prod.trim(), Math.round(harga), stok]);
        }
      });
      onDone(id);
    } catch (err) {
      flash.error(err);
    }
  }

  return (
    <Panel title={initial ? `Ubah ${initial.id_prod}` : 'Produk baru'}>
      <form className="form" onSubmit={save}>
        <Field label="Nama produk" wide>
          <input value={f.nm_prod} onChange={(e) => setF({ ...f, nm_prod: e.target.value })} autoFocus />
        </Field>
        <Field label="Harga jual / pak (Rp)">
          <input inputMode="numeric" value={f.hrg_jual} onChange={(e) => setF({ ...f, hrg_jual: e.target.value })} />
        </Field>
        <Field label="Stok (pak)" hint={initial ? 'Koreksi stok opname' : 'Biasanya 0; stok bertambah lewat produksi'}>
          <input inputMode="numeric" value={f.stok} onChange={(e) => setF({ ...f, stok: e.target.value })} />
        </Field>
        {flash.node}
        <div className="form-actions wide">
          <button className="btn primary">{initial ? 'Simpan' : 'Tambah produk'}</button>
          <button type="button" className="btn" onClick={() => onDone()}>
            Batal
          </button>
          {onDelete && (
            <button type="button" className="btn danger push" onClick={onDelete}>
              Hapus produk
            </button>
          )}
        </div>
      </form>
    </Panel>
  );
}

function Detail({ p, canEdit, onDeleted }: { p: HppProduk; canEdit: boolean; onDeleted: () => void }) {
  useDbVersion();
  const flash = useFlash();
  const [editing, setEditing] = useState(false);
  const komp = komponenHpp(p.id_prod);
  const hpp = totalHpp(komp);
  const laba = p.hrg_jual - hpp;
  const bahanLain = useQuery<{ id_bahan: string; nm_bahan: string; satuan: string }>(
    `SELECT id_bahan, nm_bahan, satuan FROM bahan
      WHERE id_bahan NOT IN (SELECT id_bahan FROM resep WHERE id_prod = ?) ORDER BY nm_bahan`,
    [p.id_prod],
  );
  const [add, setAdd] = useState({ id_bahan: '', takaran: '' });
  const riwayat = useQuery<{ tgl: string; jumlah: number; hpp_unit: number }>(
    'SELECT tgl, jumlah, hpp_unit FROM produksi WHERE id_prod = ? ORDER BY tgl DESC, id_prdk DESC LIMIT 5',
    [p.id_prod],
  );

  function addBahan(e: FormEvent) {
    e.preventDefault();
    const t = parseNum(add.takaran);
    if (!add.id_bahan) return flash.error('Pilih bahan.');
    if (!Number.isFinite(t) || t <= 0) return flash.error('Takaran harus lebih dari 0.');
    try {
      transaction((run) => run('INSERT INTO resep VALUES (?,?,?)', [p.id_prod, add.id_bahan, t]));
      setAdd({ id_bahan: '', takaran: '' });
      flash.clear();
    } catch (err) {
      flash.error(err);
    }
  }

  function saveTakaran(idBahan: string, val: string) {
    const t = parseNum(val);
    if (!Number.isFinite(t) || t <= 0) return flash.error('Takaran harus lebih dari 0.');
    try {
      transaction((run) => run('UPDATE resep SET takaran=? WHERE id_prod=? AND id_bahan=?', [t, p.id_prod, idBahan]));
      flash.clear();
    } catch (err) {
      flash.error(err);
    }
  }

  function removeBahan(idBahan: string) {
    try {
      transaction((run) => run('DELETE FROM resep WHERE id_prod=? AND id_bahan=?', [p.id_prod, idBahan]));
    } catch (err) {
      flash.error(err);
    }
  }

  function removeProduk() {
    const used = one<{ n: number }>(
      'SELECT (SELECT COUNT(*) FROM produksi WHERE id_prod=?) + (SELECT COUNT(*) FROM detail WHERE id_prod=?) AS n',
      [p.id_prod, p.id_prod],
    );
    if (used && used.n > 0) {
      flash.error(`${p.nm_prod} sudah tercatat di ${used.n} transaksi produksi/penjualan, sehingga tidak bisa dihapus.`);
      return;
    }
    if (!confirm(`Hapus ${p.nm_prod} beserta resepnya?`)) return;
    try {
      transaction((run) => run('DELETE FROM produk WHERE id_prod=?', [p.id_prod]));
      onDeleted();
    } catch (err) {
      flash.error(err);
    }
  }

  if (editing) return <ProdukForm initial={p} onDone={() => setEditing(false)} onDelete={removeProduk} />;

  return (
    <div className="detail-grid">
      <Panel>
        <div className="pdetail">
          <ProductImage id={p.id_prod} name={p.nm_prod} className="hero" />
          <div className="pdetail-head">
            <div>
              <span className="mono muted">{p.id_prod}</span>
              <h2>{p.nm_prod}</h2>
            </div>
            {canEdit && (
              <button className="btn sm" onClick={() => setEditing(true)}>
                Ubah
              </button>
            )}
          </div>
          {canEdit && <FotoControl id={p.id_prod} onError={flash.error} />}
        </div>
        <div className="figures">
          <div>
            <span>Harga jual</span>
            <b>{rp(p.hrg_jual)}</b>
          </div>
          <div>
            <span>HPP / pak</span>
            <b>{komp.length ? rp(hpp) : '—'}</b>
          </div>
          <div>
            <span>Laba kotor / pak</span>
            <b className={laba < 0 ? 'bad-text' : ''}>{komp.length ? rp(laba) : '—'}</b>
          </div>
          <div>
            <span>Stok</span>
            <b>{qty(p.stok)} pak</b>
          </div>
        </div>
      </Panel>

      <Panel title="Bahan Baku" aside={<span className="muted">takaran untuk 1 pak</span>} flush>
        {komp.length === 0 ? (
          <Empty>Belum ada bahan. Produk tanpa resep tidak bisa diproduksi.</Empty>
        ) : (
          <div className="table-scroll">
            <table className="grid-table">
              <thead>
                <tr>
                  <th>Bahan Baku</th>
                  <th>
                    Satuan
                    <small>pembelian = pemakaian</small>
                  </th>
                  <th>Harga</th>
                  <th>Pemakaian</th>
                  <th>Total Harga</th>
                  {canEdit && <th />}
                </tr>
              </thead>
              <tbody>
                {komp.map((k) => (
                  <tr key={k.id_bahan}>
                    <td>
                      {k.nm_bahan}
                      <div className="kode">
                        Kode:
                        <b>{k.id_bahan}</b>
                      </div>
                    </td>
                    <td className="c">{k.satuan}</td>
                    <td className="r num">{num(k.harga)}</td>
                    <td className="r">
                      {canEdit ? (
                        <Pemakaian
                          value={k.takaran}
                          satuan={k.satuan}
                          label={k.nm_bahan}
                          onSave={(v) => saveTakaran(k.id_bahan, v)}
                        />
                      ) : (
                        <span className="num">
                          {qty(k.takaran)} {k.satuan}
                        </span>
                      )}
                    </td>
                    <td className="r num">{num(k.biaya)}</td>
                    {canEdit && (
                      <td className="c">
                        <button className="icon-btn danger" onClick={() => removeBahan(k.id_bahan)} title="Hapus dari resep" aria-label={`Hapus ${k.nm_bahan} dari resep`}>
                          <Icon name="trash" size={16} />
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={4} className="r">Total</td>
                  <td className="r num">{num(hpp)}</td>
                  {canEdit && <td />}
                </tr>
              </tfoot>
            </table>
          </div>
        )}
        {canEdit && (
          <form className="add-row" onSubmit={addBahan}>
            <select value={add.id_bahan} onChange={(e) => setAdd({ ...add, id_bahan: e.target.value })} aria-label="Bahan">
              <option value="">Pilih bahan baku…</option>
              {bahanLain.map((b) => (
                <option key={b.id_bahan} value={b.id_bahan}>
                  {b.nm_bahan} ({b.satuan})
                </option>
              ))}
            </select>
            <input
              inputMode="decimal"
              placeholder="Pemakaian, mis. 0,25"
              value={add.takaran}
              onChange={(e) => setAdd({ ...add, takaran: e.target.value })}
              aria-label="Pemakaian"
            />
            <button className="btn primary sm">Tambah</button>
          </form>
        )}
        <div className="pad-x">{flash.node}</div>
        {komp.length > 0 && (
          <div className="biaya-produksi">
            <span>Biaya Produksi</span>
            <b>{rp(hpp)}</b>
            <small>
              = {komp.map((k) => `(${qty(k.takaran)} × ${num(k.harga)})`).join(' + ')}
            </small>
          </div>
        )}
      </Panel>

      {komp.length > 0 && <HargaJual harga={p.hrg_jual} hpp={hpp} />}

      {riwayat.length > 0 && (
        <Panel title="HPP tercatat pada produksi" flush>
          <table>
            <thead>
              <tr>
                <th>Tanggal</th>
                <th className="r">Jumlah</th>
                <th className="r">HPP / pak</th>
                <th className="r">vs. sekarang</th>
              </tr>
            </thead>
            <tbody>
              {riwayat.map((r, i) => {
                const d = hpp - r.hpp_unit;
                return (
                  <tr key={i}>
                    <td>{r.tgl}</td>
                    <td className="r num">{qty(r.jumlah)}</td>
                    <td className="r num">{num(r.hpp_unit)}</td>
                    <td className={'r num ' + (d > 0 ? 'bad-text' : d < 0 ? 'ok-text' : 'muted')}>
                      {d === 0 ? 'sama' : (d > 0 ? '+' : '−') + num(Math.abs(d))}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      )}
    </div>
  );
}

function FotoControl({ id, onError }: { id: string; onError: (e: unknown) => void }) {
  const foto = useFoto(id);
  const [busy, setBusy] = useState(false);
  return (
    <div className="foto-ctl">
      <label className="btn sm">
        <Icon name="upload" size={15} />
        {busy ? 'Memproses…' : foto ? 'Ganti foto' : 'Unggah foto'}
        <input
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            setBusy(true);
            try {
              await saveFoto(id, f);
            } catch (err) {
              onError(err);
            } finally {
              setBusy(false);
            }
          }}
        />
      </label>
      {foto && (
        <button className="btn ghost sm" onClick={() => removeFoto(id)}>
          Hapus foto unggahan
        </button>
      )}
    </div>
  );
}

/** Kolom Pemakaian: kotak isian dengan satuan di kanan, disimpan saat keluar fokus atau Enter. */
function Pemakaian({ value, satuan, label, onSave }: { value: number; satuan: string; label: string; onSave: (v: string) => void }) {
  const shown = String(value).replace('.', ',');
  const [v, setV] = useState(shown);
  const commit = () => {
    if (v.trim() !== shown) onSave(v);
  };
  return (
    <span className="unit-input">
      <input
        inputMode="decimal"
        value={v}
        onChange={(e) => setV(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') (e.target as HTMLInputElement).blur();
          if (e.key === 'Escape') setV(shown);
        }}
        aria-label={`Pemakaian ${label}`}
      />
      <span>{satuan}</span>
    </span>
  );
}

const KANAL = [
  { nama: 'Toko / Offline', potongan: 0, ket: 'Harga jual di toko' },
  { nama: 'GoFood', potongan: 0.2, ket: 'Simulasi komisi 20%' },
  { nama: 'ShopeeFood', potongan: 0.2, ket: 'Simulasi komisi 20%' },
];

/** Margin per kanal penjualan: harga dikurangi potongan kanal dan HPP. */
function HargaJual({ harga, hpp }: { harga: number; hpp: number }) {
  return (
    <Panel title="Harga Jual">
      <div className="harga-jual">
        {KANAL.map((k) => {
          const bersih = harga * (1 - k.potongan);
          const margin = bersih - hpp;
          const persen = harga ? (margin / harga) * 100 : 0;
          return (
            <div className="hj-row" key={k.nama}>
              <div className="hj-kanal">{k.nama}</div>
              <div className="hj-body">
                <small className="muted">{k.ket}</small>
                <div className="hj-harga">{rp(harga)}</div>
                <div className="hj-margin">
                  Margin: <b>{rp(margin)}</b> <span className={margin < 0 ? 'neg' : 'pct'}>({pct2(persen)})</span>
                </div>
                <div className="hj-pajak">
                  Setelah PPN (11%): <b>{rp(harga * 1.11)}</b>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </Panel>
  );
}
