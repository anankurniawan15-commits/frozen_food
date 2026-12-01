import { useState } from 'react';
import { useQuery } from '../db/db';
import { bulan, num, pct, qty, rp } from '../lib/format';
import { HPP_PRODUK_SQL, HPP_TERJUAL_SQL, type HppProduk } from '../lib/hpp';
import { Empty, Field, PageHead, Panel } from '../ui';
import { ProductImage } from '../ProductArt';

type PerProduk = { id_prod: string; nm_prod: string; pak: number; omzet: number; hpp: number };
type PerBulan = { ym: string; omzet: number; hpp: number; beli: number; produksi: number };

export default function Laporan() {
  const range = useQuery<{ a: string | null; b: string | null }>('SELECT MIN(tgl) AS a, MAX(tgl) AS b FROM penjualan')[0];
  const [from, setFrom] = useState(range?.a ?? '');
  const [to, setTo] = useState(range?.b ?? '');

  const hppRows = useQuery<HppProduk & { hpp_terakhir: number | null }>(
    `SELECT x.*, (SELECT hpp_unit FROM produksi pr WHERE pr.id_prod = x.id_prod
                   ORDER BY pr.tgl DESC, pr.id_prdk DESC LIMIT 1) AS hpp_terakhir
       FROM (${HPP_PRODUK_SQL}) x`,
  );

  const perProduk = useQuery<PerProduk>(
    `SELECT p.id_prod, p.nm_prod, SUM(d.jumlah) AS pak, SUM(d.jumlah * d.harga) AS omzet,
            SUM(d.jumlah * ${HPP_TERJUAL_SQL}) AS hpp
       FROM detail d
       JOIN penjualan j ON j.id_jual = d.id_jual
       JOIN produk p ON p.id_prod = d.id_prod
      WHERE j.tgl BETWEEN ? AND ?
      GROUP BY p.id_prod ORDER BY omzet DESC`,
    [from, to],
  );

  const perBulan = useQuery<PerBulan>(
    `WITH bln AS (
       SELECT SUBSTR(tgl,1,7) AS ym FROM penjualan UNION
       SELECT SUBSTR(tgl,1,7) FROM pembelian UNION
       SELECT SUBSTR(tgl,1,7) FROM produksi)
     SELECT bln.ym,
       COALESCE((SELECT SUM(d.jumlah * d.harga) FROM detail d JOIN penjualan j ON j.id_jual = d.id_jual
                  WHERE SUBSTR(j.tgl,1,7) = bln.ym), 0) AS omzet,
       COALESCE((SELECT SUM(d.jumlah * ${HPP_TERJUAL_SQL}) FROM detail d JOIN penjualan j ON j.id_jual = d.id_jual
                  WHERE SUBSTR(j.tgl,1,7) = bln.ym), 0) AS hpp,
       COALESCE((SELECT SUM(jumlah * harga) FROM pembelian WHERE SUBSTR(tgl,1,7) = bln.ym), 0) AS beli,
       COALESCE((SELECT SUM(jumlah * hpp_unit) FROM produksi WHERE SUBSTR(tgl,1,7) = bln.ym), 0) AS produksi
     FROM bln ORDER BY bln.ym DESC`,
  );

  const stok = useQuery<{ bahan: number; produk: number }>(
    `SELECT (SELECT COALESCE(SUM(stok * harga),0) FROM bahan) AS bahan,
            (SELECT COALESCE(SUM(x.stok * x.hpp),0) FROM (${HPP_PRODUK_SQL}) x) AS produk`,
  )[0];

  const tot = perProduk.reduce(
    (s, r) => ({ pak: s.pak + r.pak, omzet: s.omzet + r.omzet, hpp: s.hpp + r.hpp }),
    { pak: 0, omzet: 0, hpp: 0 },
  );

  return (
    <>
      <PageHead
        title="Laporan & HPP"
        desc="HPP hanya menghitung biaya bahan baku sesuai batasan laporan. Untuk barang terjual dipakai HPP dari produksi terakhir sebelum tanggal jual."
        actions={
          <button className="btn" onClick={() => window.print()}>
            Cetak
          </button>
        }
      />

      <Panel title="HPP per produk" flush>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Produk</th>
                <th className="r">Bahan</th>
                <th className="r">HPP saat ini</th>
                <th className="r">HPP produksi terakhir</th>
                <th className="r">Harga jual</th>
                <th className="r">Laba / pak</th>
                <th className="r">Margin</th>
              </tr>
            </thead>
            <tbody>
              {hppRows.map((r) => {
                const laba = r.hrg_jual - r.hpp;
                return (
                  <tr key={r.id_prod}>
                    <td>
                      <a className="with-thumb link" href="#/produk">
                        <ProductImage id={r.id_prod} name={r.nm_prod} className="mini" />
                        {r.nm_prod}
                      </a>
                    </td>
                    <td className="r num muted">{r.n_bahan}</td>
                    <td className="r num">{num(r.hpp)}</td>
                    <td className="r num muted">{r.hpp_terakhir == null ? '—' : num(r.hpp_terakhir)}</td>
                    <td className="r num">{num(r.hrg_jual)}</td>
                    <td className={'r num' + (laba < 0 ? ' bad-text' : '')}>{num(laba)}</td>
                    <td className="r num">{r.hrg_jual ? pct((laba / r.hrg_jual) * 100) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Panel
        title="Laba kotor per produk"
        aside={
          <div className="range">
            <Field label="Dari">
              <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            </Field>
            <Field label="Sampai">
              <input type="date" value={to} onChange={(e) => setTo(e.target.value)} />
            </Field>
          </div>
        }
        flush
      >
        {perProduk.length === 0 ? (
          <Empty>Tidak ada penjualan pada rentang ini.</Empty>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Produk</th>
                  <th className="r">Terjual</th>
                  <th className="r">Omzet</th>
                  <th className="r">HPP</th>
                  <th className="r">Laba kotor</th>
                  <th className="r">Margin</th>
                </tr>
              </thead>
              <tbody>
                {perProduk.map((r) => (
                  <tr key={r.id_prod}>
                    <td>
                      <span className="with-thumb">
                        <ProductImage id={r.id_prod} name={r.nm_prod} className="mini" />
                        {r.nm_prod}
                      </span>
                    </td>
                    <td className="r num">{qty(r.pak)}</td>
                    <td className="r num">{num(r.omzet)}</td>
                    <td className="r num">{num(r.hpp)}</td>
                    <td className="r num">{num(r.omzet - r.hpp)}</td>
                    <td className="r num">{pct(((r.omzet - r.hpp) / r.omzet) * 100)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td className="r num">{qty(tot.pak)}</td>
                  <td className="r num">{num(tot.omzet)}</td>
                  <td className="r num">{num(tot.hpp)}</td>
                  <td className="r num">{num(tot.omzet - tot.hpp)}</td>
                  <td className="r num">{tot.omzet ? pct(((tot.omzet - tot.hpp) / tot.omzet) * 100) : '—'}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid-2">
        <Panel title="Rekap bulanan" flush>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Bulan</th>
                  <th className="r">Omzet</th>
                  <th className="r">Laba kotor</th>
                  <th className="r">Beli bahan</th>
                  <th className="r">Biaya produksi</th>
                </tr>
              </thead>
              <tbody>
                {perBulan.map((r) => (
                  <tr key={r.ym}>
                    <td className="nowrap">{bulan(r.ym)}</td>
                    <td className="r num">{num(r.omzet)}</td>
                    <td className="r num">{num(r.omzet - r.hpp)}</td>
                    <td className="r num">{num(r.beli)}</td>
                    <td className="r num">{num(r.produksi)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Nilai persediaan saat ini">
          <div className="figures col">
            <div>
              <span>Bahan baku (stok × harga terakhir)</span>
              <b>{rp(stok?.bahan)}</b>
            </div>
            <div>
              <span>Produk jadi (stok × HPP saat ini)</span>
              <b>{rp(stok?.produk)}</b>
            </div>
            <div className="sum">
              <span>Total</span>
              <b>{rp((stok?.bahan ?? 0) + (stok?.produk ?? 0))}</b>
            </div>
          </div>
        </Panel>
      </div>
    </>
  );
}
