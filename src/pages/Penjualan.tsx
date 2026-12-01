import { Fragment, useState } from 'react';
import { all, nextId, transaction, useQuery } from '../db/db';
import { useUser } from '../lib/auth';
import { bulan, num, parseNum, qty, rp, tgl, today } from '../lib/format';
import { Icon } from '../icons';
import { ProductImage } from '../ProductArt';
import { Empty, PageHead, Panel, useFlash } from '../ui';

type Produk = { id_prod: string; nm_prod: string; hrg_jual: number; stok: number };
type Line = { id_prod: string; jumlah: string; harga: string };
type Jual = { id_jual: string; tgl: string; total: number; nama: string; n: number; items: string };
type Det = { id_prod: string; nm_prod: string; jumlah: number; harga: number };

export default function Penjualan() {
  const user = useUser();
  const flash = useFlash();
  const produk = useQuery<Produk>('SELECT id_prod, nm_prod, hrg_jual, stok FROM produk ORDER BY id_prod');
  const [date, setDate] = useState(today());
  const [lines, setLines] = useState<Line[]>([]);
  const [month, setMonth] = useState('');
  const [open, setOpen] = useState<string | null>(null);
  const months = useQuery<{ ym: string }>('SELECT DISTINCT SUBSTR(tgl,1,7) AS ym FROM penjualan ORDER BY ym DESC');
  const rows = useQuery<Jual>(
    `SELECT j.id_jual, j.tgl, j.total, u.nama,
            (SELECT COUNT(*) FROM detail d WHERE d.id_jual = j.id_jual) AS n,
            (SELECT GROUP_CONCAT(d.id_prod) FROM detail d WHERE d.id_jual = j.id_jual) AS items
       FROM penjualan j JOIN pengguna u ON u.id_user = j.id_user
      WHERE ? = '' OR SUBSTR(j.tgl,1,7) = ?
      ORDER BY j.tgl DESC, j.id_jual DESC`,
    [month, month],
  );
  const byId = new Map(produk.map((p) => [p.id_prod, p]));

  const parsed = lines.map((l) => {
    const p = byId.get(l.id_prod)!;
    const j = parseNum(l.jumlah);
    const h = parseNum(l.harga, { thousands: true });
    const okJ = Number.isInteger(j) && j > 0;
    const okH = Number.isFinite(h) && h >= 0;
    return { l, p, j, h, okJ, okH, over: okJ && j > p.stok, sub: okJ && okH ? j * h : 0 };
  });
  const total = parsed.reduce((s, x) => s + x.sub, 0);
  const pak = parsed.reduce((s, x) => s + (x.okJ ? x.j : 0), 0);
  const inCart = (id: string) => lines.find((l) => l.id_prod === id);

  function add(p: Produk) {
    flash.clear();
    const cur = inCart(p.id_prod);
    if (cur) {
      const n = parseNum(cur.jumlah);
      setQty(p.id_prod, (Number.isInteger(n) ? n : 0) + 1);
    } else {
      setLines((ls) => [...ls, { id_prod: p.id_prod, jumlah: '1', harga: String(p.hrg_jual) }]);
    }
  }

  function setQty(id: string, n: number) {
    if (n <= 0) return setLines((ls) => ls.filter((l) => l.id_prod !== id));
    setLines((ls) => ls.map((l) => (l.id_prod === id ? { ...l, jumlah: String(n) } : l)));
  }

  function setField(id: string, patch: Partial<Line>) {
    setLines((ls) => ls.map((l) => (l.id_prod === id ? { ...l, ...patch } : l)));
  }

  function save() {
    if (!parsed.length) return flash.error('Pilih minimal satu produk.');
    const bad = parsed.find((x) => !x.okJ || !x.okH);
    if (bad) return flash.error(`Jumlah atau harga ${bad.p.nm_prod} tidak valid.`);
    const over = parsed.find((x) => x.over);
    if (over) return flash.error(`Stok ${over.p.nm_prod} hanya ${qty(over.p.stok)} pak.`);
    if (!date) return flash.error('Tanggal wajib diisi.');
    const id = nextId('penjualan', 'id_jual', 'J', 3);
    try {
      transaction((run) => {
        run('INSERT INTO penjualan (id_jual, tgl, total, id_user) VALUES (?,?,0,?)', [id, date, user.id_user]);
        for (const x of parsed) run('INSERT INTO detail VALUES (?,?,?,?)', [id, x.p.id_prod, x.j, Math.round(x.h)]);
      });
      flash.ok(`Nota ${id} tersimpan: ${rp(total)}.`);
      setLines([]);
    } catch (err) {
      flash.error(err);
    }
  }

  return (
    <>
      <PageHead
        title="Penjualan"
        desc="Klik produk untuk menambahkannya ke nota. Stok produk berkurang dan total dihitung dari rincian (tabel Detail)."
      />
      <div className="pos">
        <div className="pos-grid">
          {produk.map((p) => {
            const c = inCart(p.id_prod);
            const habis = p.stok === 0;
            return (
              <button
                key={p.id_prod}
                className={'tile' + (c ? ' on' : '')}
                onClick={() => add(p)}
                disabled={habis}
                aria-label={`Tambah ${p.nm_prod}`}
              >
                <ProductImage id={p.id_prod} name={p.nm_prod} />
                {c && <span className="tile-count">{c.jumlah}</span>}
                <span className="tile-body">
                  <b>{p.nm_prod}</b>
                  <span className="tile-price">{rp(p.hrg_jual)}</span>
                  <span className={'tile-stock' + (p.stok < 10 ? ' low' : '')}>{habis ? 'Habis' : `stok ${qty(p.stok)}`}</span>
                </span>
              </button>
            );
          })}
        </div>

        {parsed.length > 0 && (
          <button
            type="button"
            className="cart-fab"
            onClick={() => document.getElementById('nota')?.scrollIntoView({ behavior: 'smooth' })}
          >
            <span>
              <Icon name="receipt" size={16} /> Lihat nota · {qty(pak)} pak
            </span>
            <b>{rp(total)}</b>
          </button>
        )}
        <aside className="cart" id="nota">
          <div className="cart-head">
            <div>
              <h2>Nota baru</h2>
              <small className="muted">Kasir: {user.nama}</small>
            </div>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Tanggal" />
          </div>
          {parsed.length === 0 ? (
            <div className="cart-empty">
              <Icon name="receipt" size={30} />
              <p>Belum ada produk. Klik kartu produk di sebelah kiri.</p>
            </div>
          ) : (
            <ul className="cart-lines">
              {parsed.map((x) => (
                <li key={x.p.id_prod} className={x.over ? 'over' : ''}>
                  <ProductImage id={x.p.id_prod} name={x.p.nm_prod} className="thumb" />
                  <div className="cart-info">
                    <b>{x.p.nm_prod}</b>
                    <label className="cart-price">
                      @
                      <input
                        inputMode="numeric"
                        value={x.l.harga}
                        onChange={(e) => setField(x.p.id_prod, { harga: e.target.value })}
                        aria-label={`Harga ${x.p.nm_prod}`}
                      />
                    </label>
                    {x.over && <small className="bad-text">stok tersisa {qty(x.p.stok)}</small>}
                  </div>
                  <div className="stepper">
                    <button type="button" onClick={() => setQty(x.p.id_prod, (x.okJ ? x.j : 1) - 1)} aria-label="Kurangi">
                      <Icon name="minus" size={14} />
                    </button>
                    <input
                      inputMode="numeric"
                      value={x.l.jumlah}
                      onChange={(e) => setField(x.p.id_prod, { jumlah: e.target.value })}
                      aria-label={`Jumlah ${x.p.nm_prod}`}
                    />
                    <button type="button" onClick={() => setQty(x.p.id_prod, (x.okJ ? x.j : 0) + 1)} aria-label="Tambah">
                      <Icon name="plus" size={14} />
                    </button>
                  </div>
                  <span className="cart-sub num">{num(x.sub)}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="cart-total">
            <span>
              Total <small className="muted">· {qty(pak)} pak</small>
            </span>
            <b>{rp(total)}</b>
          </div>
          {flash.node}
          <div className="cart-actions">
            <button className="btn primary lg block" onClick={save} disabled={!parsed.length}>
              Simpan nota
            </button>
            {parsed.length > 0 && (
              <button className="btn ghost" onClick={() => setLines([])}>
                Kosongkan
              </button>
            )}
          </div>
        </aside>
      </div>

      <Panel
        flush
        title={`Riwayat · ${rows.length} nota · ${rp(rows.reduce((s, r) => s + r.total, 0))}`}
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
        {rows.length === 0 ? (
          <Empty>Belum ada transaksi.</Empty>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Nota</th>
                  <th>Tanggal</th>
                  <th>Produk</th>
                  <th>Kasir</th>
                  <th className="r">Total</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <Fragment key={r.id_jual}>
                    <tr
                      className={'pick' + (open === r.id_jual ? ' selected' : '')}
                      onClick={() => setOpen(open === r.id_jual ? null : r.id_jual)}
                      aria-expanded={open === r.id_jual}
                    >
                      <td className="mono">{r.id_jual}</td>
                      <td className="nowrap">{tgl(r.tgl)}</td>
                      <td>
                        <span className="thumb-stack">
                          {(r.items || '').split(',').filter(Boolean).map((id) => {
                            const p = byId.get(id);
                            return p ? <ProductImage key={id} id={id} name={p.nm_prod} className="mini" /> : null;
                          })}
                        </span>
                      </td>
                      <td>{r.nama}</td>
                      <td className="r num strong">{num(r.total)}</td>
                    </tr>
                    {open === r.id_jual && (
                      <tr className="expand">
                        <td colSpan={5}>
                          <DetailRows id={r.id_jual} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </>
  );
}

function DetailRows({ id }: { id: string }) {
  const rows = all<Det>(
    `SELECT d.id_prod, p.nm_prod, d.jumlah, d.harga FROM detail d
       JOIN produk p ON p.id_prod = d.id_prod WHERE d.id_jual = ? ORDER BY d.id_prod`,
    [id],
  );
  return (
    <table className="mini">
      <tbody>
        {rows.map((d) => (
          <tr key={d.id_prod}>
            <td className="mono muted">{d.id_prod}</td>
            <td>{d.nm_prod}</td>
            <td className="r num">
              {qty(d.jumlah)} × {num(d.harga)}
            </td>
            <td className="r num">{num(d.jumlah * d.harga)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
