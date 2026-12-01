import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { one } from '../db/db';

export type User = { id_user: string; nama: string; username: string; role: 'Pemilik' | 'Karyawan' };

const SESSION_KEY = 'ff-hpp:user';

export async function hashPassword(username: string, password: string) {
  const data = new TextEncoder().encode(`${username}:${password}`);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function findUser(id: string) {
  return one<User>('SELECT id_user, nama, username, role FROM pengguna WHERE id_user = ?', [id]);
}

function restore(): User | null {
  try {
    const id = sessionStorage.getItem(SESSION_KEY);
    return id ? findUser(id) ?? null : null;
  } catch {
    return null;
  }
}

type AuthCtx = {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  refresh: () => void;
};

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(restore);

  const login = useCallback(async (username: string, password: string) => {
    const u = username.trim().toLowerCase();
    const hash = await hashPassword(u, password);
    const found = one<User>(
      'SELECT id_user, nama, username, role FROM pengguna WHERE username = ? AND password = ?',
      [u, hash],
    );
    if (!found) return false;
    try {
      sessionStorage.setItem(SESSION_KEY, found.id_user);
    } catch {
      /* sesi hanya di memori */
    }
    setUser(found);
    return true;
  }, []);

  const logout = useCallback(() => {
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      /* abaikan */
    }
    setUser(null);
  }, []);

  const refresh = useCallback(() => {
    setUser((u) => (u ? findUser(u.id_user) ?? null : null));
  }, []);

  return <Ctx.Provider value={{ user, login, logout, refresh }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error('AuthProvider tidak ditemukan');
  return c;
}

/** Hanya dipanggil di halaman yang sudah melewati login. */
export function useUser(): User {
  const { user } = useAuth();
  if (!user) throw new Error('Belum masuk');
  return user;
}
