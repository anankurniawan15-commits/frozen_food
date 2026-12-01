import { useState, type FormEvent } from 'react';
import { useAuth } from '../lib/auth';
import { Icon } from '../icons';
import { Field, Logo, Notice } from '../ui';

const DEMO = [
  { u: 'rafli', nama: 'Rafli', role: 'Pemilik' },
  { u: 'raihan', nama: 'Raihan', role: 'Karyawan' },
  { u: 'syahdu', nama: 'Syahdu', role: 'Karyawan' },
];

export default function Login() {
  const { login } = useAuth();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError('');
    const ok = await login(username, password);
    setBusy(false);
    if (ok) window.location.hash = '#/ringkasan';
    else setError('Username atau kata sandi salah.');
  }

  return (
    <div className="auth">
      <svg className="auth-shape" viewBox="0 0 600 600" aria-hidden>
        <path d="M60 40h440v150H230v80h230v150H230v140H60z" fill="#F5B400" />
      </svg>
      <svg className="auth-shape two" viewBox="0 0 200 200" aria-hidden>
        <circle cx="100" cy="100" r="100" fill="#FF8A3D" />
      </svg>
      <a href="#/" className="auth-back">
        <Icon name="back" size={16} /> Beranda
      </a>
      <main className="auth-main">
        <form className="auth-form" onSubmit={submit}>
          <a href="#/" className="auth-logo">
            <Logo />
            <span className="wordmark">
              Frozen<em>Food</em>
            </span>
          </a>
          <h1>Login</h1>
          <p className="muted">Gunakan akun yang terdaftar di tabel Pengguna.</p>
          <Field label="Username">
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              autoComplete="username"
              autoFocus
              required
            />
          </Field>
          <Field label="Kata sandi">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </Field>
          {error && <Notice kind="error">{error}</Notice>}
          <button className="btn orange caps lg block" disabled={busy}>
            {busy ? 'Memeriksa…' : 'Masuk'}
          </button>

          <div className="demo">
            <div className="demo-title">
              Akun data contoh <span className="muted">· kata sandi = username + 123</span>
            </div>
            <div className="demo-list">
              {DEMO.map((d) => (
                <button
                  type="button"
                  key={d.u}
                  className={'demo-pick' + (username === d.u ? ' on' : '')}
                  onClick={() => {
                    setUsername(d.u);
                    setPassword(d.u + '123');
                  }}
                >
                  <span className={'avatar sm ' + (d.role === 'Pemilik' ? 'owner' : '')}>{d.nama[0]}</span>
                  <span>
                    <b>{d.nama}</b>
                    <small>{d.role}</small>
                  </span>
                </button>
              ))}
            </div>
          </div>
        </form>
      </main>
    </div>
  );
}
