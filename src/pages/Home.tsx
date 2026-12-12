import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { useStore } from '../lib/store';
import { buildSchedule, doneKey, hstNow, stageOf } from '../lib/schedule';
import { addDays, diffDays, fmt, todayISO } from '../lib/date';
import { Empty, PageHead, Section, TaskCard, toggleTask } from '../components';
import type { Task } from '../lib/types';

interface Item { pid: string; pname: string; t: Task; done: boolean }

export default function Home() {
  const s = useStore();
  const today = todayISO();
  const rows = useMemo(
    () => s.plantings.map((p) => ({ p, tasks: buildSchedule(p, s.settings.endHst) })),
    [s.plantings, s.settings.endHst]
  );

  if (!s.plantings.length)
    return (
      <>
        <PageHead kicker="Sobat Cabe · Metode Mas Udin" title="Selamat datang" />
        <Empty>
          <p>Isi <b>tanggal tanam</b> dan jumlah tanaman. Aplikasi menyusun jadwal kocor, pupuk susulan, fungisida, dan spray lengkap dengan dosisnya, lalu mengingatkan Anda tiap hari.</p>
          <Link to="/lahan?baru=1" className="btn primary">+ Buat jadwal pertama</Link>
          <p className="muted small">Mau baca dulu? Buka <Link to="/panduan">Panduan</Link>.</p>
        </Empty>
      </>
    );

  const all: Item[] = rows.flatMap(({ p, tasks }) => tasks.map((t) => ({ pid: p.id, pname: p.name, t, done: !!s.done[doneKey(p.id, t.key)] })));
  const byDate = (a: Item, b: Item) => a.t.date.localeCompare(b.t.date);
  const late = all.filter((i) => !i.done && i.t.date < today && diffDays(today, i.t.date) <= 14).sort(byDate);
  const now = all.filter((i) => i.t.date === today).sort((a, b) => Number(a.done) - Number(b.done));
  const tomorrow = all.filter((i) => !i.done && i.t.date === addDays(today, 1));
  const week = all.filter((i) => !i.done && i.t.date > addDays(today, 1) && i.t.date <= addDays(today, 7)).sort(byDate);
  const next = all.filter((i) => !i.done && i.t.date > today).sort(byDate)[0];
  const pending = now.filter((i) => !i.done).length;
  const doneN = now.length - pending;

  const card = (i: Item) => (
    <TaskCard key={i.pid + i.t.key} task={i.t} planting={rows.length > 1 ? i.pname : undefined} today={today} done={i.done}
      showDate={i.t.date !== today} onToggle={() => toggleTask(i.pid, i.t, i.done, today)} />
  );

  return (
    <>
      <PageHead kicker={fmt(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} title="Hari ini" />

      <section className="summary">
        {now.length ? (
          <>
            <div className="sum-row">
              <div><div className="sum-num">{pending}</div><div className="sum-lab">{pending ? 'tugas tersisa' : 'semua selesai 🎉'}</div></div>
              {late.length > 0 && <span className="late-tag">{late.length} terlambat</span>}
            </div>
            <div className="bar"><i style={{ width: `${(doneN / now.length) * 100}%` }} /></div>
            <div className="muted small">{doneN} dari {now.length} tugas hari ini selesai</div>
          </>
        ) : (
          <>
            <div className="sum-lab strong">Tidak ada jadwal hari ini</div>
            {late.length > 0 && <span className="late-tag">{late.length} tugas terlambat</span>}
            {next && <div className="muted small">Berikutnya: <b>{next.t.title}</b> · {fmt(next.t.date, { weekday: 'long', day: 'numeric', month: 'short' })}</div>}
          </>
        )}
      </section>

      <div className={'hscroll' + (rows.length === 1 ? ' one' : '')}>
        {rows.map(({ p, tasks }) => {
          const hst = hstNow(p, today);
          const total = tasks.filter((t) => !t.optional).length;
          const done = tasks.filter((t) => s.done[doneKey(p.id, t.key)]).length;
          return (
            <Link key={p.id} to={`/lahan/${p.id}`} className="plot">
              <div className="plot-top"><b>{p.name}</b><span className="pill">{hst < 0 ? `H${hst}` : `${hst} HST`}</span></div>
              <div className="muted small">{stageOf(hst)} · {p.plants.toLocaleString('id-ID')} tanaman</div>
              <div className="bar"><i style={{ width: `${Math.min(100, (done / total) * 100)}%` }} /></div>
              <div className="muted small">{done}/{total} tugas selesai</div>
            </Link>
          );
        })}
      </div>

      {late.length > 0 && <Section title="Terlambat" count={late.length} tone="late">{late.map(card)}</Section>}
      {now.length > 0 && <Section title="Hari ini" count={pending}>{now.map(card)}</Section>}
      {tomorrow.length > 0 && <Section title="Besok" count={tomorrow.length}>{tomorrow.map(card)}</Section>}
      {week.length > 0 && <Section title="Minggu ini" count={week.length}>{week.map(card)}</Section>}
      {!late.length && !now.length && !tomorrow.length && !week.length && <Empty>Tidak ada jadwal dalam 7 hari ke depan.</Empty>}
    </>
  );
}
