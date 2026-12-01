import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from './lib/auth';
import { useQuery } from './db/db';
import { Icon, type IconName } from './icons';
import { Logo } from './ui';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Ringkasan from './pages/Ringkasan';
import Bahan from './pages/Bahan';
import Produk from './pages/Produk';
import Pengguna from './pages/Pengguna';
import Pembelian from './pages/Pembelian';
import Produksi from './pages/Produksi';
import Penjualan from './pages/Penjualan';
import Laporan from './pages/Laporan';
import Kueri from './pages/Kueri';
import Konsol from './pages/Konsol';

type Route = { path: string; label: string; icon: IconName; group: string; page: () => ReactNode; ownerOnly?: boolean };

const ROUTES: Route[] = [
  { path: 'ringkasan', label: 'Ringkasan', icon: 'home', group: '', page: () => <Ringkasan /> },
  { path: 'pembelian', label: 'Pembelian bahan', icon: 'truck', group: 'Pencatatan', page: () => <Pembelian /> },
  { path: 'produksi', label: 'Produksi', icon: 'flame', group: 'Pencatatan', page: () => <Produksi /> },
  { path: 'penjualan', label: 'Penjualan', icon: 'receipt', group: 'Pencatatan', page: () => <Penjualan /> },
  { path: 'bahan', label: 'Bahan baku', icon: 'package', group: 'Data master', page: () => <Bahan /> },
  { path: 'produk', label: 'Produk & resep', icon: 'tag', group: 'Data master', page: () => <Produk /> },
  { path: 'pengguna', label: 'Pengguna', icon: 'users', group: 'Data master', page: () => <Pengguna />, ownerOnly: true },
  { path: 'laporan', label: 'Laporan & HPP', icon: 'chart', group: 'Analisis', page: () => <Laporan /> },
  { path: 'kueri', label: 'Kueri relasional', icon: 'database', group: 'Analisis', page: () => <Kueri /> },
  { path: 'konsol', label: 'Konsol SQL', icon: 'terminal', group: 'Analisis', page: () => <Konsol />, ownerOnly: true },
];

function useHashPath() {
  const read = () => window.location.hash.replace(/^#\/?/, '').split('?')[0];
  const [path, setPath] = useState(read);
  useEffect(() => {
    const on = () => setPath(read());
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return path;
}

export default function App() {
  const { user, logout } = useAuth();
  const path = useHashPath();
  const [navOpen, setNavOpen] = useState(false);
  const lowStock = useQuery<{ n: number }>('SELECT COUNT(*) AS n FROM bahan WHERE stok < stok_min')[0]?.n ?? 0;

  useEffect(() => {
    setNavOpen(false);
    window.scrollTo(0, 0);
  }, [path]);

  if (!user) return path === 'masuk' ? <Login /> : <Landing />;

  const visible = ROUTES.filter((r) => !r.ownerOnly || user.role === 'Pemilik');
  const route = visible.find((r) => r.path === path) ?? visible[0];
  const groups = [...new Set(visible.map((r) => r.group))];

  return (
    <div className={'shell' + (navOpen ? ' nav-open' : '')}>
      <aside className="sidebar">
        <a className="brand" href="#/ringkasan">
          <Logo />
          <span className="wordmark">
            Frozen<em>Food</em>
          </span>
        </a>
        <nav>
          {groups.map((g) => (
            <div className="nav-group" key={g || 'root'}>
              {g && <div className="nav-title">{g}</div>}
              {visible
                .filter((r) => r.group === g)
                .map((r) => (
                  <a
                    key={r.path}
                    href={'#/' + r.path}
                    className={r.path === route.path ? 'active' : undefined}
                    aria-current={r.path === route.path ? 'page' : undefined}
                  >
                    <Icon name={r.icon} />
                    <span>{r.label}</span>
                    {r.path === 'bahan' && lowStock > 0 && (
                      <span className="nav-count" title={`${lowStock} bahan di bawah stok minimum`}>
                        {lowStock}
                      </span>
                    )}
                  </a>
                ))}
            </div>
          ))}
        </nav>
        <div className="who">
          <span className={'avatar ' + (user.role === 'Pemilik' ? 'owner' : '')}>{user.nama[0]}</span>
          <div>
            <b>{user.nama}</b>
            <small>{user.role}</small>
          </div>
          <button
            className="icon-btn"
            onClick={() => {
              logout();
              window.location.hash = '#/';
            }}
            title="Keluar"
            aria-label="Keluar"
          >
            <Icon name="logout" />
          </button>
        </div>
      </aside>
      <div className="topbar">
        <button className="icon-btn" onClick={() => setNavOpen((o) => !o)} aria-expanded={navOpen} aria-label="Menu">
          <Icon name="menu" />
        </button>
        <span className="topbar-title">{route.label}</span>
      </div>
      <main className="content" onClick={() => navOpen && setNavOpen(false)}>
        <div className="crumb">
          <a href="#/ringkasan" aria-label="Ringkasan">
            <Icon name="home" size={14} />
          </a>
          <span>/</span>
          <span>{route.group || 'Dashboard'}</span>
          {route.group && (
            <>
              <span>/</span>
              <b>{route.label}</b>
            </>
          )}
        </div>
        {route.page()}
      </main>
    </div>
  );
}
