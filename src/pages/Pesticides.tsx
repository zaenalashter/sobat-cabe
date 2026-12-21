import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ACTIVES, TARGETS, byId, type Active, type Kind, type Target } from '../data/actives';
import { BERCAK_DAYS, BUSUK_DAYS, CONTACT_ROT, INS_ROT, MIX_ORDER, RULES, SEASON_LABEL, SYS_ROT, isWet, rollingOn, type Season, type Slot } from '../lib/rolling';
import { actions, useStore } from '../lib/store';
import { buildSchedule, doneKey } from '../lib/schedule';
import { addDays, fmt, relative, todayISO } from '../lib/date';
import { Code, Empty, PageHead } from '../components';
import { toast } from '../lib/toast';
import type { Planting } from '../lib/types';

type Tab = 'rolling' | 'bahan' | 'bercak' | 'busuk' | 'aturan';
const TABS: [Tab, string][] = [['rolling', 'Rolling'], ['bahan', 'Bahan aktif'], ['bercak', 'Darurat'], ['aturan', 'Aturan']];

export default function Pesticides() {
  const [q, setQ] = useSearchParams();
  const tab = (q.get('tab') as Tab) || (q.get('t') ? 'bahan' : 'rolling');
  const go = (t: Tab) => setQ(t === 'rolling' ? {} : { tab: t }, { replace: true });
  return (
    <>
      <PageHead back={{ to: '/panduan', label: 'Panduan' }} kicker="SOP Mas Udin + saran tambahan" title="Obat & rolling" />
      <div className="tabs" role="tablist">
        {TABS.map(([t, l]) => {
          const on = tab === t || (t === 'bercak' && tab === 'busuk');
          return <button key={t} role="tab" aria-selected={on} className={on ? 'on' : ''} onClick={() => go(t)}>{l}</button>;
        })}
      </div>
      {tab === 'rolling' && <RollingTab />}
      {tab === 'bahan' && <ActivesTab initial={q.get('t') as Target | null} />}
      {(tab === 'bercak' || tab === 'busuk') && (
        <div className="seg" role="radiogroup" aria-label="Penyakit">
          <button role="radio" aria-checked={tab === 'bercak'} className={tab === 'bercak' ? 'on' : ''} onClick={() => go('bercak')}>Bercak daun</button>
          <button role="radio" aria-checked={tab === 'busuk'} className={tab === 'busuk' ? 'on' : ''} onClick={() => go('busuk')}>Busuk batang</button>
        </div>
      )}
      {tab === 'bercak' && <BercakTab />}
      {tab === 'busuk' && <BusukTab />}
      {tab === 'aturan' && <RulesTab />}
    </>
  );
}

/* ---------------- Rolling ---------------- */

