import type { Planting } from './types';

/**
 * Program rolling (rotasi) obat: SARAN tambahan, bukan bagian SOP Mas Udin.
 * SOP beliau: abamektin 15–45 HST, fungisida hanya dikocor; "rolling" beliau adalah Cal-Ha <-> Vitaron SL.
 * Prinsip: ganti KODE cara kerja (IRAC/FRAC), satu kode dipakai 2 spray berturut (±1 generasi thrips), lalu ganti.
 */

export type Season = 'auto' | 'hujan' | 'kemarau';
export const SEASON_LABEL: Record<Season, string> = {
  auto: 'Otomatis (Nov–Apr = hujan)',
  hujan: 'Musim hujan / lahan lembap',
  kemarau: 'Musim kemarau'
};

/** Musim hujan otomatis mengikuti pola umum Indonesia: November–April. */
export function isWet(date: string, season: Season = 'auto'): boolean {
  if (season !== 'auto') return season === 'hujan';
  const m = Number(date.slice(5, 7));
  return m >= 11 || m <= 4;
}

export interface Slot {
  code: string;
  title: string;
  actives: string[]; // id di data/actives
  tank: string; // takaran per tangki 16 L
  why: string;
}

export const INS_ROT: Slot[] = [
  { code: 'IRAC 6', title: 'Abamektin', actives: ['abamektin', 'emamektin'], tank: 'abamektin 10–20 ml', why: 'Sesuai SOP Mas Udin. Thrips, tungau, ulat.' },
  { code: 'IRAC 12A', title: 'Diafentiuron', actives: ['diafentiuron'], tank: 'diafentiuron 8–16 ml', why: 'Dipakai petani lain di artikel Mitra Bertani. Thrips, tungau, kutu kebul.' },
  { code: 'IRAC 5', title: 'Spinetoram', actives: ['spinetoram', 'spinosad'], tank: 'spinetoram 4–8 ml', why: 'Kuat untuk thrips cabai pada uji lapang di India.' },
  { code: 'IRAC 13', title: 'Klorfenapir', actives: ['klorfenapir'], tank: 'klorfenapir 8–16 ml', why: 'Termasuk paling mematikan bagi Thrips parvispinus pada uji lab.' }
];

export const CONTACT_ROT: Slot[] = [
  { code: 'FRAC M03', title: 'Mankozeb / propineb', actives: ['mankozeb', 'propineb'], tank: 'mankozeb/propineb 2 sdm (±25 g)', why: 'Bahan kocor SOP. Sebagian jamur patek di Jawa & Sumatera dilaporkan sudah tahan.' },
  { code: 'FRAC M05', title: 'Klorotalonil', actives: ['klorotalonil'], tank: 'klorotalonil 16–32 g', why: 'Pasangan kontak, tahan cuci hujan.' }
];

export const SYS_ROT: Slot[] = [
  { code: 'FRAC 3', title: 'Difenokonazol', actives: ['difenokonazol', 'tebukonazol'], tank: 'difenokonazol 8–16 ml', why: 'Bercak daun Cercospora & antraknosa.' },
  { code: 'FRAC 11+M03', title: 'Piraklostrobin + metiram', actives: ['pirakl-metiram'], tank: 'Cabrio Top 24–32 g', why: 'Antraknosa buah. Strobilurin maks. 1/3 aplikasi.' }
];

export interface SprayPlan {
  ins: Slot;
  con?: Slot;
  sys?: Slot;
  wet: boolean;
}

