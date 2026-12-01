import { useState, type FormEvent } from 'react';
import { nextId, transaction, useDbVersion, useQuery } from '../db/db';
import { useUser } from '../lib/auth';
import { num, parseNum, qty, rp, tgl, today } from '../lib/format';
import { komponenHpp, totalHpp } from '../lib/hpp';
import { Empty, Field, PageHead, Panel, useFlash } from '../ui';
import { ProductImage } from '../ProductArt';

type Row = { id_prdk: string; tgl: string; jumlah: number; hpp_unit: number; id_prod: string; nm_prod: string; nama: string };

export default function Produksi() {
  useDbVersion();
  const user = useUser();
  const flash = useFlash();
  const produk = useQuery<{ id_prod: string; nm_prod: string; stok: number; n: number }>(
    `SELECT p.id_prod, p.nm_prod, p.stok, (SELECT COUNT(*) FROM resep r WHERE r.id_prod = p.id_prod) AS n
       FROM produk p ORDER BY p.id_prod`,
  );
  const [f, setF] = useState({ tgl: today(), id_prod: '', jumlah: '' });
  const rows = useQuery<Row>(
    `SELECT pr.id_prdk, pr.tgl, pr.jumlah, pr.hpp_unit, pr.id_prod, p.nm_prod, u.nama
       FROM produksi pr JOIN produk p ON p.id_prod = pr.id_prod JOIN pengguna u ON u.id_user = pr.id_user
      ORDER BY pr.tgl DESC, pr.id_prdk DESC`,
  );

  const chosen = produk.find((p) => p.id_prod === f.id_prod);
  const jumlah = parseNum(f.jumlah);
  const validJumlah = Number.isInteger(jumlah) && jumlah > 0;
  const komp = chosen ? komponenHpp(chosen.id_prod) : [];
  const hpp = totalHpp(komp);
  const kurang = validJumlah ? komp.filter((k) => k.takaran * jumlah > k.stok + 1e-9) : [];
  const maks = komp.length ? Math.floor(Math.min(...komp.map((k) => k.stok / k.takaran)) + 1e-9) : 0;

  function save(e: FormEvent) {
    e.preventDefault();
    if (!chosen) return flash.error('Pilih produk.');
    if (!komp.length) return flash.error(`${chosen.nm_prod} belum punya resep.`);
    if (!validJumlah) return flash.error('Jumlah produksi harus bilangan bulat lebih dari 0.');
    if (kurang.length)
      return flash.error('Stok bahan tidak cukup: ' + kurang.map((k) => k.nm_bahan).join(', ') + '.');
    const id = nextId('produksi', 'id_prdk', 'PR', 3);
    try {
      transaction((run) =>
        run('INSERT INTO produksi VALUES (?,?,?,?,?,?)', [id, f.tgl, jumlah, hpp, chosen.id_prod, user.id_user]),
      );
      flash.ok(`${id}: ${qty(jumlah)} pak ${chosen.nm_prod} masuk stok dengan HPP ${rp(hpp)} per pak.`);
      setF({ ...f, jumlah: '' });
    } catch (err) {
      flash.error(err);
    }
  }

  return (
    <>
      <PageHead
        title="Produksi"
        desc="Bahan dipotong dari stok sesuai resep, dan HPP per pak dibekukan pada catatan produksi memakai harga bahan hari ini."
      />
      <div className="split form-left">
        <div className="stack">
          <Panel title="Catat produksi">
            <form className="form" onSubmit={save}>
              <Field label="Tanggal">
                <input type="date" value={f.tgl} onChange={(e) => setF({ ...f, tgl: e.target.value })} />
              </Field>
              <Field label="Jumlah (pak)" hint={chosen && komp.length ? `bahan cukup untuk maks. ${qty(maks)} pak` : undefined}>
                <input inputMode="numeric" value={f.jumlah} onChange={(e) => setF({ ...f, jumlah: e.target.value })} />
              </Field>
              <div className="field wide">
                <span className="field-label">Produk</span>
                <div className="mini-tiles" role="radiogroup" aria-label="Produk">
                  {produk.map((p) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={f.id_prod === p.id_prod}
                      key={p.id_prod}
                      className={'mtile' + (f.id_prod === p.id_prod ? ' on' : '')}
                      disabled={p.n === 0}
                      title={p.n === 0 ? 'Belum ada resep' : undefined}
                      onClick={() => setF({ ...f, id_prod: p.id_prod })}
                    >
                      <ProductImage id={p.id_prod} name={p.nm_prod} />
                      <b>{p.nm_prod}</b>
                      <small>stok {qty(p.stok)}</small>
                    </button>
                  ))}
                </div>
              </div>
              {flash.node}
              <div className="form-actions wide">
                <button className="btn primary" disabled={!chosen || kurang.length > 0}>
                  Simpan produksi
                </button>
              </div>
            </form>
          </Panel>

          {chosen && (
            <Panel title="Kebutuhan bahan" aside={<span className="muted">HPP {rp(hpp)} / pak</span>} flush>
              <table>
                <thead>
                  <tr>
                    <th>Bahan</th>
                    <th className="r">Perlu</th>
                    <th className="r">Tersedia</th>
                    <th className="r">Biaya</th>
                  </tr>
                </thead>
                <tbody>
                  {komp.map((k) => {
                    const perlu = validJumlah ? k.takaran * jumlah : k.takaran;
                    const short = validJumlah && perlu > k.stok + 1e-9;
                    return (
                      <tr key={k.id_bahan} className={short ? 'row-bad' : ''}>
                        <td>{k.nm_bahan}</td>
                        <td className="r num">
                          {qty(perlu)} {k.satuan}
                        </td>
                        <td className={'r num' + (short ? ' bad-text' : ' muted')}>{qty(k.stok)}</td>
                        <td className="r num">{num(perlu * k.harga)}</td>
                      </tr>
                    );
                  })}
                </tbody>
                {validJumlah && (
                  <tfoot>
                    <tr>
                      <td colSpan={3}>Total biaya bahan</td>
                      <td className="r num">{num(hpp * jumlah)}</td>
                    </tr>
                  </tfoot>
                )}
              </table>
              {!validJumlah && <p className="calc">Isi jumlah untuk melihat total kebutuhan. Angka di atas per 1 pak.</p>}
            </Panel>
          )}
        </div>

        <Panel flush title="Riwayat produksi">
          {rows.length === 0 ? (
            <Empty>Belum ada produksi.</Empty>
          ) : (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Kode</th>
                    <th>Tanggal</th>
                    <th>Produk</th>
                    <th className="r">Jumlah</th>
                    <th className="r">HPP / pak</th>
                    <th className="r">Biaya bahan</th>
                    <th>Oleh</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.id_prdk}>
                      <td className="mono">{r.id_prdk}</td>
                      <td className="nowrap">{tgl(r.tgl)}</td>
                      <td>
                        <span className="with-thumb">
                          <ProductImage id={r.id_prod} name={r.nm_prod} className="mini" />
                          {r.nm_prod}
                        </span>
                      </td>
                      <td className="r num">{qty(r.jumlah)}</td>
                      <td className="r num">{num(r.hpp_unit)}</td>
                      <td className="r num">{num(r.jumlah * r.hpp_unit)}</td>
                      <td>{r.nama}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
    </>
  );
}
