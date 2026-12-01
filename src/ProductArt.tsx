import { useFoto } from './lib/foto';
import fotoNugget from './assets/produk/nugget.jpg';
import fotoDimsum from './assets/produk/dimsum.jpg';
import fotoRisoles from './assets/produk/risoles.jpg';
import fotoBakso from './assets/produk/bakso.jpg';
import fotoSosis from './assets/produk/sosis-ayam.jpg';
import fotoPepperoni from './assets/produk/pepperoni.jpg';
import fotoSayap from './assets/produk/sayap-ayam.jpg';
import fotoSapi from './assets/produk/daging-sapi.jpg';

type Kind = 'nugget' | 'dimsum' | 'risoles' | 'bakso' | 'lumpia' | 'sosis' | 'pepperoni' | 'sayap' | 'sapi' | 'pack';

/** Foto produk bawaan. Lumpia belum punya foto, jadi memakai ilustrasi. */
const FOTO: Partial<Record<Kind, string>> = {
  nugget: fotoNugget,
  dimsum: fotoDimsum,
  risoles: fotoRisoles,
  bakso: fotoBakso,
  sosis: fotoSosis,
  pepperoni: fotoPepperoni,
  sayap: fotoSayap,
  sapi: fotoSapi,
};

export function kindOf(name: string): Kind {
  const n = name.toLowerCase();
  if (n.includes('nugget')) return 'nugget';
  if (n.includes('dimsum') || n.includes('siomay') || n.includes('shumai')) return 'dimsum';
  if (n.includes('risol')) return 'risoles';
  if (n.includes('bakso') || n.includes('pentol')) return 'bakso';
  if (n.includes('lumpia') || n.includes('spring')) return 'lumpia';
  if (n.includes('sosis') || n.includes('sausage')) return 'sosis';
  if (n.includes('pepperoni')) return 'pepperoni';
  if (n.includes('sayap') || n.includes('wing')) return 'sayap';
  if (n.includes('sapi') || n.includes('beef')) return 'sapi';
  return 'pack';
}

export const TINT: Record<Kind, string> = {
  nugget: '#FFF0D1',
  dimsum: '#E3F6EC',
  risoles: '#FFE6D8',
  bakso: '#E2EEFF',
  lumpia: '#F7ECD8',
  sosis: '#FFF0D1',
  pepperoni: '#FFE3E3',
  sayap: '#FFE6D8',
  sapi: '#FFE3E3',
  pack: '#E6F4FF',
};

function Plate() {
  return (
    <>
      <ellipse cx="120" cy="134" rx="94" ry="22" fill="#0B2545" opacity=".09" />
      <ellipse cx="120" cy="122" rx="96" ry="32" fill="#fff" />
      <ellipse cx="120" cy="120" rx="78" ry="24" fill="#F3EFE7" />
    </>
  );
}

function Nugget() {
  const blobs = [
    { x: 62, y: 86, r: -8 },
    { x: 116, y: 80, r: 6 },
    { x: 84, y: 106, r: 14 },
    { x: 136, y: 104, r: -12 },
  ];
  return (
    <>
      <Plate />
      {blobs.map((b, i) => (
        <g key={i} transform={`translate(${b.x} ${b.y}) rotate(${b.r} 20 14)`}>
          <path d="M2 18C-2 6 10-2 24 0c13 2 20 9 18 19-2 11-15 15-26 13C9 31 4 26 2 18z" fill="#E39A31" />
          <path d="M6 15C5 7 14 2 24 3c9 1 14 6 13 12" fill="none" stroke="#F7C870" strokeWidth="4" strokeLinecap="round" />
          <g fill="#B96F17">
            <circle cx="12" cy="20" r="1.6" />
            <circle cx="22" cy="24" r="1.4" />
            <circle cx="31" cy="18" r="1.5" />
            <circle cx="18" cy="12" r="1.2" />
            <circle cx="28" cy="27" r="1.2" />
          </g>
        </g>
      ))}
      <ellipse cx="184" cy="96" rx="22" ry="10" fill="#fff" stroke="#E7E0D3" strokeWidth="2" />
      <ellipse cx="184" cy="95" rx="15" ry="6" fill="#E8590C" />
      <ellipse cx="179" cy="93.5" rx="5" ry="1.6" fill="#FF922B" />
    </>
  );
}

