import { all } from '../db/db';

export type KomponenHpp = {
  id_bahan: string;
  nm_bahan: string;
  satuan: string;
  takaran: number;
  harga: number;
  stok: number;
  biaya: number;
};

/** HPP per unit = Σ (takaran bahan × harga bahan), memakai harga bahan saat ini. */
export function komponenHpp(idProd: string): KomponenHpp[] {
  return all<KomponenHpp>(
    `SELECT b.id_bahan, b.nm_bahan, b.satuan, r.takaran, b.harga, b.stok,
            r.takaran * b.harga AS biaya
       FROM resep r JOIN bahan b ON b.id_bahan = r.id_bahan
      WHERE r.id_prod = ?
      ORDER BY biaya DESC`,
    [idProd],
  );
}

export const totalHpp = (k: KomponenHpp[]) => Math.round(k.reduce((s, x) => s + x.biaya, 0));

/** SQL HPP saat ini untuk setiap produk, dipakai di beberapa halaman. */
export const HPP_PRODUK_SQL = `
  SELECT p.id_prod, p.nm_prod, p.hrg_jual, p.stok,
         ROUND(COALESCE(SUM(r.takaran * b.harga), 0)) AS hpp,
         COUNT(r.id_bahan) AS n_bahan
    FROM produk p
    LEFT JOIN resep r ON r.id_prod = p.id_prod
    LEFT JOIN bahan b ON b.id_bahan = r.id_bahan
   GROUP BY p.id_prod
   ORDER BY p.id_prod`;

export type HppProduk = {
  id_prod: string;
  nm_prod: string;
  hrg_jual: number;
  stok: number;
  hpp: number;
  n_bahan: number;
};

/**
 * HPP per unit untuk barang yang terjual pada detail d / penjualan j:
 * HPP produksi terakhir sebelum tanggal jual; jika belum pernah diproduksi,
 * jatuh ke HPP resep dengan harga bahan saat ini.
 */
export const HPP_TERJUAL_SQL = `COALESCE(
    (SELECT pr.hpp_unit FROM produksi pr
      WHERE pr.id_prod = d.id_prod AND pr.tgl <= j.tgl
      ORDER BY pr.tgl DESC, pr.id_prdk DESC LIMIT 1),
    (SELECT ROUND(SUM(r.takaran * b.harga)) FROM resep r
       JOIN bahan b ON b.id_bahan = r.id_bahan WHERE r.id_prod = d.id_prod), 0)`;
