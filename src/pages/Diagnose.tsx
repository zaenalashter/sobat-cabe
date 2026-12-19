import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TROUBLE } from '../data/guide';
import { ACTIVES, TARGETS } from '../data/actives';
import { Code, PageHead } from '../components';

export default function Diagnose() {
  const [q, setQ] = useState('');
  const l = q.trim().toLowerCase();
  const list = l ? TROUBLE.filter((t) => (t.symptom + t.cause + t.action).toLowerCase().includes(l)) : TROUBLE;
  return (
    <>
      <PageHead back={{ to: '/panduan', label: 'Panduan' }} kicker="Solusi cepat" title="Diagnosa gejala" />
      <input className="search" type="search" placeholder="Cari gejala: bercak, layu, keriting, rontok…" value={q} onChange={(e) => setQ(e.target.value)} />
      {list.map((t) => {
        const codes = t.targets
          ? [...new Set(ACTIVES.filter((a) => a.level === 'utama' && a.targets.some((x) => t.targets!.includes(x))).map((a) => a.code))].slice(0, 5)
          : [];
        return (
          <article key={t.symptom} className="card diag-card">
            <h3>{t.symptom}</h3>
            <div><span className="lab">Kemungkinan penyebab</span>{t.cause}</div>
            <div><span className="lab">Tindakan</span>{t.action}</div>
            {t.targets && (
              <div className="diag-foot">
                <div className="codes">{codes.map((c) => <Code key={c} c={c} />)}</div>
                <Link className="link" to={`/obat?t=${t.targets[0]}`}>Bahan aktif {TARGETS[t.targets[0]].label.toLowerCase()} ›</Link>
              </div>
            )}
          </article>
        );
      })}
      {!list.length && <p className="muted center">Tidak ada gejala yang cocok.</p>}
      <p className="callout info">Gejala bisa punya penyebab ganda. Bila ragu, foto dan bawa ke PPL/Dinas Pertanian setempat.</p>
    </>
  );
}