function Siomay({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-24 2C-27-18-17-32 0-32s27 14 24 34C14 9-14 9-24 2z" fill="#F6E7C8" />
      <path d="M-24 2c10 6 38 6 48 0" fill="none" stroke="#E3CFA4" strokeWidth="2" />
      <path d="M-19-22c5 4 9-3 13 1s8-3 12 1 8-2 13 2l-1 6c-6-3-10 3-13-1s-8 2-12-1-8 3-12-1z" fill="#FFD43B" />
      <ellipse cx="0" cy="-27" rx="16" ry="6" fill="#F2D488" />
      <circle cx="0" cy="-28" r="5" fill="#F76707" />
      <circle cx="-1.5" cy="-29.5" r="1.6" fill="#FFA94D" />
    </g>
  );
}

function Dimsum() {
  return (
    <>
      <ellipse cx="120" cy="138" rx="96" ry="20" fill="#0B2545" opacity=".09" />
      <path d="M26 112v14c0 14 42 26 94 26s94-12 94-26v-14z" fill="#B9833F" />
      <path d="M26 118c0 14 42 26 94 26s94-12 94-26" fill="none" stroke="#9C6A2C" strokeWidth="2" />
      <ellipse cx="120" cy="112" rx="94" ry="28" fill="#D9A95E" />
      <ellipse cx="120" cy="112" rx="82" ry="22" fill="#EFD9A6" />
      <g stroke="#DCC07F" strokeWidth="2">
        <path d="M48 106h144M44 114h152M52 122h136" />
      </g>
      <Siomay x={92} y={104} />
      <Siomay x={150} y={104} />
      <Siomay x={121} y={124} s={1.05} />
      <path d="M200 70c-6-8 6-12 0-20M212 76c-6-8 6-12 0-20" fill="none" stroke="#9AA8B8" strokeWidth="3" strokeLinecap="round" opacity=".55" />
    </>
  );
}

function Crumbs() {
  return (
    <g fill="#B5651D">
      <circle cx="10" cy="6" r="1.5" />
      <circle cx="22" cy="12" r="1.3" />
      <circle cx="36" cy="5" r="1.6" />
      <circle cx="50" cy="13" r="1.4" />
      <circle cx="64" cy="7" r="1.5" />
      <circle cx="16" cy="17" r="1.2" />
      <circle cx="44" cy="18" r="1.2" />
      <circle cx="58" cy="19" r="1.3" />
    </g>
  );
}

function Risoles() {
  return (
    <>
      <Plate />
      <g transform="translate(46 80) rotate(-10)">
        <rect width="78" height="26" rx="13" fill="#D88A33" />
        <rect x="4" y="3" width="66" height="7" rx="3.5" fill="#F1B45C" />
        <Crumbs />
      </g>
      <g transform="translate(100 92) rotate(8)">
        <rect width="78" height="26" rx="13" fill="#D3812A" />
        <rect x="4" y="3" width="66" height="7" rx="3.5" fill="#EFAE55" />
        <Crumbs />
      </g>
      <g transform="translate(64 108) rotate(-4)">
        <path d="M0 13C0 6 6 0 13 0h33v26H13C6 26 0 20 0 13z" fill="#DB8D36" />
        <rect x="4" y="3" width="40" height="7" rx="3.5" fill="#F3B862" />
        <ellipse cx="46" cy="13" rx="7" ry="13" fill="#FFF2D2" />
        <circle cx="45" cy="8" r="2" fill="#F76707" />
        <circle cx="48" cy="15" r="2" fill="#40C057" />
        <circle cx="44" cy="19" r="1.6" fill="#F76707" />
        <circle cx="47" cy="5" r="1.4" fill="#40C057" />
      </g>
      <path d="M150 128c6-4 14-4 20 0" stroke="#69DB7C" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M160 126l4-12" stroke="#2F9E44" strokeWidth="3" strokeLinecap="round" />
    </>
  );
}

