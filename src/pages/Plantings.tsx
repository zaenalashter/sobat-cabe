import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useState } from 'react';
import { actions, useStore } from '../lib/store';
import { hstNow, stageOf } from '../lib/schedule';
import { addDays, fmt, todayISO } from '../lib/date';
import { Empty, PageHead } from '../components';
import type { Planting, Variety } from '../lib/types';
import type { Season } from '../lib/rolling';

export function PlantingForm({ initial, onSubmit, onCancel, submitLabel }: {
  initial?: Partial<Planting>; onSubmit: (p: Omit<Planting, 'id' | 'createdAt'>) => void; onCancel?: () => void; submitLabel: string;
}) {
  const [name, setName] = useState(initial?.name ?? '');
  const [variety, setVariety] = useState<Variety>(initial?.variety ?? 'rawit');
  const [plantDate, setPlantDate] = useState(initial?.plantDate ?? todayISO());
  const [plants, setPlants] = useState(String(initial?.plants ?? 1000));
  const [holes, setHoles] = useState<1 | 2>(initial?.holes ?? 1);
  const [shift, setShift] = useState(String(initial?.shift ?? 0));
  const [saran, setSaran] = useState(initial?.includeSaran ?? true);
  const [tanks, setTanks] = useState(initial?.sprayTanks ? String(initial.sprayTanks) : '');
  const [capital, setCapital] = useState(initial?.capital ? String(initial.capital) : '');
  const [rolling, setRolling] = useState(initial?.rolling !== false);
  const [season, setSeason] = useState<Season>(initial?.season ?? 'auto');
  const today = todayISO();
  const sh = parseInt(shift) || 0;

  return (
    <form className="form" onSubmit={(e) => {
      e.preventDefault();
      onSubmit({
        name: name.trim() || 'Lahan baru', variety, plantDate, plants: Math.max(1, parseInt(plants) || 1), holes,
        shift: sh, includeSaran: saran, capital: capital ? Number(capital) : undefined,
        sprayTanks: tanks ? Math.max(1, parseInt(tanks)) : undefined,
        rolling, season, bercakFrom: initial?.bercakFrom
      });
    }}>
      <label>Nama lahan / bedengan
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="mis. Blok A — Ori 212" autoFocus={!initial} required />
      </label>
      <div className="seg" role="radiogroup" aria-label="Jenis cabai">
        {(['rawit', 'keriting'] as Variety[]).map((v) => (
          <button type="button" key={v} className={variety === v ? 'on' : ''} onClick={() => setVariety(v)}>
            {v === 'rawit' ? 'Cabai rawit' : 'Cabai keriting'}
          </button>
        ))}
      </div>
      <label>Tanggal tanam (0 HST)
        <input type="date" value={plantDate} onChange={(e) => setPlantDate(e.target.value)} required />
      </label>
      <div className="chips tight">
        {([['Hari ini', 0], ['Besok', 1], ['Lusa', 2], ['Minggu depan', 7]] as [string, number][]).map(([l, n]) => (
          <button type="button" key={l} className={'chipbtn' + (plantDate === addDays(today, n) ? ' on' : '')} onClick={() => setPlantDate(addDays(today, n))}>{l}</button>
        ))}
      </div>
      <label>Jumlah tanaman
        <input type="number" inputMode="numeric" min={1} value={plants} onChange={(e) => setPlants(e.target.value)} required />
      </label>

      <div className="preview">
        <div className="preview-title">Perkiraan jadwal</div>
        <div className="pv"><span>Olah lahan</span><b>{fmt(addDays(plantDate, -14), { day: 'numeric', month: 'short' })}</b></div>
        <div className="pv"><span>Kocor agen hayati</span><b>{fmt(addDays(plantDate, -1), { day: 'numeric', month: 'short' })}</b></div>
        <div className="pv"><span>Susulan pertama</span><b>{fmt(addDays(plantDate, Math.max(1, 20 + sh)), { day: 'numeric', month: 'short' })}</b></div>
        <div className="pv"><span>Panen pertama</span><b>{fmt(addDays(plantDate, Math.max(1, 95 + sh)), { day: 'numeric', month: 'short', year: 'numeric' })}</b></div>
      </div>

      <details className="adv">
        <summary>Pengaturan lanjutan <span className="muted small">(rolling obat, musim, lubang susulan, modal)</span></summary>
        <label className="check-row">
          <input type="checkbox" checked={rolling} onChange={(e) => setRolling(e.target.checked)} />
          <span>Program rolling obat (ganti kode IRAC/FRAC tiap 2 spray)<small>Disarankan. Matikan untuk memakai teks SOP asli saja.</small></span>
        </label>
        <div className="lab-sm">Musim (menentukan fungisida spray)</div>
        <div className="seg small-seg" role="radiogroup" aria-label="Musim">
          {(['auto', 'hujan', 'kemarau'] as Season[]).map((v) => (
            <button type="button" key={v} className={season === v ? 'on' : ''} onClick={() => setSeason(v)}>
              {{ auto: 'Otomatis', hujan: 'Hujan', kemarau: 'Kemarau' }[v]}
            </button>
          ))}
        </div>
        <small className="muted small block">Otomatis: November–April dianggap musim hujan.</small>
        <div className="seg" role="radiogroup" aria-label="Lubang susulan">
          {([1, 2] as const).map((h) => (
            <button type="button" key={h} className={holes === h ? 'on' : ''} onClick={() => setHoles(h)}>{h} lubang susulan</button>
          ))}
        </div>
        <label>Geser jadwal pasca-tanam (hari)
          <input type="number" inputMode="numeric" value={shift} onChange={(e) => setShift(e.target.value)} />
          <small>Basis jadwal = cabai rawit. Untuk keriting yang fase generatifnya lebih cepat, isi negatif (mis. -5) agar jadwal dimajukan. Tugas sebelum tanam tidak ikut bergeser.</small>
        </label>
        <label>Tangki spray 16 L per aplikasi
          <input type="number" inputMode="numeric" min={1} value={tanks} onChange={(e) => setTanks(e.target.value)} placeholder="otomatis ±1 per 300 tanaman" />
          <small>Dipakai menghitung total bahan spray di daftar belanja.</small>
        </label>
        <label>Modal (Rp)
          <input type="number" inputMode="numeric" min={0} value={capital} onChange={(e) => setCapital(e.target.value)} placeholder="3570000" />
        </label>
        <label className="check-row">
          <input type="checkbox" checked={saran} onChange={(e) => setSaran(e.target.checked)} />
          <span>Sertakan tugas opsional “saran” (kocor pemulihan hayati 28/48/68 HST)</span>
        </label>
      </details>

      <div className="row">
        <button className="btn primary grow-btn" type="submit">{submitLabel}</button>
        {onCancel && <button type="button" className="btn" onClick={onCancel}>Batal</button>}
      </div>
    </form>
  );
}

