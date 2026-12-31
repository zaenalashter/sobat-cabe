import { Link, useParams } from 'react-router-dom';
import { useState } from 'react';
import { GUIDE } from '../data/guide';
import { Blocks, Badge, Fold, Icon, PageHead, Tools } from '../components';

const GROUPS: [string, string[]][] = [
  ['Mulai di sini', ['ringkasan', 'lubang']],
  ['Sebelum & saat tanam', ['bedengan', 'hayati', 'semai', 'rawat']],
  ['Kocor & semprot', ['kocor-spray', 'spray', 'campur', 'mikroba']],
  ['Hama, obat & panen', ['hama', 'produk', 'panen']],
  ['Lainnya', ['polybag', 'batasan']]
];
const GICON: Record<string, Parameters<typeof Icon>[0]['n']> = {
  ringkasan: 'list', lubang: 'map', bedengan: 'layers', hayati: 'dots', semai: 'sprout', rawat: 'hand',
  'kocor-spray': 'drop', spray: 'spray', campur: 'flask', mikroba: 'shield', hama: 'bug', produk: 'cart', panen: 'basket', polybag: 'bag', batasan: 'info'
};
const TERMS: [string, string][] = [
  ['HST', 'Hari setelah tanam, yaitu umur tanaman sejak dipindah ke lahan. 20 HST = 20 hari setelah tanam.'],
  ['Kocor', 'Menyiramkan larutan ke lubang tanam, bukan ke daun.'],
  ['Semprot (spray)', 'Menyemprotkan larutan ke daun, terutama sisi bawahnya.'],
  ['Susulan', 'Pupuk tambahan yang dimasukkan ke lubang di samping tanaman.'],
  ['Vegetatif / generatif', 'Masa tumbuh daun / masa berbunga dan berbuah.'],
  ['Rolling', 'Bergantian bahan. Di SOP Mas Udin: Cal-Ha dan Vitaron SL.'],
  ['Kode IRAC / FRAC', 'Kelompok cara kerja obat hama / jamur. Kode sama berarti cara kerjanya sama, walau mereknya beda.'],
  ['sdm', 'Sendok makan.']
];

function plain(s: (typeof GUIDE)[number]) {
  return (s.title + ' ' + s.summary + ' ' + JSON.stringify(s.blocks)).toLowerCase();
}

export default function Guide() {
  const { id } = useParams();
  const [q, setQ] = useState('');
  const sec = GUIDE.find((g) => g.id === id);

  if (sec) {
    const i = GUIDE.indexOf(sec);
    const prev = GUIDE[i - 1], next = GUIDE[i + 1];
    return (
      <>
        <PageHead back={{ to: '/panduan', label: 'Panduan' }} kicker={`Bagian ${i + 1} dari ${GUIDE.length}`} title={sec.title} />
        <Blocks blocks={sec.blocks} />
        <div className="pager">
          {prev ? <Link to={`/panduan/${prev.id}`}>‹ {prev.title}</Link> : <span />}
          {next ? <Link to={`/panduan/${next.id}`}>{next.title} ›</Link> : <span />}
        </div>
      </>
    );
  }

  const list = q.trim() ? GUIDE.filter((g) => plain(g).includes(q.trim().toLowerCase())) : GUIDE;
  return (
    <>
      <PageHead kicker="Referensi" title="Panduan Mas Udin" />
      <input className="search" type="search" placeholder="Cari: mankozeb, thrips, pH…" value={q} onChange={(e) => setQ(e.target.value)} />
      <Tools />
      {!q.trim() && (
        <Fold icon="book" title="Arti istilah" sub="HST, kocor, susulan, kode obat, dan lainnya">
          <dl className="terms">{TERMS.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          <div className="legend">
            <span><Badge s="SOP" /> dari SOP/wawancara</span>
            <span><Badge s="SARAN" /> di luar SOP</span>
            <span><Badge s="920" /> penyesuaian lahan tinggi</span>
          </div>
        </Fold>
      )}
      {GROUPS.map(([title, ids]) => {
        const gs = list.filter((g) => ids.includes(g.id));
        return gs.length > 0 && (
          <section key={title}>
            <h2 className="sec">{title}</h2>
            <div className="glist">
              {gs.map((g) => (
                <Link key={g.id} to={`/panduan/${g.id}`} className="grow-row">
                  <span className="gi" aria-hidden><Icon n={GICON[g.id] ?? 'book'} /></span>
                  <span className="grow"><b>{g.title}</b><small>{g.summary}</small></span>
                  <Icon n="chev" />
                </Link>
              ))}
            </div>
          </section>
        );
      })}
      {!list.length && <p className="muted center">Tidak ada hasil.</p>}
    </>
  );
}