function usePick() {
  const s = useStore();
  const [pid, setPid] = useState(s.plantings[0]?.id ?? '');
  const p = s.plantings.find((x) => x.id === pid) ?? s.plantings[0];
  const picker = s.plantings.length > 1 && (
    <select className="plain" value={p?.id} onChange={(e) => setPid(e.target.value)} aria-label="Pilih lahan">
      {s.plantings.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
    </select>
  );
  return { p, picker };
}

function pairs(k: number): string {
  // slot k dipakai pada spray ke-n dengan floor(n/2) % 4 === k; spray ke-n: n<8 → 15+4n, n≥8 → 45+4(n-8)
  const hst = (n: number) => (n < 8 ? 15 + 4 * n : 45 + 4 * (n - 8));
  const out: string[] = [];
  for (let m = 0; m < 3; m++) { const n = 2 * k + 8 * m; out.push(`${hst(n)} & ${hst(n + 1)}`); }
  return out.join(' · ') + ' HST …';
}

function RollingTab() {
  const s = useStore();
  const { p, picker } = usePick();
  const today = todayISO();
  const upcoming = useMemo(() => {
    if (!p) return [];
    return buildSchedule(p, s.settings.endHst).filter((t) => t.rot && t.cat === 'spray' && t.date >= today && !s.done[doneKey(p.id, t.key)]).slice(0, 4);
  }, [p, s.settings.endHst, s.done, today]);

  return (
    <>
      <section className="card accent">
        <div className="lab">Mana yang dari Mas Udin?</div>
        <ul className="prose-list">
          <li><b>SOP beliau:</b> abamektin + asam amino tiap 4 hari (15–45 HST); fungisida <b>dikocor</b> sehari setelah susulan, tidak disemprot; Cal-Ha dan Vitaron SL di-rolling.</li>
          <li><b>Saran tambahan:</b> urutan rolling insektisida di bawah. Tujuannya mencegah hama kebal. Belum pernah diuji sebagai satu paket di lahan Mas Udin.</li>
        </ul>
        <a className="link" href="https://mitrabertani.com/artikel/detail/Belajar-Budidaya-Cabai-dari-Seorang-Master-Cabai" target="_blank" rel="noreferrer">Baca wawancaranya ›</a>
      </section>
      {p ? (
        <section className="card">
          {picker}
          <div className="sum-row">
            <div>
              <div className="lab">Program lahan</div>
              <b className="big-name">{p.name}</b>
            </div>
            <label className="switch">
              <input type="checkbox" checked={rollingOn(p)} onChange={(e) => actions.updatePlanting(p.id, { rolling: e.target.checked })} />
              <span>Rolling {rollingOn(p) ? 'aktif' : 'mati'}</span>
            </label>
          </div>
          <label className="switch sw-row">
            <input type="checkbox" checked={!!p.fungiSpray} disabled={!rollingOn(p)} onChange={(e) => actions.updatePlanting(p.id, { fungiSpray: e.target.checked })} />
            <span>Tambah fungisida spray (di luar SOP)</span>
          </label>
          {p.fungiSpray && rollingOn(p) && <><div className="seg small-seg" role="radiogroup" aria-label="Musim">
            {(['auto', 'hujan', 'kemarau'] as Season[]).map((v) => (
              <button key={v} className={(p.season ?? 'auto') === v ? 'on' : ''} onClick={() => actions.updatePlanting(p.id, { season: v })}>
                {{ auto: 'Otomatis', hujan: 'Hujan', kemarau: 'Kemarau' }[v]}
              </button>
            ))}
          </div>
          <p className="muted small">{SEASON_LABEL[p.season ?? 'auto']} · hari ini terhitung <b>{isWet(today, p.season ?? 'auto') ? 'musim hujan' : 'musim kemarau'}</b>. Musim hujan menambah fungisida kontak tiap spray generatif dan sistemik tiap 12 hari.</p></>}
          {p.bercakFrom && addDays(p.bercakFrom, BERCAK_DAYS) >= today && (
            <p className="callout warn">Mode bercak daun aktif sejak {fmt(p.bercakFrom, { day: 'numeric', month: 'short' })}: nutrisi daun dihentikan sementara.</p>
          )}
          {!rollingOn(p) ? (
            <p className="callout info">Rolling dimatikan: jadwal memakai teks SOP asli (abamektin & "insektisida 20 ml") tanpa program fungisida spray.</p>
          ) : (
            <>
              <h3 className="sub">Spray berikutnya</h3>
              {upcoming.length === 0 && <p className="muted small">Tidak ada spray terjadwal ke depan.</p>}
              <ol className="next-list">
                {upcoming.map((t) => (
                  <li key={t.key}>
                    <div className="nl-date"><b>{t.date === today ? 'Hari ini' : relative(t.date, today)}</b><span>{fmt(t.date, { weekday: 'short', day: 'numeric', month: 'short' })} · {t.hst} HST</span></div>
                    <div className="codes">{[t.rot!.ins, t.rot!.sys, t.rot!.con].filter(Boolean).map((c) => <Code key={c} c={c!} />)}</div>
                    <div className="nl-title">{t.title.replace(/^Spray (vegetatif|generatif) · /, '')}</div>
                  </li>
                ))}
              </ol>
              <Link to={`/lahan/${p.id}`} className="link">Buka jadwal lengkap ›</Link>
            </>
          )}
        </section>
      ) : (
        <Empty><p>Buat lahan dulu agar rolling tersusun otomatis di jadwal.</p><Link to="/lahan?baru=1" className="btn primary">+ Buat jadwal</Link></Empty>
      )}

      <h2 className="sec">Putaran insektisida</h2>
      <p className="muted small">Spray tiap 4 hari. Satu kode dipakai 2 spray berturut, lalu pindah ke kode berikutnya. Setelah putaran 4, ulang dari 1.</p>
      <div className="rot">
        {INS_ROT.map((sl, k) => <SlotCard key={sl.code} n={k + 1} sl={sl} when={pairs(k)} />)}
      </div>

      <h2 className="sec">Fungisida spray (pilihan tambahan)</h2>
      <p className="muted small">Mati secara bawaan. Pertimbangkan bila penyakit sering muncul di lahan Anda walau sudah dikocor.</p>
      <div className="table-wrap fit">
        <table>
          <thead><tr><th>Fase</th><th>Musim hujan</th><th>Kemarau</th></tr></thead>
          <tbody>
            <tr><td>Vegetatif<br /><span className="muted small">15–44 HST</span></td><td>Kontak tiap 8 hari</td><td>Tidak perlu (cukup kocor SOP)</td></tr>
            <tr><td>Generatif<br /><span className="muted small">45 HST → akhir</span></td><td>Kontak tiap spray + sistemik tiap 12 hari</td><td>Kontak tiap 8 hari</td></tr>
            <tr><td>Kocor SOP</td><td colSpan={2}>Mankozeb 21/41/61/81 HST tetap berjalan</td></tr>
          </tbody>
        </table>
      </div>
      <div className="rot two-col">
        <div>
          <div className="lab">Kontak, bergantian</div>
          {CONTACT_ROT.map((sl, k) => <SlotCard key={sl.code} n={k + 1} sl={sl} />)}
        </div>
        <div>
          <div className="lab">Sistemik, bergantian</div>
          {SYS_ROT.map((sl, k) => <SlotCard key={sl.code} n={k + 1} sl={sl} />)}
        </div>
      </div>
      <p className="callout info">Tugas yang berasal dari rolling ditandai lencana <b>SARAN</b>.</p>
    </>
  );
}

function SlotCard({ n, sl, when }: { n: number; sl: Slot; when?: string }) {
  const alt = sl.actives.map((id) => byId(id)).filter(Boolean) as Active[];
  return (
    <div className="slot">
      <span className="slot-n">{n}</span>
      <div className="grow">
        <div className="slot-top"><b>{sl.title}</b><Code c={sl.code} /></div>
        <div className="muted small">{sl.why}</div>
        <div className="small">Per tangki 16 L: <b>{sl.tank}</b></div>
        {alt.length > 0 && <div className="muted small">Contoh: {alt.flatMap((a) => a.brands).join(', ')}</div>}
        {when && <div className="slot-when">{when}</div>}
      </div>
    </div>
  );
}

/* ---------------- Bahan aktif ---------------- */

const KINDS: [string, string, (a: Active) => boolean][] = [
  ['all', 'Semua', () => true],
  ['ins', 'Insektisida & akarisida', (a) => ['insektisida', 'akarisida'].includes(a.kind) || (a.kind === 'hayati' && a.code.startsWith('IRAC')) || a.kind === 'perangkap'],
  ['fun', 'Fungisida & bakterisida', (a) => ['fungisida', 'bakterisida'].includes(a.kind)],
  ['bio', 'Hayati', (a) => a.kind === 'hayati']
];
const LEVEL: Record<Active['level'], string> = { utama: 'Andalan', cadangan: 'Cadangan', darurat: 'Darurat' };
const KIND_LABEL: Record<Kind, string> = { insektisida: 'Insektisida', akarisida: 'Akarisida', fungisida: 'Fungisida', bakterisida: 'Bakterisida', hayati: 'Hayati', perangkap: 'Perangkap' };

function ActivesTab({ initial }: { initial: Target | null }) {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState('all');
  const [target, setTarget] = useState<Target | 'all'>(initial && initial in TARGETS ? initial : 'all');
  const l = q.trim().toLowerCase();
  const fk = KINDS.find((k) => k[0] === kind)![2];
  const order = { utama: 0, cadangan: 1, darurat: 2 };
  const list = ACTIVES.filter((a) => fk(a) && (target === 'all' || a.targets.includes(target)) &&
    (!l || (a.name + a.code + a.group + a.brands.join(' ') + (a.note ?? '')).toLowerCase().includes(l)))
    .sort((a, b) => order[a.level] - order[b.level] || a.code.localeCompare(b.code));
  return (
    <>
      <input className="search" type="search" placeholder="Cari bahan aktif, merek, atau kode (mis. IRAC 6)…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips">
        {KINDS.map(([k, label]) => <button key={k} className={'chipbtn' + (kind === k ? ' on' : '')} onClick={() => setKind(k)}>{label}</button>)}
      </div>
      <div className="chips tight">
        <button className={'chipbtn soft' + (target === 'all' ? ' on' : '')} onClick={() => setTarget('all')}>Semua sasaran</button>
        {(Object.keys(TARGETS) as Target[]).map((t) => (
          <button key={t} className={'chipbtn soft' + (target === t ? ' on' : '')} onClick={() => setTarget(t)}>{TARGETS[t].label}</button>
        ))}
      </div>
      {target !== 'all' && <p className="muted small">{TARGETS[target].hint}. Pilih bahan dengan <b>kode berbeda</b> dari semprotan sebelumnya.</p>}
      <p className="muted small">{list.length} bahan aktif · urut dari andalan ke darurat</p>
      {list.map((a) => (
        <details key={a.id} className="pcard active">
          <summary>
            <Code c={a.code} />
            <div className="grow"><b>{a.name}</b><div className="muted small">{a.group} · {a.mode}</div></div>
            <span className={'lvl ' + a.level}>{LEVEL[a.level]}</span>
          </summary>
          <div className="pbody">
            <div className="tgts">{a.targets.map((t) => <span key={t} className="tgt">{TARGETS[t].label}</span>)}</div>
            <dl className="dl left">
              <dt>Jenis</dt><dd>{KIND_LABEL[a.kind]}{a.sop ? ' · disebut di SOP Mas Udin' : ''}</dd>
              <dt>Dosis umum</dt><dd>{a.dose}</dd>
              <dt>Contoh merek</dt><dd>{a.brands.join(', ')}</dd>
            </dl>
            {a.note && <p className="task-note">{a.note}</p>}
          </div>
        </details>
      ))}
      {!list.length && <p className="muted center">Tidak ada bahan aktif yang cocok.</p>}
      <p className="callout">Dosis dan merek adalah kisaran umum, belum dicocokkan satu per satu dengan label terdaftar. <b>Label kemasan Anda selalu yang berlaku</b>, termasuk interval aman panen. Merek hanya contoh; yang penting bahan aktif & kodenya.</p>
    </>
  );
}

/* ---------------- Bercak daun ---------------- */

/** Daftar lahan dengan tombol nyala/mati untuk mode darurat. */
function ModeList({ field, days, name }: { field: 'bercakFrom' | 'busukFrom'; days: number; name: string }) {
  const s = useStore();
  const today = todayISO();
  const activate = (p: Planting) => {
    actions.updatePlanting(p.id, { [field]: today });
    toast(`${name} aktif untuk ${p.name}`, { label: 'Urungkan', run: () => actions.updatePlanting(p.id, { [field]: p[field] }) });
  };
  if (!s.plantings.length) return <Empty>Belum ada lahan.</Empty>;
  return (
    <>
      {s.plantings.map((p) => {
        const from = p[field];
        const on = !!from && addDays(from, days) >= today;
        const d = (iso: string) => fmt(iso, { day: 'numeric', month: 'short' });
        return (
          <div key={p.id} className="hrow">
            <div className="grow"><b>{p.name}</b><div className="muted small">{on ? `Aktif sejak ${d(from)} · selesai ${d(addDays(from, days))}` : 'Jadwal normal'}</div></div>
            {on
              ? <button className="btn" onClick={() => actions.updatePlanting(p.id, { [field]: undefined })}>Matikan</button>
              : <button className="btn primary" onClick={() => activate(p)}>Aktifkan</button>}
          </div>
        );
      })}
    </>
  );
}

function BusukTab() {
  return (
    <>
      <section className="card accent">
        <h3 className="quote">Pangkal batang busuk atau tanaman layu mendadak</h3>
        <p className="muted small">Kerjakan secepatnya. Yang paling menentukan adalah air tidak menggenang. Batang yang sudah busuk tidak bisa disembuhkan; tujuannya menyelamatkan tanaman di sekitarnya.</p>
      </section>
      <h2 className="sec">Pastikan dulu penyebabnya</h2>
      <p>Potong pangkal batang tanaman yang layu, lalu celupkan ke segelas air bening beberapa menit.</p>
      <ul className="prose-list">
        <li><b>Keluar lendir putih:</b> layu bakteri. Fungisida biasa tidak mempan. Cabut tanamannya dan tanyakan ke penyuluh. Jangan aktifkan mode ini.</li>
        <li><b>Tidak ada lendir, pangkal coklat kehitaman:</b> kemungkinan jamur. Lanjutkan langkah di bawah.</li>
      </ul>
      <h2 className="sec">Langkah 3 minggu</h2>
      <ol className="steps">
        <li><b>Hari ini · Air dan tanaman sakit.</b> Alirkan genangan, cabut tanaman busuk, bawa keluar lahan.</li>
        <li><b>Hari ini · Kocor 1.</b> Tembaga <Code c="FRAC M01" /></li>
        <li><b>Hari ke-7 · Kocor 2.</b> Klorotalonil <Code c="FRAC M05" /> dan metalaksil <Code c="FRAC 4" /></li>
        <li><b>Hari ke-14 · Kocor 3.</b> Metalaksil dan mankozeb <Code c="FRAC 4+M03" /></li>
        <li><b>Hari ke-21 · Periksa.</b> Masih ada yang layu? Hubungi penyuluh pertanian.</li>
      </ol>
      <p className="callout">Takaran kocor mengikuti label obat. Urutan ini dari praktik petani Mas Abdul di <a href="https://mitrabertani.com/artikel/detail/Tanaman-Cabai-Layu-Jangan-Dicabut-Dulu-3-Kali-Kocor-Fungisida-Ini-Bisa-Menghentikan-Penyebaran-Layu" target="_blank" rel="noreferrer">Mitra Bertani</a>, bukan SOP Mas Udin.</p>
      <h2 className="sec">Terapkan ke lahan</h2>
      <ModeList field="busukFrom" days={BUSUK_DAYS} name="Mode busuk batang" />
      <p className="muted small">Saat aktif, 3 kocor ini masuk ke jadwal menggantikan kocor fungisida biasa. Kocor kalsium ditiadakan, dan kocor hayati berhenti sampai seminggu sesudahnya.</p>
      <Link to="/obat?tab=bahan&t=phyto" className="btn block">Lihat obat untuk busuk batang</Link>
    </>
  );
}

function BercakTab() {
  return (
    <>
      <section className="card accent">
        <div className="lab">Judul reel Mas Udin</div>
        <h3 className="quote">“Atasi bercak daun stop nutrisi kendalikan dengan ini”</h3>
        <p className="muted small">Dari reel @udinprof (10 Juli 2026). Obat yang dimaksud ada di dalam video dan belum diketahui. Langkah dan bahan aktif di bawah adalah saran tambahan, bukan resep beliau.</p>
      </section>

      <h2 className="sec">Langkah 12 hari</h2>
      <ol className="steps">
        <li><b>Hari 0 · Sanitasi.</b> Petik daun bergejala berat, bawa keluar lahan. Pangkas daun bawah yang menyentuh tanah. Tunda pupuk tinggi N.</li>
        <li><b>Hari 0 · Spray 1.</b> Tanpa nutrisi. Sistemik <Code c="FRAC 3" /> difenokonazol + kontak <Code c="FRAC M03" /> mankozeb/propineb.</li>
        <li><b>Hari 4 · Spray 2.</b> Ganti kode sistemik: <Code c="FRAC 11+M03" /> Cabrio Top + kontak <Code c="FRAC M05" /> klorotalonil.</li>
        <li><b>Hari 8 · Spray 3.</b> Kontak saja <Code c="FRAC M03" />. Amati daun muda.</li>
        <li><b>Hari 12 · Evaluasi.</b> Tidak ada bercak baru → kembali ke jadwal normal, mulai dengan Vitaron SL / asam amino untuk pemulihan.</li>
      </ol>

      <h2 className="sec">Terapkan ke lahan</h2>
      <ModeList field="bercakFrom" days={BERCAK_DAYS} name="Mode bercak" />
      <p className="muted small">Saat aktif, spray rutin dalam 12 hari diganti 3 spray pengendalian, ditambah tugas sanitasi dan evaluasi di jadwal.</p>

      <h2 className="sec">Kenali jenis bercaknya</h2>
      <div className="table-wrap fit">
        <table>
          <thead><tr><th>Gejala</th><th>Penyebab</th><th>Bahan aktif</th></tr></thead>
          <tbody>
            <tr><td>Bulat, tengah abu-abu/putih, tepi coklat ("mata kodok")</td><td>Jamur Cercospora</td><td>Difenokonazol (3), mankozeb (M03), klorotalonil (M05)</td></tr>
            <tr><td>Coklat dengan lingkaran konsentris seperti papan target</td><td>Jamur Alternaria</td><td>Difenokonazol (3), azoksistrobin + difenokonazol (11+3), propineb</td></tr>
            <tr><td>Kecil, basah berminyak, tepi kuning, daun mudah rontok</td><td>Bakteri Xanthomonas</td><td>Tembaga hidroksida (M01); fungisida biasa tidak mempan</td></tr>
            <tr><td>Cekung basah pada buah, lingkaran oranye/hitam</td><td>Antraknosa (patek)</td><td>Propineb/mankozeb + difenokonazol atau piraklostrobin; terapi kalsium + metalaksil</td></tr>
          </tbody>
        </table>
      </div>
      <Link to="/obat?tab=bahan&t=bercak" className="btn block">Lihat semua bahan aktif untuk bercak daun</Link>
    </>
  );
}

/* ---------------- Aturan ---------------- */

function RulesTab() {
  return (
    <>
      <div className="rules">
        {RULES.map((r, i) => (
          <article key={r.title} className="rule">
            <span className="slot-n">{i + 1}</span>
            <div><b>{r.title}</b><p>{r.text}</p></div>
          </article>
        ))}
      </div>
      <h2 className="sec">Urutan campur di tangki</h2>
      <ol className="steps">{MIX_ORDER.map((m) => <li key={m}>{m}</li>)}</ol>
      <p className="callout warn">APD wajib: masker, sarung tangan, lengan panjang, sepatu bot. Jangan menyemprot melawan angin, saat terik di atas jam 10, atau menjelang hujan. Kemasan bekas dibilas 3 kali dan dirusak, jangan dipakai ulang.</p>
      <p className="muted small">Sumber: wawancara Pak Syarifudin di Mitra Bertani (2022), artikel petani lain di Mitra Bertani, pernyataan IRAC tentang campuran insektisida (2023), uji insektisida Thrips parvispinus (Insects 2024), dan ringkasan penelitian ketahanan Colletotrichum di Indonesia. Aturan 2 spray per kode adalah pendekatan praktis penyusun.</p>
    </>
  );
}