/** Spray ke-n (0 = 15 HST) → isi tangki menurut program rolling. */
export function sprayPlan(baseHst: number, date: string, season: Season = 'auto', fungi = false): SprayPlan {
  const gen = baseHst >= 45;
  const n = gen ? 8 + Math.round((baseHst - 45) / 4) : Math.round((baseHst - 15) / 4);
  const wet = isWet(date, season);
  const ins = INS_ROT[Math.floor(n / 2) % INS_ROT.length];
  let con: Slot | undefined;
  let sys: Slot | undefined;
  const conSlot = (k: number) => CONTACT_ROT[Math.floor(k / 2) % CONTACT_ROT.length];
  if (!fungi) { /* SOP: fungisida cukup dikocor */ }
  else if (gen) {
    const j = n - 8;
    if (wet) {
      con = conSlot(j);
      if (j % 3 === 0) sys = SYS_ROT[Math.floor(j / 3) % SYS_ROT.length];
    } else if (j % 2 === 0) con = CONTACT_ROT[(j / 2) % CONTACT_ROT.length];
  } else if (wet && n % 2 === 1) {
    con = CONTACT_ROT[Math.floor(n / 2) % CONTACT_ROT.length];
  }
  // Cabrio Top sudah mengandung metiram (M03): jangan dobel M03, pakai pasangan M05 saja bila perlu.
  if (sys && con && sys.code.includes(con.code.replace('FRAC ', ''))) con = undefined;
  return { ins, con, sys, wet };
}

export const rollingOn = (p: Planting) => p.rolling !== false;

/** Jendela mode bercak daun: 12 hari sejak diaktifkan. */
export const BERCAK_DAYS = 12;
/** Mode busuk batang: 3 kocor mingguan, evaluasi di hari ke-21. */
export const BUSUK_DAYS = 21;

export const RULES: { title: string; text: string }[] = [
  { title: 'Ganti kode, bukan merek', text: 'Dua merek berbeda dengan kode IRAC/FRAC sama dianggap bahan yang sama oleh hama/jamur. Cek kode di label kemasan.' },
  { title: 'Satu kode = 2 spray, lalu ganti', text: 'Dengan spray tiap 4 hari, satu kode dipakai 2 kali berturut (±8 hari ≈ satu generasi thrips), lalu pindah kode berikutnya.' },
  { title: 'Fungisida spray hanya bila perlu', text: 'SOP Mas Udin cukup mengocor fungisida. Semprot fungisida saat ada gejala atau tekanan penyakit tinggi. Bila mankozeb/propineb tidak mempan pada patek, ganti kode: sebagian isolat Jawa & Sumatera dilaporkan sudah tahan.' },
  { title: 'Strobilurin maksimal 1/3', text: 'Golongan 11 (azoksistrobin, piraklostrobin) berisiko tinggi memunculkan jamur kebal. Hasil uji di Indonesia berbeda antardaerah. Jangan lebih dari 1 dari 3 aplikasi.' },
  { title: 'Hindari golongan pemicu tungau', text: 'Piretroid (3A) dan organofosfat (1B) membunuh predator alami sehingga tungau meledak. Simpan hanya untuk darurat.' },
  { title: 'Bercak daun: stop nutrisi dulu', text: 'Saat bercak muncul, hentikan sementara nutrisi (sesuai judul reel Mas Udin) dan kendalikan penyakitnya sampai bercak baru tidak muncul.' },
  { title: 'Kocor tetap sesuai SOP', text: 'Kocor mankozeb 21/41/61/81 HST tetap jalan. Fungisida sistemik tidak untuk kocor rutin karena menekan mikroba tanah.' },
  { title: 'Masa panen: perhatikan PHI', text: 'Setelah buah merah, pilih bahan dengan interval aman panen pendek dan semprot sesudah petik.' }
];

export const MIX_ORDER: string[] = [
  'Isi tangki ½ air bersih (pH 5,5–6,5), nyalakan pengadukan.',
  'Serbuk & butiran (WP, WG, SG): mankozeb, propineb, klorotalonil, Cabrio Top. Larutkan dulu di ember kecil.',
  'Cairan suspensi (SC, OD): diafentiuron, spinetoram, klorfenapir, difenokonazol SC.',
  'Cairan emulsi (EC): abamektin, difenokonazol EC.',
  'Cairan larut (SL): imidakloprid, lalu pupuk daun (Kalinet, Vitaron, asam amino).',
  'Kalsium (Cal-Ha) terakhir. Tambah air sampai penuh. Uji di gelas bening bila ragu.'
];
