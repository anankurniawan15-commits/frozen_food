// Gaya angka akuntansi: dua desimal, mis. "Rp. 30.000,00".
const rupiahFmt = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const bulatFmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });
const pct2Fmt = new Intl.NumberFormat('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const qtyFmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 3 });
const pctFmt = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 });
const dateFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
const monthFmt = new Intl.DateTimeFormat('id-ID', { month: 'long', year: 'numeric' });

export const rp = (n: number | null | undefined) => 'Rp. ' + rupiahFmt.format(Number(n ?? 0));
export const num = (n: number | null | undefined) => rupiahFmt.format(Number(n ?? 0));
export const bulat = (n: number | null | undefined) => bulatFmt.format(Math.round(Number(n ?? 0)));
export const pct2 = (n: number) => pct2Fmt.format(n) + '%';
export const qty = (n: number | null | undefined) => qtyFmt.format(Number(n ?? 0));
export const pct = (n: number) => pctFmt.format(n) + '%';

export function tgl(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return dateFmt.format(new Date(y, m - 1, d));
}

export function bulan(ym: string) {
  const [y, m] = ym.split('-').map(Number);
  return monthFmt.format(new Date(y, m - 1, 1));
}

export function today() {
  const d = new Date();
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Menerima "0,5" maupun "0.5" dan "35.000" sebagai bilangan. */
export function parseNum(s: string, opts: { thousands?: boolean } = {}): number {
  let t = s.trim().replace(/\s/g, '');
  if (opts.thousands) t = t.replace(/\./g, '');
  t = t.replace(',', '.');
  if (t === '') return NaN;
  return Number(t);
}
