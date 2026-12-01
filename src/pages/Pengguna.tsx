import { useState, type FormEvent } from 'react';
import { nextId, one, transaction, useQuery } from '../db/db';
import { hashPassword, useAuth, useUser } from '../lib/auth';
import { Field, PageHead, Panel, useFlash } from '../ui';

type Pengguna = {
  id_user: string;
  nama: string;
  username: string;
  role: 'Pemilik' | 'Karyawan';
  n_beli: number;
  n_prdk: number;
  n_jual: number;
};

const blank = { id_user: '', nama: '', username: '', password: '', role: 'Karyawan' as 'Pemilik' | 'Karyawan' };

export default function Pengguna() {
  const me = useUser();
  const { refresh } = useAuth();
  const flash = useFlash();
  const [f, setF] = useState(blank);
  const editing = f.id_user !== '';

  const rows = useQuery<Pengguna>(
    `SELECT u.id_user, u.nama, u.username, u.role,
            (SELECT COUNT(*) FROM pembelian WHERE id_user = u.id_user) AS n_beli,
            (SELECT COUNT(*) FROM produksi  WHERE id_user = u.id_user) AS n_prdk,
            (SELECT COUNT(*) FROM penjualan WHERE id_user = u.id_user) AS n_jual
       FROM pengguna u ORDER BY u.id_user`,
  );

  async function save(e: FormEvent) {
    e.preventDefault();
    const username = f.username.trim().toLowerCase();
    if (!f.nama.trim() || !username) return flash.error('Nama dan username wajib diisi.');
    if (!/^[a-z0-9._-]{3,}$/.test(username))
      return flash.error('Username minimal 3 karakter: huruf kecil, angka, titik, garis bawah, atau strip.');
    if (!editing && f.password.length < 6) return flash.error('Kata sandi minimal 6 karakter.');
    if (editing && f.password && f.password.length < 6) return flash.error('Kata sandi minimal 6 karakter.');
    if (editing && f.id_user === me.id_user && f.role !== 'Pemilik')
      return flash.error('Anda tidak bisa menurunkan peran akun sendiri.');

    const hash = f.password ? await hashPassword(username, f.password) : null;
    try {
      transaction((run) => {
        if (editing) {
          const old = one<{ username: string }>('SELECT username FROM pengguna WHERE id_user=?', [f.id_user]);
          if (old && old.username !== username && !hash)
            throw new Error('Mengganti username juga memerlukan kata sandi baru.');
          run('UPDATE pengguna SET nama=?, username=?, role=? WHERE id_user=?', [f.nama.trim(), username, f.role, f.id_user]);
          if (hash) run('UPDATE pengguna SET password=? WHERE id_user=?', [hash, f.id_user]);
        } else {
          run('INSERT INTO pengguna VALUES (?,?,?,?,?)', [
            nextId('pengguna', 'id_user', 'U', 2),
            f.nama.trim(),
            username,
            hash,
            f.role,
          ]);
        }
      });
      flash.ok(editing ? 'Data pengguna diperbarui.' : `Akun ${username} dibuat.`);
      setF(blank);
      refresh();
    } catch (err) {
      flash.error(err);
    }
  }

  function remove() {
    if (f.id_user === me.id_user) return flash.error('Anda tidak bisa menghapus akun sendiri.');
    if (!confirm(`Hapus akun ${f.username}?`)) return;
    try {
      transaction((run) => run('DELETE FROM pengguna WHERE id_user=?', [f.id_user]));
      flash.ok('Akun dihapus.');
      setF(blank);
    } catch (err) {
      flash.error(err);
    }
  }

  return (
    <>
      <PageHead title="Pengguna" desc="Pemilik mengelola data master; Karyawan mencatat pembelian, produksi, dan penjualan." />
      <div className="split">
        <Panel flush title={`${rows.length} akun`}>
          <table>
            <thead>
              <tr>
                <th>Kode</th>
                <th>Nama</th>
                <th>Peran</th>
                <th className="r">Beli</th>
                <th className="r">Produksi</th>
                <th className="r">Jual</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr
                  key={u.id_user}
                  className={'pick' + (f.id_user === u.id_user ? ' selected' : '')}
                  onClick={() => {
                    flash.clear();
                    setF({ id_user: u.id_user, nama: u.nama, username: u.username, password: '', role: u.role });
                  }}
                >
                  <td className="mono">{u.id_user}</td>
                  <td>
                    {u.nama} {u.id_user === me.id_user && <span className="muted">(Anda)</span>}
                    <div className="sub mono">{u.username}</div>
                  </td>
                  <td>
                    <span className={'tag ' + (u.role === 'Pemilik' ? 'owner' : '')}>{u.role}</span>
                  </td>
                  <td className="r num">{u.n_beli}</td>
                  <td className="r num">{u.n_prdk}</td>
                  <td className="r num">{u.n_jual}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
        <Panel title={editing ? `Ubah ${f.id_user}` : 'Akun baru'}>
          <form className="form" onSubmit={save}>
            <Field label="Nama" wide>
              <input value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} />
            </Field>
            <Field label="Username">
              <input value={f.username} autoComplete="off" onChange={(e) => setF({ ...f, username: e.target.value })} />
            </Field>
            <Field label="Peran">
              <select value={f.role} onChange={(e) => setF({ ...f, role: e.target.value as typeof f.role })}>
                <option>Karyawan</option>
                <option>Pemilik</option>
              </select>
            </Field>
            <Field label={editing ? 'Kata sandi baru' : 'Kata sandi'} hint={editing ? 'Kosongkan jika tidak diganti' : undefined} wide>
              <input
                type="password"
                autoComplete="new-password"
                value={f.password}
                onChange={(e) => setF({ ...f, password: e.target.value })}
              />
            </Field>
            {flash.node}
            <div className="form-actions wide">
              <button className="btn primary">{editing ? 'Simpan' : 'Buat akun'}</button>
              {editing && (
                <>
                  <button type="button" className="btn" onClick={() => setF(blank)}>
                    Batal
                  </button>
                  <button type="button" className="btn danger push" onClick={remove}>
                    Hapus
                  </button>
                </>
              )}
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}
