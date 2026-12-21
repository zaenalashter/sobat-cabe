import { Link } from 'react-router-dom';
import { useMemo } from 'react';
import { useStore } from '../lib/store';
import { ageText, buildSchedule, doneKey, hstNow } from '../lib/schedule';
import { addDays, diffDays, fmt, relative, todayISO } from '../lib/date';
import { Empty, Fold, LateHelp, PageHead, Section, Stages, TaskCard, Tools, toggleTask } from '../components';
import type { Task } from '../lib/types';
import { BERCAK_DAYS, BUSUK_DAYS } from '../lib/rolling';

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
  const late = all.filter((i) => !i.done && !i.t.expires && i.t.date < today && diffDays(today, i.t.date) <= 14).sort(byDate);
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

  const lateKeys = late.map((i) => doneKey(i.pid, i.t.key));
  const busuk = rows.filter(({ p }) => p.busukFrom && addDays(p.busukFrom, BUSUK_DAYS) >= today);
  const bercak = rows.filter(({ p }) => p.bercakFrom && addDays(p.bercakFrom, BERCAK_DAYS) >= today);

  return (
    <>
      <PageHead kicker={fmt(today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} title={pending ? `${pending} tugas hari ini` : now.length ? 'Tugas hari ini selesai' : 'Tidak ada tugas hari ini'}>
        {now.length > 0 && <div className="hero-bar"><div className="bar"><i style={{ width: `${(doneN / now.length) * 100}%` }} /></div><span>{doneN}/{now.length} selesai</span></div>}
      </PageHead>

      {busuk.map(({ p }) => <Link key={p.id} to="/obat?tab=busuk" className="ns-alert">Mode busuk batang aktif di {p.name}. Pastikan parit mengalir ›</Link>)}
      {bercak.map(({ p }) => <Link key={p.id} to="/obat?tab=bercak" className="ns-alert">Mode bercak daun aktif di {p.name}. Jangan semprot nutrisi dulu ›</Link>)}

      {now.map(card)}
      {!now.length && next && <Section title={`Berikutnya · ${relative(next.t.date, today)}`}>{card(next)}</Section>}

      {late.length > 0 && (
        <Fold tone="late" title={`${late.length} tugas terlewat`} sub="Ketuk untuk memeriksa">
          <LateHelp keys={lateKeys} today={today} />
          {late.map(card)}
        </Fold>
      )}
      {now.length > 0 && tomorrow.length > 0 && <Section title="Besok" count={tomorrow.length}>{tomorrow.map(card)}</Section>}
      {(() => {
        const list = (now.length ? week : [...tomorrow, ...week]).filter((i) => now.length || i !== next);
        return list.length > 0 && <Fold title="7 hari ke depan" sub={`${list.length} tugas lagi`}>{list.map(card)}</Fold>;
      })()}

      <h2 className="sec">Lahan saya</h2>
      {rows.map(({ p }) => {
        const hst = hstNow(p, today);
        return (
          <Link key={p.id} to={`/lahan/${p.id}`} className="plot">
            <div className="plot-top"><b>{p.name}</b><span className="pill">{ageText(hst)}</span></div>
            <Stages hst={hst} />
          </Link>
        );
      })}

      <h2 className="sec">Bantuan</h2>
      <Tools />
    </>
  );
}
