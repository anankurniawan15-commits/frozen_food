import { useEffect, useState, type MouseEvent } from 'react';
import { useQuery } from '../db/db';
import { num, pct2, qty, rp } from '../lib/format';
import { HPP_PRODUK_SQL, komponenHpp, totalHpp, type HppProduk } from '../lib/hpp';
import { Icon, type IconName } from '../icons';
import { ProductImage } from '../ProductArt';
import { Logo } from '../ui';

const ALUR: { icon: IconName; color: string; title: string; text: string; tabel: string }[] = [
  {
    icon: 'truck',
    color: 'amber',
    title: 'Beli bahan',
    text: 'Catat daging, tepung, dan bumbu yang masuk. Stok bertambah dan harga bahan ikut pembelian terakhir.',
    tabel: 'Pembelian → Bahan',
  },
  {
    icon: 'tag',
    color: 'violet',
    title: 'Susun resep',
    text: 'Tentukan takaran tiap bahan untuk satu pak produk. HPP langsung terhitung dari resep itu.',
    tabel: 'Produk ↔ Bahan lewat Resep',
  },
  {
    icon: 'flame',
    color: 'coral',
    title: 'Produksi',
    text: 'Masukkan jumlah pak yang dibuat. Sistem memotong stok bahan dan mencatat HPP per pak saat itu.',
    tabel: 'Produksi',
  },
  {
    icon: 'receipt',
    color: 'mint',
    title: 'Jual',
    text: 'Satu nota bisa berisi beberapa produk. Stok produk berkurang dan laba kotor langsung terlihat.',
    tabel: 'Penjualan ↔ Produk lewat Detail',
  },
];

const KATA = ['Biaya Bahan', 'Waktu Hitung HPP', 'Jutaan Rupiah'];

const TIM = [
  { nama: 'Muhammad Rafli Rusdiansyah', npm: '50424905' },
  { nama: 'Muhammad Raihan Akbar', npm: '50424913' },
  { nama: 'Syahdu Zahara Dewo Putri', npm: '51424323' },
];

