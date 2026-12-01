import { createRoot } from 'react-dom/client';
import { openDatabase } from './db/db';
import { AuthProvider } from './lib/auth';
import App from './App';
import './styles.css';
import './theme.css';

const root = createRoot(document.getElementById('root')!);

openDatabase()
  .then(() => {
    root.render(
      <AuthProvider>
        <App />
      </AuthProvider>,
    );
  })
  .catch((e) => {
    root.render(
      <div className="boot-error">
        <h1>Basis data gagal dimuat</h1>
        <p>{e instanceof Error ? e.message : String(e)}</p>
        <p>Coba muat ulang halaman. Jika masih gagal, gunakan peramban versi terbaru.</p>
      </div>,
    );
  });
