# Sistem Produksi & Perhitungan HPP — UMKM Frozen Food

Aplikasi web dari *Laporan Perancangan Sistem Basis Data* Kelompok 9 (3IA01, Universitas Gunadarma).

Basis data dijalankan sebagai SQLite di peramban (sql.js / WebAssembly), jadi skema 3NF, kunci primer/asing,
CHECK, dan trigger di laporan benar-benar dieksekusi sebagai SQL. Tidak butuh server: hasil build berupa
file statis yang bisa di-host di mana saja.

## Fitur

| Halaman | Isi |
|---|---|
| Beranda (sebelum masuk) | Landing page: alur kerja, contoh perhitungan HPP dari data asli, katalog produk, peran, tim |
| Masuk | Login dengan pilihan akun data contoh |
| Ringkasan | Omzet, HPP barang terjual, laba kotor, produksi per bulan; bahan di bawah stok minimum; aktivitas terakhir |
| Pembelian bahan | Catat pembelian → stok bahan bertambah, harga bahan diperbarui ke harga terakhir |
| Produksi | Pilih produk + jumlah → kebutuhan bahan dicek terhadap stok, HPP/pak dihitung dari resep dan dibekukan di catatan produksi |
| Penjualan | Transaksi multi-produk (tabel Penjualan + Detail), stok produk berkurang, total dihitung oleh trigger |
| Bahan baku, Produk & resep, Pengguna | Data master; resep bisa diubah langsung dengan HPP yang dihitung ulang |
| Laporan & HPP | HPP per produk, laba kotor per produk pada rentang tanggal, rekap bulanan, nilai persediaan, bisa dicetak |
| Kueri relasional | Enam perintah Bab 2.5 dalam aljabar relasional, kalkulus relasional, QBE, dan SQL yang dijalankan langsung; hasilnya dibandingkan dengan table view di laporan |
| Konsol SQL | Kueri bebas (perubahan otomatis di-rollback), lihat DDL, kembalikan data contoh |

Produk memakai foto bawaan di `src/assets/produk/` sesuai namanya; Lumpia dan produk tanpa foto memakai ilustrasi SVG. Pemilik bisa mengunggah foto asli di halaman Produk & resep; foto diperkecil ke 480px
dan disimpan di peramban, terpisah dari 8 tabel basis data.

Peran **Pemilik** dapat mengubah data master dan pengguna; **Karyawan** mencatat pembelian, produksi, dan penjualan.

## Keputusan desain yang menjawab bagian *Saran* laporan

1. **DDL final** — `src/db/schema.sql`: tipe data, PK, FK, `CHECK (stok >= 0)`, PK gabungan pada Resep dan Detail.
2. **Aturan stok** — `src/db/triggers.sql`: pembelian menambah stok bahan; produksi mengurangi bahan (takaran × jumlah) dan
   menambah stok produk; penjualan menolak jumlah melebihi stok dan mengurangi stok produk.
3. **Kebijakan harga HPP** — memakai *harga pembelian terakhir*. HPP pada produksi disimpan sebagai snapshot, sehingga laba
   kotor barang terjual memakai HPP produksi terakhir sebelum tanggal jual.
4. **Pengujian integritas** — `PRAGMA foreign_keys = ON`; menghapus bahan/produk/pengguna yang sudah dipakai akan ditolak.

## Akun data contoh

| Username | Kata sandi | Peran |
|---|---|---|
| rafli | rafli123 | Pemilik |
| raihan | raihan123 | Karyawan |
| syahdu | syahdu123 | Karyawan |

Data contoh disusun agar keenam perintah di laporan menghasilkan table view yang sama persis (HPP P01 = 22.700).
Selain 5 produk dari laporan, ada 4 produk tambahan (Sosis Ayam, Beef Pepperoni, Sayap Ayam, Daging Sapi Beku)
beserta 5 bahan, resep, produksi, dan penjualan November 2026. Harga jualnya <= 25.000, resepnya tanpa Bawang Putih,
dan tidak ada penjualan pada 5 Oktober, sehingga hasil keenam perintah tetap sama dengan laporan.

## Menjalankan

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # hasil di dist/
```

## Batasan

- Data tersimpan di `localStorage` peramban masing-masing pengunjung, tidak dibagi antarperangkat.
  Untuk pemakaian bersama, skema yang sama bisa dipindah ke server SQLite/PostgreSQL.
- Login hanya memeriksa hash SHA-256 di sisi klien; cukup untuk demonstrasi, bukan pengamanan produksi.
- HPP hanya menghitung bahan baku (sesuai batasan masalah laporan), tanpa tenaga kerja dan overhead.