export default function Plantings() {
  const s = useStore();
  const nav = useNavigate();
  const [q, setQ] = useSearchParams();
  const adding = q.get('baru') === '1' || s.plantings.length === 0;
  const today = todayISO();

  return (
    <>
      <PageHead kicker="Kebun" title="Lahan & jadwal tanam">
        {!adding && <button className="btn primary" onClick={() => setQ({ baru: '1' })}>+ Tambah lahan</button>}
      </PageHead>
      {adding && (
        <section className="card">
          <h2 className="sec first">Lahan baru</h2>
          <PlantingForm submitLabel="Buat jadwal" onCancel={s.plantings.length ? () => setQ({}) : undefined}
            onSubmit={(p) => { const id = actions.addPlanting(p); nav(`/lahan/${id}`); }} />
        </section>
      )}
      {!adding && !s.plantings.length && <Empty>Belum ada lahan.</Empty>}
      {s.plantings.map((p) => {
        const hst = hstNow(p, today);
        return (
          <Link key={p.id} to={`/lahan/${p.id}`} className="plot">
            <div className="plot-top"><b>{p.name}</b><span className="pill">{hst < 0 ? `H${hst}` : `${hst} HST`}</span></div>
            <div className="muted">Tanam {fmt(p.plantDate)} · {p.variety === 'rawit' ? 'Rawit' : 'Keriting'} · {p.plants.toLocaleString('id-ID')} tanaman</div>
            <div className="muted small">{stageOf(hst)}</div>
          </Link>
        );
      })}
    </>
  );
}
