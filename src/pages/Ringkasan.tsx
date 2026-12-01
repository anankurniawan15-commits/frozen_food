import { useState } from 'react';
import { useQuery } from '../db/db';
import { useUser } from '../lib/auth';
import { bulan, bulat, pct, qty, rp, tgl } from '../lib/format';
import { HPP_TERJUAL_SQL } from '../lib/hpp';
import { Icon } from '../icons';
import { ProductImage } from '../ProductArt';
import { Empty, Panel, StatCard } from '../ui';

type Rekap = { omzet: number; hpp: number; trx: number; pak: number };
type Bulanan = { ym: string; omzet: number; hpp: number };

export default function Ringkasan() {
  const user = useUser();
  const months = useQuery<{ ym: string }>(
    `SELECT DISTINCT SUBSTR(tgl, 1, 7) AS ym FROM penjualan
     UNION SELECT SUBSTR(tgl, 1, 7) FROM produksi ORDER BY ym DESC`,
  );
  const [ym, setYm] = useState<string | null>(null);
  const active = ym ?? months[0]?.ym ?? '';

  const rekap = useQuery<Rekap>(
    `SELECT COALESCE(SUM(d.jumlah * d.harga), 0) AS omzet,
            COALESCE(SUM(d.jumlah * ${HPP_TERJUAL_SQL}), 0) AS hpp,
            COUNT(DISTINCT j.id_jual) AS trx,
            COALESCE(SUM(d.jumlah), 0) AS pak
       FROM penjualan j JOIN detail d ON d.id_jual = j.id_jual
      WHERE SUBSTR(j.tgl, 1, 7) = ?`,
    [active],
  )[0];
  const produksi = useQuery<{ pak: number; biaya: number }>(
    `SELECT COALESCE(SUM(jumlah), 0) AS pak, COALESCE(SUM(jumlah * hpp_unit), 0) AS biaya
       FROM produksi WHERE SUBSTR(tgl, 1, 7) = ?`,
    [active],
  )[0];
  const bulanan = useQuery<Bulanan>(
    `SELECT SUBSTR(j.tgl,1,7) AS ym, SUM(d.jumlah * d.harga) AS omzet,
            SUM(d.jumlah * ${HPP_TERJUAL_SQL}) AS hpp
       FROM penjualan j JOIN detail d ON d.id_jual = j.id_jual
      GROUP BY ym ORDER BY ym DESC LIMIT 6`,
  ).reverse();

  const low = useQuery<{ nm_bahan: string; satuan: string; stok: number; stok_min: number }>(
    `SELECT nm_bahan, satuan, stok, stok_min FROM bahan
      WHERE stok < stok_min * 1.5 ORDER BY stok / NULLIF(stok_min, 0) LIMIT 5`,
  );
  const terlaris = useQuery<{ id_prod: string; nm_prod: string; stok: number; pak: number; omzet: number }>(
    `SELECT p.id_prod, p.nm_prod, p.stok,
            COALESCE(SUM(d.jumlah), 0) AS pak, COALESCE(SUM(d.jumlah * d.harga), 0) AS omzet
       FROM produk p
       LEFT JOIN detail d ON d.id_prod = p.id_prod
            AND d.id_jual IN (SELECT id_jual FROM penjualan WHERE SUBSTR(tgl,1,7) = ?)
      GROUP BY p.id_prod ORDER BY pak DESC, p.nm_prod`,
    [active],
  );
  const terakhir = useQuery<{ jenis: string; id: string; tgl: string; ket: string; nilai: number; nama: string }>(
    `SELECT * FROM (
       SELECT 'Penjualan' AS jenis, j.id_jual AS id, j.tgl,
              (SELECT GROUP_CONCAT(p.nm_prod || ' ×' || d.jumlah, ', ') FROM detail d
                 JOIN produk p ON p.id_prod = d.id_prod WHERE d.id_jual = j.id_jual) AS ket,
              j.total AS nilai, u.nama
         FROM penjualan j JOIN pengguna u ON u.id_user = j.id_user
       UNION ALL
       SELECT 'Produksi', pr.id_prdk, pr.tgl, p.nm_prod || ' ×' || pr.jumlah, pr.jumlah * pr.hpp_unit, u.nama
         FROM produksi pr JOIN produk p ON p.id_prod = pr.id_prod JOIN pengguna u ON u.id_user = pr.id_user
       UNION ALL
       SELECT 'Pembelian', pb.id_beli, pb.tgl, b.nm_bahan || ' ' || pb.jumlah || ' ' || b.satuan,
              pb.jumlah * pb.harga, u.nama
         FROM pembelian pb JOIN bahan b ON b.id_bahan = pb.id_bahan JOIN pengguna u ON u.id_user = pb.id_user
     ) ORDER BY tgl DESC, id DESC LIMIT 7`,
  );

  const laba = (rekap?.omzet ?? 0) - (rekap?.hpp ?? 0);
  const margin = rekap?.omzet ? (laba / rekap.omzet) * 100 : 0;
  const maxPak = Math.max(1, ...terlaris.map((t) => t.pak));
  const jam = new Date().getHours();
  const salam = jam < 11 ? 'Selamat pagi' : jam < 15 ? 'Selamat siang' : jam < 18 ? 'Selamat sore' : 'Selamat malam';

  return (
    <>
      <section className="hero-band">
        <div>
          <span className="hero-eyebrow">{salam}</span>
          <h1>{user.nama}</h1>
          <p>
            {low.filter((b) => b.stok < b.stok_min).length > 0
              ? `${low.filter((b) => b.stok < b.stok_min).length} bahan di bawah stok minimum. Cek sebelum produksi berikutnya.`
              : 'Semua bahan di atas stok minimum.'}
          </p>
          <div className="hero-actions">
            <a className="btn orange caps" href="#/penjualan">
              <Icon name="receipt" size={16} /> Nota baru
            </a>
            <a className="btn outline caps" href="#/produksi">
              <Icon name="flame" size={16} /> Catat produksi
            </a>
          </div>
        </div>
        {months.length > 0 && (
          <label className="hero-period">
            <span>Periode</span>
            <select value={active} onChange={(e) => setYm(e.target.value)}>
              {months.map((m) => (
                <option key={m.ym} value={m.ym}>
                  {bulan(m.ym)}
                </option>
              ))}
            </select>
          </label>
        )}
      </section>

      <div className="stats">
        <StatCard icon="wallet" color="blue" label="Omzet" value={rp(rekap?.omzet)} sub={`${rekap?.trx ?? 0} nota · ${qty(rekap?.pak)} pak`} />
        <StatCard icon="calc" color="amber" label="HPP barang terjual" value={rp(rekap?.hpp)} sub="biaya bahan produk terjual" />
        <StatCard icon="trend" color="mint" label="Laba kotor" value={rp(laba)} sub={`margin ${pct(margin)}`} negative={laba < 0} />
        <StatCard icon="flame" color="coral" label="Produksi" value={`${qty(produksi?.pak)} pak`} sub={`biaya bahan ${rp(produksi?.biaya)}`} />
      </div>

      <div className="grid-2 wide-left">
        <Panel title="Omzet & laba kotor per bulan" aside={<Legend />}>
          <BarChart data={bulanan} active={active} onPick={setYm} />
        </Panel>
        <Panel
          title="Stok bahan perlu perhatian"
          aside={
            <a className="link" href="#/pembelian">
              Beli bahan
            </a>
          }
        >
          {low.length === 0 ? (
            <Empty>Semua bahan aman.</Empty>
          ) : (
            <ul className="meter-list">
              {low.map((b) => {
                const ratio = Math.min(1, b.stok / (b.stok_min * 1.5 || 1));
                const bad = b.stok < b.stok_min;
                return (
                  <li key={b.nm_bahan}>
                    <div className="meter-top">
                      <span>{b.nm_bahan}</span>
                      <span className={'num ' + (bad ? 'bad-text' : 'warn-text')}>
                        {qty(b.stok)} / {qty(b.stok_min)} {b.satuan}
                      </span>
                    </div>
                    <div className="meter">
                      <span className={bad ? 'bad' : 'warn'} style={{ width: `${ratio * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>

      <Panel title={`Produk terlaris · ${bulan(active || '2026-01')}`} aside={<a className="link" href="#/produk">Semua produk</a>}>
        <div className="best">
          {terlaris.map((p, i) => (
            <div className="best-item" key={p.id_prod}>
              <ProductImage id={p.id_prod} name={p.nm_prod} className="thumb-lg" />
              <div className="best-body">
                <div className="best-name">
                  {i === 0 && p.pak > 0 && <span className="crown">Terlaris</span>}
                  <b>{p.nm_prod}</b>
                </div>
                <div className="meter thin">
                  <span className="blue" style={{ width: `${(p.pak / maxPak) * 100}%` }} />
                </div>
                <div className="best-meta">
                  <span>
                    <b>{qty(p.pak)}</b> terjual
                  </span>
                  <span>stok {qty(p.stok)}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="Aktivitas terakhir" flush>
        <ul className="feed">
          {terakhir.map((t) => (
            <li key={t.id}>
              <span className={'feed-icon ' + t.jenis.toLowerCase()}>
                <Icon name={t.jenis === 'Penjualan' ? 'receipt' : t.jenis === 'Produksi' ? 'flame' : 'truck'} size={16} />
              </span>
              <div className="feed-body">
                <b>{t.ket}</b>
                <small>
                  {t.jenis} · {t.nama} · {tgl(t.tgl)}
                </small>
              </div>
              <span className={'feed-value num ' + (t.jenis === 'Penjualan' ? 'ok-text' : '')}>
                {t.jenis === 'Penjualan' ? '+' : ''}
                {rp(t.nilai)}
              </span>
            </li>
          ))}
        </ul>
      </Panel>
    </>
  );
}

function Legend() {
  return (
    <span className="legend">
      <span>
        <i className="sw blue" /> Omzet
      </span>
      <span>
        <i className="sw mint" /> Laba kotor
      </span>
    </span>
  );
}

function BarChart({ data, active, onPick }: { data: Bulanan[]; active: string; onPick: (ym: string) => void }) {
  if (data.length === 0) return <Empty>Belum ada penjualan.</Empty>;
  const max = Math.max(...data.map((d) => d.omzet), 1);
  const H = 160;
  return (
    <div className="chart">
      {data.map((d) => {
        const laba = d.omzet - d.hpp;
        return (
          <button
            key={d.ym}
            className={'chart-col' + (d.ym === active ? ' on' : '')}
            onClick={() => onPick(d.ym)}
            title={`${bulan(d.ym)}: omzet ${rp(d.omzet)}, laba kotor ${rp(laba)}`}
          >
            <span className="chart-val num">{bulat(d.omzet / 1000)}rb</span>
            <span className="chart-bars" style={{ height: H }}>
              <span className="bar-o" style={{ height: (d.omzet / max) * H }} />
              <span className="bar-l" style={{ height: (Math.max(0, laba) / max) * H }} />
            </span>
            <span className="chart-label">{bulan(d.ym).replace(/ \d{4}$/, '').slice(0, 3)}</span>
          </button>
        );
      })}
    </div>
  );
}