function Bakso() {
  const balls = [
    { x: 92, y: 92 },
    { x: 124, y: 86 },
    { x: 152, y: 94 },
    { x: 108, y: 104 },
    { x: 140, y: 106 },
  ];
  return (
    <>
      <ellipse cx="120" cy="150" rx="70" ry="12" fill="#0B2545" opacity=".1" />
      <path d="M34 96c0 34 38 54 86 54s86-20 86-54z" fill="#1C7ED6" />
      <path d="M44 112c8 6 20 10 32 12M164 124c12-2 24-6 32-12" stroke="#74C0FC" strokeWidth="3" strokeLinecap="round" fill="none" />
      <ellipse cx="120" cy="96" rx="86" ry="22" fill="#1971C2" />
      <ellipse cx="120" cy="96" rx="78" ry="17" fill="#D9A15E" />
      <path d="M58 96c10-6 18 6 28 0s18 6 28 0 18 6 28 0 18 6 28 0" stroke="#FFE066" strokeWidth="3" fill="none" strokeLinecap="round" />
      {balls.map((b, i) => (
        <g key={i}>
          <circle cx={b.x} cy={b.y} r="15" fill="#8D6E5A" />
          <circle cx={b.x - 4} cy={b.y - 5} r="5" fill="#B0917D" />
          <circle cx={b.x + 5} cy={b.y + 4} r="1.6" fill="#6F5443" />
        </g>
      ))}
      <g fill="#40C057">
        <rect x="80" y="100" width="7" height="4" rx="2" />
        <rect x="132" y="96" width="7" height="4" rx="2" transform="rotate(20 135 98)" />
        <rect x="160" y="104" width="7" height="4" rx="2" />
        <rect x="116" y="112" width="6" height="4" rx="2" />
      </g>
      <path d="M100 58c-7-9 7-13 0-22M120 54c-7-9 7-13 0-22M140 58c-7-9 7-13 0-22" fill="none" stroke="#9AA8B8" strokeWidth="3" strokeLinecap="round" opacity=".5" />
    </>
  );
}

function Roll({ x, y, r, cut }: { x: number; y: number; r: number; cut?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${r})`}>
      <rect width="92" height="24" rx="12" fill="#E2A145" />
      <rect x="6" y="3" width="80" height="6" rx="3" fill="#F7CD7E" />
      <path d="M22 2l-6 20M44 2l-6 20M66 2l-6 20" stroke="#C47A22" strokeWidth="2" strokeLinecap="round" />
      {cut && (
        <>
          <ellipse cx="88" cy="12" rx="8" ry="12" fill="#E2A145" />
          <ellipse cx="88" cy="12" rx="6" ry="9.5" fill="#FFF1CC" />
          <path d="M85 7l5 3M84 13l6-2M86 17l4 1" stroke="#40C057" strokeWidth="2" strokeLinecap="round" />
          <circle cx="89" cy="15" r="1.6" fill="#F76707" />
        </>
      )}
    </g>
  );
}

function Lumpia() {
  return (
    <>
      <Plate />
      <Roll x={56} y={82} r={-6} />
      <Roll x={74} y={102} r={-6} cut />
      <Roll x={48} y={114} r={-6} />
      <ellipse cx="186" cy="100" rx="20" ry="9" fill="#fff" stroke="#E7E0D3" strokeWidth="2" />
      <ellipse cx="186" cy="99" rx="13" ry="5" fill="#C2255C" />
      <circle cx="183" cy="98" r="1.4" fill="#FF8787" />
      <circle cx="190" cy="100" r="1.2" fill="#FF8787" />
    </>
  );
}

function Pack() {
  return (
    <>
      <ellipse cx="120" cy="146" rx="70" ry="12" fill="#0B2545" opacity=".1" />
      <path d="M62 44h116l-6 100H68z" fill="#339AF0" />
      <path d="M62 44h116l-2 16H64z" fill="#1C7ED6" />
      <rect x="82" y="74" width="76" height="46" rx="8" fill="#fff" />
      <g stroke="#1C7ED6" strokeWidth="3.5" strokeLinecap="round">
        <path d="M120 82v30M107 89l26 16M107 105l26-16" />
      </g>
      <path d="M72 128h96" stroke="#A5D8FF" strokeWidth="3" strokeLinecap="round" />
    </>
  );
}

const ART: Record<Kind, () => JSX.Element> = {
  nugget: Nugget,
  dimsum: Dimsum,
  risoles: Risoles,
  bakso: Bakso,
  lumpia: Lumpia,
  sosis: Pack,
  pepperoni: Pack,
  sayap: Pack,
  sapi: Pack,
  pack: Pack,
};

export function ProductArt({ name }: { name: string }) {
  const A = ART[kindOf(name)];
  return (
    <svg viewBox="0 0 240 170" role="img" aria-label={`Ilustrasi ${name}`}>
      <A />
    </svg>
  );
}

/** Urutan: foto unggahan Pemilik, foto bawaan sesuai jenis, lalu ilustrasi. */
export function ProductImage({ id, name, className = '' }: { id: string; name: string; className?: string }) {
  const kind = kindOf(name);
  const src = useFoto(id) ?? FOTO[kind];
  return (
    <div className={'pimg ' + className} style={{ background: TINT[kind] }}>
      {src ? <img src={src} alt={name} loading="lazy" decoding="async" /> : <ProductArt name={name} />}
    </div>
  );
}
