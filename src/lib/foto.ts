import { useSyncExternalStore } from 'react';

// Foto produk unggahan Pemilik. Disimpan terpisah dari basis data agar
// skema 8 tabel tetap sama dengan laporan.
const KEY = 'ff-hpp:foto:v1';
const listeners = new Set<() => void>();
let cache: Record<string, string> = read();

function read(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}');
  } catch {
    return {};
  }
}

function write(next: Record<string, string>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    throw new Error('Penyimpanan peramban penuh. Coba foto yang lebih kecil.');
  }
  cache = next;
  listeners.forEach((l) => l());
}

export function useFoto(id: string): string | undefined {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => cache[id],
  );
}

export function removeFoto(id: string) {
  const next = { ...cache };
  delete next[id];
  write(next);
}

/** Memperkecil gambar ke sisi terpanjang 480px dan menyimpannya sebagai JPEG. */
export async function saveFoto(id: string, file: File) {
  if (!file.type.startsWith('image/')) throw new Error('Berkas harus berupa gambar.');
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error('Gambar tidak bisa dibaca.'));
      i.src = url;
    });
    const scale = Math.min(1, 480 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.round(img.width * scale);
    c.height = Math.round(img.height * scale);
    c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
    write({ ...cache, [id]: c.toDataURL('image/jpeg', 0.82) });
  } finally {
    URL.revokeObjectURL(url);
  }
}
