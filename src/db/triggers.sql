-- Aturan stok (Saran no. 2 pada laporan) dan kebijakan harga (Saran no. 3:
-- HPP memakai harga pembelian terakhir). Dipasang setelah data contoh dimuat.

-- Pembelian menambah stok bahan dan memperbarui harga bahan ke harga terakhir.
CREATE TRIGGER trg_pembelian_masuk AFTER INSERT ON pembelian
BEGIN
  UPDATE bahan
     SET stok  = ROUND(stok + NEW.jumlah, 3),
         harga = NEW.harga
   WHERE id_bahan = NEW.id_bahan;
END;

-- Produksi hanya boleh untuk produk yang sudah punya resep.
CREATE TRIGGER trg_produksi_cek_resep BEFORE INSERT ON produksi
WHEN NOT EXISTS (SELECT 1 FROM resep WHERE id_prod = NEW.id_prod)
BEGIN
  SELECT RAISE(ABORT, 'Produk belum memiliki resep');
END;

-- Produksi mengurangi stok bahan sesuai takaran x jumlah, lalu menambah stok produk.
-- Jika ada bahan yang kurang, CHECK (stok >= 0) pada tabel bahan membatalkan transaksi.
CREATE TRIGGER trg_produksi_jalan AFTER INSERT ON produksi
BEGIN
  UPDATE bahan
     SET stok = ROUND(stok - NEW.jumlah * (SELECT r.takaran FROM resep r
                                            WHERE r.id_prod = NEW.id_prod
                                              AND r.id_bahan = bahan.id_bahan), 3)
   WHERE id_bahan IN (SELECT id_bahan FROM resep WHERE id_prod = NEW.id_prod);
  UPDATE produk SET stok = stok + NEW.jumlah WHERE id_prod = NEW.id_prod;
END;

-- Penjualan tidak boleh melebihi stok produk.
CREATE TRIGGER trg_detail_cek_stok BEFORE INSERT ON detail
WHEN (SELECT stok FROM produk WHERE id_prod = NEW.id_prod) < NEW.jumlah
BEGIN
  SELECT RAISE(ABORT, 'Stok produk tidak mencukupi');
END;

-- Setiap baris detail mengurangi stok produk dan menambah total penjualan.
CREATE TRIGGER trg_detail_keluar AFTER INSERT ON detail
BEGIN
  UPDATE produk SET stok = stok - NEW.jumlah WHERE id_prod = NEW.id_prod;
  UPDATE penjualan SET total = total + NEW.jumlah * NEW.harga WHERE id_jual = NEW.id_jual;
END;