export default function Landing() {
  const produk = useQuery<HppProduk>(HPP_PRODUK_SQL);
  const counts = useQuery<{ bahan: number; low: number }>(
    'SELECT COUNT(*) AS bahan, SUM(stok < stok_min) AS low FROM bahan',
  )[0];
  const lowName = useQuery<{ nm_bahan: string; stok: number; satuan: string }>(
    'SELECT nm_bahan, stok, satuan FROM bahan WHERE stok < stok_min ORDER BY stok / NULLIF(stok_min,0) LIMIT 1',
  )[0];
  const contoh = produk[0];
  const komp = contoh ? komponenHpp(contoh.id_prod) : [];
  const hpp = totalHpp(komp);

  return (
    <div className="landing">
      <header className="l-nav">
        <a href="#/" className="l-brand">
          <Logo />
          <span className="wordmark">
            Frozen<em>Food</em>
          </span>
        </a>
        <nav>
          <a href="#/" onClick={jump('top')}>Beranda</a>
          <a href="#alur" onClick={jump('alur')}>Alur</a>
          <a href="#hpp" onClick={jump('hpp')}>Hitung HPP</a>
          <a href="#produk" onClick={jump('produk')}>Produk</a>
          <a href="#tim" onClick={jump('tim')}>Tim</a>
        </nav>
        <div className="l-nav-cta">
          <a className="btn outline caps" href="#/masuk">
            Login
          </a>
          <a className="btn orange caps" href="#/masuk">
            Coba Sekarang
          </a>
        </div>
      </header>

      <section className="l-hero" id="top">
        <h1>
          Kelola Produksi dan Stok Frozen Food untuk Hemat <Typing words={KATA} />
        </h1>
        <p>
          Hitung HPP dalam hitungan detik tanpa rumus, catat pembelian bahan, produksi, dan penjualan dalam satu
          basis data, hingga laporan laba yang selalu siap dibaca.
        </p>
        <div className="l-cta">
          <a className="btn orange caps lg" href="#/masuk">
            Masuk Aplikasi
          </a>
          <a className="btn outline caps lg" href="#hpp" onClick={jump('hpp')}>
            Lihat Cara Hitung HPP
          </a>
        </div>

        <div className="mock" aria-hidden>
          <div className="mock-bar">
            <span />
            <span />
            <span />
            <div className="mock-url">frozenfood-hpp · Dashboard</div>
          </div>
          <div className="mock-body">
            <div className="mock-crumb">
              <Icon name="home" size={13} /> / Dashboard
            </div>
            <div className="mock-grid">
              <div className="mock-card">
                <b>Biaya Bahan per Produk</b>
                <table className="grid-table">
                  <thead>
                    <tr>
                      <th>Produk</th>
                      <th>HPP</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[...produk].sort((a, b) => b.hpp - a.hpp).slice(0, 5).map((p) => (
                      <tr key={p.id_prod}>
                        <td>{p.nm_prod}</td>
                        <td className="r num">{num(p.hpp)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mock-side">
                <div className="mock-card">
                  <b>Margin Tertinggi</b>
                  {[...produk]
                    .sort((a, b) => (b.hrg_jual - b.hpp) / b.hrg_jual - (a.hrg_jual - a.hpp) / a.hrg_jual)
                    .slice(0, 3)
                    .map((p) => (
                      <div className="mock-row" key={p.id_prod}>
                        <ProductImage id={p.id_prod} name={p.nm_prod} className="mini" />
                        <span>{p.nm_prod}</span>
                        <em>{pct2(((p.hrg_jual - p.hpp) / p.hrg_jual) * 100)}</em>
                      </div>
                    ))}
                </div>
                {lowName && (
                  <div className="mock-card warn">
                    <b>Stok Menipis</b>
                    <div className="mock-row">
                      <Icon name="alert" size={16} />
                      <span>{lowName.nm_bahan}</span>
                      <em>
                        {qty(lowName.stok)} {lowName.satuan}
                      </em>
                    </div>
                  </div>
                )}
                {contoh && (
                  <div className="mock-card blue">
                    <b>HPP {contoh.nm_prod}</b>
                    <div className="mock-big">{rp(hpp)}</div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="l-strip">
        <span>
          <b>{produk.length}</b> produk
        </span>
        <span>
          <b>{counts?.bahan ?? 0}</b> bahan baku
        </span>
        <span>
          <b>8</b> tabel relasional
        </span>
        <span>
          <b>3NF</b> ternormalisasi
        </span>
      </div>

      <section className="l-section" id="alur">
        <div className="l-head">
          <span className="eyebrow">Alur kerja</span>
          <h2>Empat pencatatan, satu sumber angka</h2>
          <p>Setiap langkah tersimpan di tabelnya sendiri dan saling terhubung lewat kunci, seperti pada rancangan ERD.</p>
        </div>
        <ol className="l-steps">
          {ALUR.map((a, i) => (
            <li key={a.title}>
              <span className={'step-icon ' + a.color}>
                <Icon name={a.icon} size={22} />
              </span>
              <span className="step-no">0{i + 1}</span>
              <h3>{a.title}</h3>
              <p>{a.text}</p>
              <code>{a.tabel}</code>
            </li>
          ))}
        </ol>
      </section>

      <section className="l-section l-hpp" id="hpp">
        <div className="l-head left">
          <span className="eyebrow">Perhitungan HPP</span>
          <h2>Biaya bahan per pak, dihitung dari resep</h2>
          <p>
            HPP per unit adalah jumlah takaran tiap bahan dikalikan harganya. Ketika harga bahan naik di pembelian
            berikutnya, HPP ikut diperbarui; HPP yang sudah tercatat di produksi lama tetap seperti semula.
          </p>
          <div className="formula-big">
            HPP per unit = Σ (takaran bahan × harga bahan)
          </div>
        </div>
        {contoh && (
          <div className="hpp-card">
            <div className="hpp-card-head">
              <ProductImage id={contoh.id_prod} name={contoh.nm_prod} className="sm" />
              <div>
                <small className="mono">{contoh.id_prod}</small>
                <b>{contoh.nm_prod}</b>
              </div>
            </div>
            <table>
              <thead>
                <tr>
                  <th>Bahan</th>
                  <th className="r">Takaran</th>
                  <th className="r">Harga</th>
                  <th className="r">Biaya</th>
                </tr>
              </thead>
              <tbody>
                {komp.map((k) => (
                  <tr key={k.id_bahan}>
                    <td>{k.nm_bahan}</td>
                    <td className="r num">
                      {qty(k.takaran)} {k.satuan}
                    </td>
                    <td className="r num">{num(k.harga)}</td>
                    <td className="r num">{num(k.biaya)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr>
                  <td colSpan={3}>HPP per pak</td>
                  <td className="r num">{rp(hpp)}</td>
                </tr>
                <tr className="margin-row">
                  <td colSpan={3}>Harga jual {rp(contoh.hrg_jual)} · laba kotor</td>
                  <td className="r num">{rp(contoh.hrg_jual - hpp)}</td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}
      </section>

      <section className="l-section" id="produk">
        <div className="l-head">
          <span className="eyebrow">Katalog</span>
          <h2>Produk yang dikelola</h2>
          <p>Data contoh dari laporan. Setelah masuk, Pemilik bisa menambah produk dan mengganti fotonya.</p>
        </div>
        <div className="l-products">
          {produk.map((p) => (
            <article key={p.id_prod} className="l-product">
              <ProductImage id={p.id_prod} name={p.nm_prod} />
              <div className="l-product-body">
                <h3>{p.nm_prod}</h3>
                <div className="l-price">{rp(p.hrg_jual)}</div>
                <div className="l-meta">
                  <span>HPP {num(p.hpp)}</span>
                  <span className="sep" />
                  <span>{p.n_bahan} bahan</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="l-section l-roles">
        <div className="role-card owner">
          <span className="step-icon blue">
            <Icon name="shield" size={22} />
          </span>
          <h3>Pemilik</h3>
          <ul>
            <li><Icon name="check" size={16} /> Kelola bahan, produk, resep, dan akun</li>
            <li><Icon name="check" size={16} /> Pantau HPP, margin, dan laba kotor</li>
            <li><Icon name="check" size={16} /> Jalankan kueri SQL ke basis data</li>
          </ul>
        </div>
        <div className="role-card staff">
          <span className="step-icon mint">
            <Icon name="user" size={22} />
          </span>
          <h3>Karyawan</h3>
          <ul>
            <li><Icon name="check" size={16} /> Catat pembelian bahan</li>
            <li><Icon name="check" size={16} /> Catat produksi sesuai resep</li>
            <li><Icon name="check" size={16} /> Buat nota penjualan</li>
          </ul>
        </div>
        <div className="role-cta">
          <h3>Coba dengan akun data contoh</h3>
          <p>Tiga akun sudah tersedia: satu Pemilik dan dua Karyawan.</p>
          <a className="btn primary lg" href="#/masuk">
            Masuk sekarang <Icon name="arrow" />
          </a>
        </div>
      </section>

      <section className="l-section" id="tim">
        <div className="l-head">
          <span className="eyebrow">Kelompok 9 · 3IA01</span>
          <h2>Disusun oleh</h2>
        </div>
        <div className="l-team">
          {TIM.map((t) => (
            <div key={t.npm} className="member">
              <span className="avatar">
                {t.nama
                  .split(' ')
                  .filter((w) => w !== 'Muhammad')
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')}
              </span>
              <div>
                <b>{t.nama}</b>
                <small className="mono">{t.npm}</small>
              </div>
            </div>
          ))}
        </div>
      </section>

      <footer className="l-footer">
        <span>Tugas Sistem Basis Data · Program Studi Informatika · Universitas Gunadarma · 2025/2026</span>
      </footer>
    </div>
  );
}

function jump(id: string) {
  return (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };
}

/** Efek mengetik dan menghapus kata secara bergantian, seperti judul di video. */
function Typing({ words }: { words: string[] }) {
  const [i, setI] = useState(0);
  const [n, setN] = useState(0);
  const [del, setDel] = useState(false);
  useEffect(() => {
    const word = words[i % words.length];
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setN(word.length);
      return;
    }
    let delay = del ? 45 : 95;
    if (!del && n === word.length) delay = 1600;
    if (del && n === 0) delay = 300;
    const t = setTimeout(() => {
      if (!del && n === word.length) setDel(true);
      else if (del && n === 0) {
        setDel(false);
        setI((x) => x + 1);
      } else setN((x) => x + (del ? -1 : 1));
    }, delay);
    return () => clearTimeout(t);
  }, [n, del, i, words]);
  const word = words[i % words.length];
  return (
    <span className="typing" aria-label={words.join(', ')}>
      <span aria-hidden>{word.slice(0, n)}</span>
      <span className="caret" aria-hidden />
    </span>
  );
}
