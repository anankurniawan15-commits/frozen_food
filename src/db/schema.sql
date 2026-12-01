-- Skema 3NF sesuai laporan: 3 tabel master, 3 tabel transaksi, 2 tabel penghubung.

CREATE TABLE pengguna (
  id_user   TEXT PRIMARY KEY,
  nama      TEXT NOT NULL,
  username  TEXT NOT NULL UNIQUE,
  password  TEXT NOT NULL,            -- SHA-256 dari "username:password"
  role      TEXT NOT NULL CHECK (role IN ('Pemilik', 'Karyawan'))
);

CREATE TABLE bahan (
  id_bahan  TEXT PRIMARY KEY,
  nm_bahan  TEXT NOT NULL UNIQUE,
  satuan    TEXT NOT NULL,
  stok      REAL NOT NULL DEFAULT 0 CHECK (stok >= 0),
  stok_min  REAL NOT NULL DEFAULT 0 CHECK (stok_min >= 0),
  harga     INTEGER NOT NULL CHECK (harga >= 0)      -- harga per satuan
);

CREATE TABLE pembelian (
  id_beli   TEXT PRIMARY KEY,
  tgl       TEXT NOT NULL,
  jumlah    REAL NOT NULL CHECK (jumlah > 0),
  harga     INTEGER NOT NULL CHECK (harga >= 0),     -- harga per satuan saat dibeli
  id_bahan  TEXT NOT NULL REFERENCES bahan (id_bahan),
  id_user   TEXT NOT NULL REFERENCES pengguna (id_user)
);

CREATE TABLE produk (
  id_prod   TEXT PRIMARY KEY,
  nm_prod   TEXT NOT NULL UNIQUE,
  hrg_jual  INTEGER NOT NULL CHECK (hrg_jual >= 0),
  stok      INTEGER NOT NULL DEFAULT 0 CHECK (stok >= 0)
);

CREATE TABLE resep (
  id_prod   TEXT NOT NULL REFERENCES produk (id_prod) ON DELETE CASCADE,
  id_bahan  TEXT NOT NULL REFERENCES bahan (id_bahan),
  takaran   REAL NOT NULL CHECK (takaran > 0),       -- per 1 unit produk
  PRIMARY KEY (id_prod, id_bahan)
);

CREATE TABLE produksi (
  id_prdk   TEXT PRIMARY KEY,
  tgl       TEXT NOT NULL,
  jumlah    INTEGER NOT NULL CHECK (jumlah > 0),
  hpp_unit  INTEGER NOT NULL CHECK (hpp_unit >= 0),
  id_prod   TEXT NOT NULL REFERENCES produk (id_prod),
  id_user   TEXT NOT NULL REFERENCES pengguna (id_user)
);

CREATE TABLE penjualan (
  id_jual   TEXT PRIMARY KEY,
  tgl       TEXT NOT NULL,
  total     INTEGER NOT NULL DEFAULT 0,
  id_user   TEXT NOT NULL REFERENCES pengguna (id_user)
);

CREATE TABLE detail (
  id_jual   TEXT NOT NULL REFERENCES penjualan (id_jual),
  id_prod   TEXT NOT NULL REFERENCES produk (id_prod),
  jumlah    INTEGER NOT NULL CHECK (jumlah > 0),
  harga     INTEGER NOT NULL CHECK (harga >= 0),     -- harga per unit pada transaksi
  PRIMARY KEY (id_jual, id_prod)
);

CREATE INDEX idx_pembelian_bahan ON pembelian (id_bahan);
CREATE INDEX idx_produksi_prod ON produksi (id_prod, tgl);
CREATE INDEX idx_penjualan_tgl ON penjualan (tgl);
CREATE INDEX idx_detail_prod ON detail (id_prod);
