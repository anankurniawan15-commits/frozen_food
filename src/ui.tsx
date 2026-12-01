import { useEffect, useState, type ReactNode } from 'react';
import { Icon, type IconName } from './icons';

export function Logo() {
  return (
    <span className="logo" aria-hidden>
      <svg viewBox="0 0 32 32" width="20" height="20">
        <path d="M16 5v22M6.5 10.5l19 11M6.5 21.5l19-11M12.5 6.5 16 9l3.5-2.5M12.5 25.5 16 23l3.5 2.5" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    </span>
  );
}

export function StatCard({
  icon,
  color,
  label,
  value,
  sub,
  negative,
}: {
  icon: IconName;
  color: string;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  negative?: boolean;
}) {
  return (
    <div className={'stat ' + color}>
      <span className="stat-icon">
        <Icon name={icon} size={20} />
      </span>
      <span className="stat-label">{label}</span>
      <span className={'stat-value' + (negative ? ' neg' : '')}>{value}</span>
      {sub && <span className="stat-sub">{sub}</span>}
    </div>
  );
}

export function PageHead({ title, desc, actions }: { title: string; desc?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="page-head">
      <div>
        <h1>{title}</h1>
        {desc && <p className="lede">{desc}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </header>
  );
}

export function Panel({
  title,
  aside,
  children,
  flush,
}: {
  title?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  flush?: boolean;
}) {
  return (
    <section className={'panel' + (flush ? ' flush' : '')}>
      {(title || aside) && (
        <div className="panel-head">
          {title && <h2>{title}</h2>}
          {aside && <div className="panel-aside">{aside}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  children,
  wide,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  wide?: boolean;
}) {
  return (
    <label className={'field' + (wide ? ' wide' : '')}>
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  );
}

export function Notice({ kind, children }: { kind: 'error' | 'ok' | 'warn' | 'info'; children: ReactNode }) {
  return (
    <div className={'notice ' + kind} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

/** Pesan hasil aksi yang hilang sendiri. */
export function useFlash() {
  const [flash, setFlash] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  useEffect(() => {
    if (flash?.kind !== 'ok') return;
    const t = setTimeout(() => setFlash(null), 4000);
    return () => clearTimeout(t);
  }, [flash]);
  const node = flash ? <Notice kind={flash.kind}>{flash.text}</Notice> : null;
  return {
    node,
    ok: (text: string) => setFlash({ kind: 'ok', text }),
    error: (e: unknown) => setFlash({ kind: 'error', text: e instanceof Error ? e.message : String(e) }),
    clear: () => setFlash(null),
  };
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="empty">{children}</p>;
}

export function StockBadge({ stok, min }: { stok: number; min: number }) {
  if (stok < min) return <span className="badge bad">Di bawah minimum</span>;
  if (stok < min * 1.5) return <span className="badge warn">Menipis</span>;
  return <span className="badge ok">Aman</span>;
}

export function Readonly({ role }: { role: string }) {
  return (
    <Notice kind="info">
      Anda masuk sebagai <b>{role}</b>. Data di halaman ini hanya bisa diubah oleh Pemilik.
    </Notice>
  );
}
