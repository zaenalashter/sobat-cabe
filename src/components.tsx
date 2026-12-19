import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { isDarkNow, setTheme, useTheme } from './lib/theme';
import type { Planting, Source, Task } from './lib/types';
import { CAT } from './lib/schedule';
import type { Block } from './data/guide';
import { fmtShort, relative } from './lib/date';
import { actions, useStore } from './lib/store';
import { buildICS, downloadICS } from './lib/ics';
import { dismissToast, toast, useToast } from './lib/toast';
import { codeTone } from './data/actives';

const SRC: Record<Source, { label: string; cls: string }> = {
  SOP: { label: 'SOP ASLI', cls: 'b-sop' },
  SARAN: { label: 'SARAN', cls: 'b-saran' },
  '920': { label: '920 MDPL', cls: 'b-920' }
};

/** Lencana kode cara kerja (IRAC/FRAC); warna sama = keluarga sama. */
export const Code = ({ c }: { c: string }) => <span className={'code ' + codeTone(c)}>{c}</span>;

export const Badge = ({ s }: { s: Source }) => <span className={'badge ' + SRC[s].cls}>{SRC[s].label}</span>;

export function PageHead({ kicker, title, back, children }: { kicker?: string; title: string; back?: { to: string; label: string }; children?: ReactNode }) {
  const theme = useTheme();
  const dark = isDarkNow(theme);
  return (
    <header className="hero">
      <button className="theme-btn" onClick={() => setTheme(dark ? 'light' : 'dark')} aria-label={dark ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}>
        {dark ? '☀' : '☾'}
      </button>
      {back && <Link to={back.to} className="back">‹ {back.label}</Link>}
      {kicker && <div className="kicker">{kicker}</div>}
      <h1>{title}</h1>
      {children}
    </header>
  );
}

const ICONS: Record<string, string> = {
  home: 'M3 11.5 12 4l9 7.5M5.5 10v9.5h13V10',
  sprout: 'M12 21v-8m0 0c0-4 3-6 7-6 0 4-3 6-7 6zm0 2c0-3-2.5-5-6-5 0 3 2.5 5 6 5z',
  cart: 'M3 4h2l2.4 11h10.2L20 8H6.5M9 20h.01M17 20h.01',
  book: 'M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21.5zM8 7h8',
  sliders: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 5v4M6 15v4',
  flask: 'M9 3h6M10 3v6l-5.5 9.5A1.7 1.7 0 0 0 6 21h12a1.7 1.7 0 0 0 1.5-2.5L14 9V3M7.5 15h9',
  stetho: 'M11 3a7 7 0 1 0 4.9 12l4.6 4.6M8 10h6M11 7v6',
  calc: 'M6 3h12v18H6zM9 7h6M9 12h.01M12 12h.01M15 12h.01M9 16h.01M12 16h.01M15 16h.01',
  alert: 'M12 4 2.8 19.5h18.4zM12 10v4M12 17h.01',
  chev: 'M9 6l6 6-6 6'
};
export const Icon = ({ n }: { n: keyof typeof ICONS }) => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={ICONS[n]} /></svg>
);

