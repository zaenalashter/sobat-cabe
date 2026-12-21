import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { GROUP_LABEL, PROBLEMS, SRC, type Group, type Problem } from '../data/problems';
import { brandNames, byId, type Active } from '../data/actives';
import { Code, PageHead } from '../components';

const drugs = (p: Problem) => (p.actives ?? []).map(byId).filter(Boolean) as Active[];
const text = (p: Problem) =>
  [p.name, p.symptom, p.cause, p.check, ...p.steps, ...drugs(p).flatMap((a) => [a.name, ...brandNames(a)])].join(' ').toLowerCase();

export default function Diagnose() {
  const [params] = useSearchParams();
  const open = params.get('buka');
  const [q, setQ] = useState('');
  const [group, setGroup] = useState<Group | 'all'>('all');
  const words = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const list = PROBLEMS.filter((p) => (group === 'all' || p.groups.includes(group)) && words.every((w) => text(p).includes(w)))
    .sort((a, b) => Number(b.id === open) - Number(a.id === open));
  return (
    <>
      <PageHead back={{ to: '/panduan', label: 'Panduan' }} kicker="Gejala, penanganan & obat" title="Tanaman sakit?" />
      <input className="search" type="search" placeholder="Cari gejala atau nama obat: layu, keriting, Score…" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="chips">
        <button className={'chipbtn' + (group === 'all' ? ' on' : '')} onClick={() => setGroup('all')}>Semua</button>
        {(Object.keys(GROUP_LABEL) as Group[]).map((g) => (
          <button key={g} className={'chipbtn' + (group === g ? ' on' : '')} onClick={() => setGroup(g)}>{GROUP_LABEL[g]}</button>
        ))}
      </div>
      <p className="muted small">{list.length} kendala · ketuk yang gejalanya paling mirip</p>
      {list.map((p) => <ProblemCard key={p.id} p={p} open={p.id === open} />)}
      {!list.length && <p className="muted center">Tidak ada yang cocok. Coba kata lain, misalnya "kuning" atau "busuk".</p>}
      <p className="callout info">Satu gejala bisa punya beberapa penyebab. Bila ragu, foto tanamannya dan tanyakan ke penyuluh pertanian (PPL).</p>
    </>
  );
}

function ProblemCard({ p, open }: { p: Problem; open: boolean }) {
  const list = drugs(p);
  return (
    <details className="pcard prob" open={open || undefined}>
      <summary><div className="grow"><b>{p.symptom}</b><div className="muted small">{p.name}</div></div></summary>
      <div className="pbody">
        <h4>Penyebab</h4><p>{p.cause}</p>
        {p.check && <><h4>Cara memastikan</h4><p>{p.check}</p></>}
        <h4>Yang dilakukan</h4><ol>{p.steps.map((s) => <li key={s}>{s}</li>)}</ol>
        {p.prevent && <><h4>Pencegahan</h4><ul>{p.prevent.map((s) => <li key={s}>{s}</li>)}</ul></>}
        {(list.length > 0 || p.noDrug) && <h4>Pilihan obat</h4>}
        {p.noDrug && <p className="callout warn">{p.noDrug}</p>}
        {list.length > 0 && (
          <>
            <ul className="druglist">
              {list.map((a) => {
                const names = brandNames(a);
                return (
                  <li key={a.id}>
                    <div className="drug-top"><b>{a.name}</b><Code c={a.code} /></div>
                    <div className="small">Contoh: {names.slice(0, 5).join(', ')}{a.market ? '' : '*'}</div>
                  </li>
                );
              })}
            </ul>
            <p className="muted small">Pilih satu, bukan semuanya. Bila perlu semprot ulang, ganti ke kode berbeda. Takaran dan jarak aman panen ikut label.{list.some((a) => !a.market) && ' Tanda * berarti merek belum dicocokkan dengan daftar produk.'}</p>
            <Link className="link" to={`/obat?tab=bahan&t=${p.target}`}>Lihat takaran & catatan obat ›</Link>
          </>
        )}
        <p className="muted small prob-src">Rujukan: {p.src ? p.src.map((k, i) => <span key={k}>{i > 0 && ' · '}<a href={SRC[k].url} target="_blank" rel="noreferrer">{SRC[k].label}</a></span>) : 'pengetahuan umum, belum ada rujukan khusus'}</p>
      </div>
    </details>
  );
}