export function TaskCard({
  task, done, onToggle, planting, today, showDate = true
}: { task: Task; done: boolean; onToggle: () => void; planting?: string; today: string; showDate?: boolean }) {
  const [open, setOpen] = useState(false);
  const c = CAT[task.cat];
  const overdue = !done && task.date < today;
  return (
    <article className={'task' + (done ? ' done' : '') + (overdue ? ' late' : '')} style={{ ['--c' as string]: c.color }}>
      <div className="task-row">
        <button className="check" onClick={onToggle} aria-label={done ? 'Tandai belum selesai' : 'Tandai selesai'} aria-pressed={done}>
          {done ? '✓' : ''}
        </button>
        <button className="task-main" onClick={() => setOpen(!open)} aria-expanded={open}>
          <div className="task-meta">
            <span className="chip">{c.label}</span>
            <span>{task.hst < 0 ? `H${task.hst}` : `${task.hst} HST`}</span>
            {showDate && <span>· {fmtShort(task.date)}</span>}
            {overdue && <span className="late-tag">terlambat {relative(task.date, today).replace(' lalu', '')}</span>}
          </div>
          <div className="task-title">{task.title}</div>
          {task.rot && (
            <div className="codes">
              {[task.rot.ins, task.rot.sys, task.rot.con].filter(Boolean).map((c) => <Code key={c} c={c!} />)}
            </div>
          )}
          {planting && <div className="task-sub">{planting} · {task.method}</div>}
          {!planting && <div className="task-sub">{task.method}</div>}
        </button>
      </div>
      {open && (
        <div className="task-body">
          <ul>{task.items.map((i, k) => <li key={k}>{i}</li>)}</ul>
          {task.note && <p className="task-note">{task.note}</p>}
          <div className="badges">
            {task.sources.map((s) => <Badge key={s} s={s} />)}
            {task.rot && <Link to="/obat" className="link more">Obat & rolling ›</Link>}
          </div>
        </div>
      )}
    </article>
  );
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return (
    <>
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'p': return <p key={i} className="prose">{b.text}</p>;
          case 'ul': return <ul key={i} className="prose-list">{b.items.map((x, k) => <li key={k}>{x}</li>)}</ul>;
          case 'ol': return <ol key={i} className="prose-list">{b.items.map((x, k) => <li key={k}>{x}</li>)}</ol>;
          case 'note': return <div key={i} className={'callout ' + b.tone}>{b.text}</div>;
          case 'table':
            return (
              <div key={i} className="table-wrap">
                <table>
                  <thead><tr>{b.head.map((h, k) => <th key={k}>{h}</th>)}</tr></thead>
                  <tbody>
                    {b.rows.map((r, k) => (
                      <tr key={k}>{r.map((c, j) => <td key={j} className={/^(JANGAN)/.test(c) ? 'no' : /^BOLEH/.test(c) ? 'yes' : ''}>{c}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
        }
      })}
    </>
  );
}

const TOOLS: { to: string; icon: keyof typeof ICONS; title: string; sub: string }[] = [
  { to: '/obat', icon: 'flask', title: 'Obat & rolling', sub: 'Bahan aktif & rotasi' },
  { to: '/diagnosa', icon: 'stetho', title: 'Diagnosa', sub: 'Gejala → tindakan' },
  { to: '/obat?tab=bercak', icon: 'alert', title: 'Bercak daun', sub: 'Stop nutrisi, fungisida' },
  { to: '/kalkulator', icon: 'calc', title: 'Kalkulator', sub: 'Larutan & pupuk' }
];

/** Kisi pintasan alat bantu. */
export function Tools() {
  return (
    <nav className="tools" aria-label="Alat bantu">
      {TOOLS.map((t) => (
        <Link key={t.title} to={t.to} className="tool">
          <span className="tool-i"><Icon n={t.icon} /></span>
          <span><b>{t.title}</b><small>{t.sub}</small></span>
        </Link>
      ))}
    </nav>
  );
}

export const Empty =({ children }: { children: ReactNode }) => <div className="empty">{children}</div>;

/** Centang tugas + notifikasi "Urungkan" agar tidak khawatir salah tekan. */
export function toggleTask(pid: string, t: Task, wasDone: boolean, today: string) {
  actions.toggleDone(pid, t.key, today);
  if (!wasDone) toast(`Selesai: ${t.title}`, { label: 'Urungkan', run: () => actions.toggleDone(pid, t.key, today) });
}

export function Toaster() {
  const t = useToast();
  if (!t) return null;
  return (
    <div className="toast" role="status" key={t.id}>
      <span>{t.text}</span>
      {t.action && <button onClick={() => { t.action!.run(); dismissToast(); }}>{t.action.label}</button>}
    </div>
  );
}

export function Section({ title, count, tone, children }: { title: string; count?: number; tone?: 'late'; children: ReactNode }) {
  return (
    <section className="group">
      <h2 className={'sec' + (tone === 'late' ? ' late' : '')}>{title}{count ? <span className={'count' + (tone === 'late' ? '' : ' soft')}>{count}</span> : null}</h2>
      {children}
    </section>
  );
}

/** Ekspor jadwal ke berkas .ics (Google Calendar / Kalender HP) lengkap dengan alarm. */
export function CalendarExport({ plantings, name }: { plantings: Planting[]; name: string }) {
  const s = useStore();
  const [time, setTime] = useState('04:00');
  const [eve, setEve] = useState(false);
  const [pending, setPending] = useState(true);
  const [msg, setMsg] = useState('');
  return (
    <div className="form">
      <p className="muted small">Unduh berkas kalender (.ics), lalu buka di HP agar semua jadwal masuk Google Calendar atau Kalender. Alarm berbunyi sendiri oleh kalender, tanpa internet.</p>
      <label>Jam alarm
        <input type="time" value={time} onChange={(e) => setTime(e.target.value || '04:00')} />
      </label>
      <label className="check-row"><input type="checkbox" checked={eve} onChange={(e) => setEve(e.target.checked)} /><span>Tambah alarm pukul 18.00 hari sebelumnya</span></label>
      <label className="check-row"><input type="checkbox" checked={pending} onChange={(e) => setPending(e.target.checked)} /><span>Hanya tugas yang belum selesai</span></label>
      <button className="btn primary" disabled={!plantings.length} onClick={() => {
        const { text, count } = buildICS(plantings, { time, eve, pendingOnly: pending, endHst: s.settings.endHst, done: s.done });
        downloadICS(text, `sobat-cabe-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'jadwal'}.ics`);
        setMsg(`${count} jadwal diekspor.`);
      }}>Unduh jadwal (.ics)</button>
      {msg && <p className="callout ok">{msg} Impor ulang berkas baru setelah jadwal berubah; acara yang sama akan diperbarui, bukan digandakan.</p>}
    </div>
  );
}
