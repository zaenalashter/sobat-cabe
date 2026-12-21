/**
 * Basis data bahan aktif untuk cabai, dikelompokkan menurut kode cara kerja:
 * IRAC (insektisida/akarisida) dan FRAC (fungisida/bakterisida).
 * Rotasi yang benar = ganti KODE, bukan ganti merek. Dua merek dengan kode sama = bahan yang sama bagi hama/jamur.
 * `market` = merek yang tercantum di daftar JICA (materi hortikultura Indonesia, 2022–2024), situs produsen (Bayer, Corteva, FMC), atau publikasi IPB.
 * `brands` = contoh dari pengetahuan umum, belum dicocokkan. Dosis juga belum dicocokkan dengan label terdaftar; selalu ikuti label kemasan.
 */

export type Target =
  | 'thrips' | 'tungau' | 'kutu' | 'ulat' | 'lalat'
  | 'antraknosa' | 'bercak' | 'bakteri' | 'phyto' | 'tepung' | 'layu' | 'nematoda';

export const TARGETS: Record<Target, { label: string; kind: 'hama' | 'penyakit'; hint: string }> = {
  thrips: { label: 'Thrips', kind: 'hama', hint: 'Daun keriting ke atas, keperakan, pucuk kerdil' },
  tungau: { label: 'Tungau', kind: 'hama', hint: 'Daun keriting ke bawah, kaku, mengkilap kecoklatan' },
  kutu: { label: 'Kutu kebul & kutu daun', kind: 'hama', hint: 'Vektor virus kuning/keriting' },
  ulat: { label: 'Ulat buah & grayak', kind: 'hama', hint: 'Buah berlubang, daun dimakan' },
  lalat: { label: 'Lalat buah', kind: 'hama', hint: 'Buah busuk berair, ada titik tusukan' },
  antraknosa: { label: 'Antraknosa (patek)', kind: 'penyakit', hint: 'Bercak cekung basah pada buah' },
  bercak: { label: 'Bercak daun', kind: 'penyakit', hint: 'Cercospora "mata kodok" / Alternaria' },
  bakteri: { label: 'Penyakit bakteri', kind: 'penyakit', hint: 'Bercak berminyak, layu bakteri' },
  phyto: { label: 'Busuk Phytophthora', kind: 'penyakit', hint: 'Busuk pangkal batang, layu mendadak' },
  tepung: { label: 'Embun tepung', kind: 'penyakit', hint: 'Lapisan putih seperti tepung di bawah daun' },
  layu: { label: 'Layu jamur tanah', kind: 'penyakit', hint: 'Fusarium / rebah semai' },
  nematoda: { label: 'Nematoda puru akar', kind: 'hama', hint: 'Akar berbintil, tanaman kerdil' }
};

export type Kind = 'insektisida' | 'akarisida' | 'fungisida' | 'bakterisida' | 'hayati' | 'perangkap' | 'nematisida';
export type Level = 'utama' | 'cadangan' | 'darurat';

export interface Active {
  id: string;
  name: string;
  kind: Kind;
  code: string; // mis. 'IRAC 6', 'FRAC M03'
  group: string; // nama golongan
  mode: 'kontak' | 'sistemik' | 'translaminar' | 'lambung' | 'hayati' | 'pemikat';
  targets: Target[];
  dose: string; // kisaran label, per liter & per tangki 16 L
  market?: string[]; // merek yang ada di sumber rujukan
  brands: string[]; // contoh lain, belum dicocokkan
  max?: string; // batas pemakaian menurut acuan JICA
  level: Level;
  note?: string;
  sop?: boolean; // disebut di SOP / praktik Mas Udin
}

export const ACTIVES: Active[] = [
  // ---------------- Insektisida & akarisida ----------------
  { id: 'abamektin', name: 'Abamektin', kind: 'insektisida', code: 'IRAC 6', group: 'Avermektin', mode: 'translaminar',
    targets: ['thrips', 'tungau', 'ulat'], dose: '0,5–1 ml/L (EC 18 g/L) · 10–20 ml/tangki 16 L', market: ['Agrimec 18 EC', 'Demolish 18 EC', 'Alfamex 18 EC', 'Cronus 18 EC', 'Numectin 20 EC', 'Okrite 20 EC', 'Abacel', 'Supermec', 'Promolish'], brands: [], max: '3 kali', level: 'utama', sop: true,
    note: 'Andalan SOP Mas Udin di fase vegetatif, tiap 4 hari. Itu lebih sering dari acuan JICA, jadi waspadai hama yang mulai kebal. Semprot pagi/sore, sensitif sinar matahari terik.' },
  { id: 'emamektin', name: 'Emamektin benzoat', kind: 'insektisida', code: 'IRAC 6', group: 'Avermektin', mode: 'translaminar',
    targets: ['ulat', 'thrips'], dose: '0,5–1 g/L (SG/WG 5%) · 8–16 g/tangki', market: ['Proclaim 5 SG', 'Abenz 22 EC', 'Siklon'], brands: [], max: '2–3 kali', level: 'utama',
    note: 'Satu golongan dengan abamektin: jangan dipakai bergantian dengan abamektin, itu bukan rotasi.' },
  { id: 'spinetoram', name: 'Spinetoram', kind: 'insektisida', code: 'IRAC 5', group: 'Spinosin', mode: 'translaminar',
    targets: ['thrips', 'ulat', 'lalat'], dose: '0,25–0,5 ml/L (SC 120 g/L) · 4–8 ml/tangki', market: ['Endure 120 SC', 'Miguel 200 SC'], brands: [], max: '2 kali', level: 'utama',
    note: 'Sangat kuat untuk thrips. Batasi maksimal 2 aplikasi berturut lalu ganti golongan.' },
  { id: 'spinosad', name: 'Spinosad', kind: 'insektisida', code: 'IRAC 5', group: 'Spinosin', mode: 'translaminar',
    targets: ['thrips', 'ulat', 'lalat'], dose: 'Sesuai label (SC 25–480 g/L beragam)', brands: ['Tracer', 'Success'], level: 'cadangan',
    note: 'Bisa dicampur umpan protein untuk lalat buah (semprot titik, bukan seluruh tanaman).' },
  { id: 'klorfenapir', name: 'Klorfenapir', kind: 'insektisida', code: 'IRAC 13', group: 'Pirol', mode: 'translaminar',
    targets: ['thrips', 'tungau', 'ulat'], dose: '0,5–1 ml/L (SC 100 g/L) · 8–16 ml/tangki', market: ['Rampage', 'Ludo 310 EC', 'Ranevo', 'Rejoso', 'Promojoss'], brands: [], max: '2 kali', level: 'utama',
    note: 'Golongan berbeda dari abamektin & spinetoram, cocok untuk putaran rotasi. Hindari saat bunga mekar penuh siang hari (lebah).' },
  { id: 'diafentiuron', name: 'Diafentiuron', kind: 'insektisida', code: 'IRAC 12A', group: 'Penghambat ATP', mode: 'translaminar',
    targets: ['thrips', 'tungau', 'kutu'], dose: '0,5–1 ml/L (SC 500 g/L) · 8–16 ml/tangki', market: ['Pegasus 500 SC'], brands: ['Agus 500 SC'], max: '2 kali', level: 'utama',
    note: 'Satu bahan untuk thrips, tungau, sekaligus kutu kebul (vektor virus). Bekerja lambat 2–3 hari, jangan buru-buru diulang.' },
  { id: 'piridaben', name: 'Piridaben', kind: 'akarisida', code: 'IRAC 21A', group: 'METI', mode: 'kontak',
    targets: ['tungau', 'thrips', 'kutu'], dose: '0,5–1 ml/L (EC 135 g/L) · 8–16 ml/tangki', market: ['Samite 135 EC'], brands: [], max: '2 kali', level: 'cadangan',
    note: 'Disebut di panduan untuk rotasi thrips/tungau. Kontak: harus kena bawah daun.' },
  { id: 'propargit', name: 'Propargit', kind: 'akarisida', code: 'IRAC 12C', group: 'Penghambat ATP', mode: 'kontak',
    targets: ['tungau'], dose: '1–2 ml/L (EC 570 g/L) · 16–32 ml/tangki', brands: ['Omite'], level: 'cadangan',
    note: 'Khusus tungau. Jangan saat terik (>32 °C), bisa membakar daun muda.' },
  { id: 'spiromesifen', name: 'Spiromesifen', kind: 'akarisida', code: 'IRAC 23', group: 'Asam tetronat', mode: 'translaminar',
    targets: ['tungau', 'kutu'], dose: 'Sesuai label (SC 240 g/L)', brands: ['Oberon'], level: 'cadangan',
    note: 'Membunuh telur & nimfa tungau/kutu kebul. Golongan unik untuk memutus resistensi.' },
  { id: 'imidakloprid', name: 'Imidakloprid', kind: 'insektisida', code: 'IRAC 4A', group: 'Neonikotinoid', mode: 'sistemik',
    targets: ['kutu', 'thrips'], dose: '0,25–0,5 ml/L (SL 200 g/L) · 4–8 ml/tangki', market: ['Confidor 200 SL', 'Confidor 5 WP', 'Avidor 25 WP', 'Besvidor 25 WP', 'Imidaplus 25 WP', 'Winder 25 WP', 'Abuki'], brands: [], max: '3 kali', level: 'cadangan',
    note: 'Paling tepat untuk kutu kebul/kutu daun. Untuk Thrips parvispinus daya bunuhnya hanya sedang pada uji lab.' },
  { id: 'tiametoksam', name: 'Tiametoksam', kind: 'insektisida', code: 'IRAC 4A', group: 'Neonikotinoid', mode: 'sistemik',
    targets: ['kutu', 'thrips'], dose: '0,1–0,25 g/L (WG 25%) · 2–4 g/tangki', brands: ['Actara'], level: 'cadangan',
    note: 'Sama golongan dengan imidakloprid & asetamiprid: pilih salah satu saja per putaran. Beracun bagi lebah.' },
  { id: 'asetamiprid', name: 'Asetamiprid', kind: 'insektisida', code: 'IRAC 4A', group: 'Neonikotinoid', mode: 'sistemik',
    targets: ['kutu'], dose: '0,25–0,5 g/L (SP 20%) · 4–8 g/tangki', brands: ['Mospilan'], level: 'cadangan' },
  { id: 'pimetrozin', name: 'Pimetrozin', kind: 'insektisida', code: 'IRAC 9B', group: 'Penghenti makan', mode: 'sistemik',
    targets: ['kutu'], dose: 'Sesuai label (WG 50%)', brands: ['Plenum'], level: 'cadangan',
    note: 'Kutu berhenti mengisap dalam hitungan jam: mengurangi penularan virus. Aman bagi musuh alami.' },
  { id: 'klorantraniliprol', name: 'Klorantraniliprol', kind: 'insektisida', code: 'IRAC 28', group: 'Diamida', mode: 'translaminar',
    targets: ['ulat'], dose: 'Sesuai label (SC 50 g/L)', market: ['Prevathon 50 SC'], brands: [], max: '3 kali', level: 'cadangan',
    note: 'Khusus ulat, aman bagi musuh alami thrips & tungau.' },
  { id: 'siantraniliprol', name: 'Siantraniliprol', kind: 'insektisida', code: 'IRAC 28', group: 'Diamida', mode: 'sistemik',
    targets: ['thrips', 'kutu', 'ulat', 'lalat'], dose: 'Sesuai label (OD/SE 100 g/L)', brands: ['Benevia'], level: 'cadangan',
    note: 'Spektrum lebar dalam satu golongan diamida; jangan dirotasi dengan klorantraniliprol.' },
  { id: 'profenofos', name: 'Profenofos', kind: 'insektisida', code: 'IRAC 1B', group: 'Organofosfat', mode: 'kontak',
    targets: ['thrips', 'ulat', 'kutu'], dose: '1–2 ml/L (EC 500 g/L) · 16–32 ml/tangki', market: ['Curacron 500 EC', 'Biocron 500 EC', 'Callicron'], brands: [], level: 'darurat',
    note: 'Spektrum luas, ikut membunuh predator alami: sering memicu ledakan tungau sesudahnya. Pakai hanya saat darurat.' },
  { id: 'lamda', name: 'Lambda-sihalotrin', kind: 'insektisida', code: 'IRAC 3A', group: 'Piretroid', mode: 'kontak',
    targets: ['ulat', 'kutu'], dose: '0,5–1 ml/L (EC 25 g/L) · 8–16 ml/tangki', market: ['Matador 25 EC', 'Matarin 50 EC', 'Buana 55 EC'], brands: [], max: '3 kali', level: 'darurat',
    note: 'Lemah terhadap thrips & tungau, bahkan memicu tungau. Jangan dijadikan andalan.' },
  { id: 'bt', name: 'Bacillus thuringiensis', kind: 'hayati', code: 'IRAC 11A', group: 'Bakteri hayati', mode: 'lambung',
    targets: ['ulat'], dose: '1–2 g/L · 16–32 g/tangki', market: ['Turex WP'], brands: ['Dipel'], level: 'utama',
    note: 'Hanya untuk ulat, aman bagi predator. Semprot sore (sinar UV merusak spora).' },
  { id: 'beauveria', name: 'Beauveria bassiana', kind: 'hayati', code: 'Hayati', group: 'Jamur entomopatogen', mode: 'hayati',
    targets: ['thrips', 'kutu', 'tungau'], dose: 'Sesuai label, semprot sore saat lembap', brands: ['Beauveria (berbagai produsen)'], level: 'cadangan',
    note: 'Pelengkap saat populasi rendah. Jangan satu tangki dan beri jeda ±3 hari dari fungisida.' },
  { id: 'metileugenol', name: 'Metil eugenol (perangkap)', kind: 'perangkap', code: 'Pemikat', group: 'Feromon/atraktan', mode: 'pemikat',
    targets: ['lalat'], dose: '1 ml per perangkap · 40 perangkap/ha (BPTP Jambi)', brands: ['Petrogenol'], level: 'utama',
    note: 'Pasang sejak tanaman umur 2 minggu sampai panen selesai. Ganti isi tiap 2 minggu, kubur buah busuk.' },
  { id: 'belerang', name: 'Belerang (sulfur)', kind: 'akarisida', code: 'FRAC M02', group: 'Multi-situs', mode: 'kontak',
    targets: ['tungau', 'tepung'], dose: '2–3 g/L (WP/WG 80%) · 30–45 g/tangki', brands: ['Thiovit'], level: 'cadangan',
    note: 'Sekaligus akarisida & fungisida embun tepung. Jangan saat >30 °C atau dekat aplikasi minyak.' },

  { id: 'spirotetramat', name: 'Spirotetramat', kind: 'insektisida', code: 'IRAC 23', group: 'Asam tetramat', mode: 'sistemik',
    targets: ['kutu'], dose: '0,5–1 L/ha menurut Bayer Indonesia; takaran tangki ikut label', market: ['Movento'], brands: [], level: 'cadangan',
    note: 'Bayer Indonesia mencantumkan cabai dan kutu kebul. Satu kode dengan spiromesifen, jadi jangan digilir dengannya.' },
  { id: 'integrete', name: 'Spinetoram + sulfoksaflor', kind: 'insektisida', code: 'IRAC 5+4C', group: 'Spinosin + sulfoksimina', mode: 'sistemik',
    targets: ['thrips', 'kutu'], dose: 'Sesuai label (WG 40%)', market: ['Integrete 40 WG'], brands: [], max: '2 kali', level: 'cadangan',
    note: 'Hitung sebagai kode 5 saat menyusun giliran, jangan langsung sesudah spinetoram.' },
  { id: 'lufenuron', name: 'Lufenuron', kind: 'insektisida', code: 'IRAC 15', group: 'Penghambat ganti kulit', mode: 'lambung',
    targets: ['thrips', 'ulat'], dose: 'Sesuai label (EC 50 g/L)', market: ['Match 50 EC'], brands: [], max: '3 kali', level: 'cadangan',
    note: 'Menekan telur dan anakan, tidak mempan pada serangga dewasa. Bekerjanya lambat.' },
  { id: 'fipronil', name: 'Fipronil', kind: 'insektisida', code: 'IRAC 2B', group: 'Fenilpirazol', mode: 'sistemik',
    targets: ['thrips', 'ulat'], dose: 'Sesuai label (SC 50 g/L)', market: ['Regent 50 SC', 'Balistic 50 SC', 'Toplin 50 SC'], brands: [], max: '2 kali', level: 'cadangan',
    note: 'Sangat beracun bagi lebah: jangan dipakai saat tanaman berbunga.' },
  { id: 'piridalil', name: 'Piridalil', kind: 'insektisida', code: 'IRAC UN', group: 'Cara kerja belum pasti', mode: 'kontak',
    targets: ['ulat'], dose: 'Sesuai label (EC 100 g/L)', market: ['Symphony 100 EC'], brands: [], level: 'cadangan',
    note: 'Pilihan untuk ulat yang sudah kebal obat lain.' },
  { id: 'karbosulfan', name: 'Karbosulfan (butiran)', kind: 'insektisida', code: 'IRAC 1A', group: 'Karbamat', mode: 'sistemik',
    targets: ['thrips'], dose: '1–2 g/tanaman di lubang tanam, sekali saat pindah tanam', market: ['Marshal 5 GR', 'Marshal 200 SC'], brands: [], max: '1 kali', level: 'darurat',
    note: 'Di luar SOP Mas Udin. Racun kuat: wajib sarung tangan, dan jangan bersamaan dengan agen hayati di lubang tanam. Dosis butiran tidak berlaku untuk 200 SC.' },
  { id: 'sipermetrin', name: 'Sipermetrin', kind: 'insektisida', code: 'IRAC 3A', group: 'Piretroid', mode: 'kontak',
    targets: ['ulat', 'kutu'], dose: 'Sesuai label (EC 30–110 g/L beragam)', market: ['Arrivo 30 EC', 'Rizotin 100 EC', 'Vigor 100 EC', 'Gemilang 110 EC', 'Sidamethrin'], brands: [], max: '5 kali', level: 'darurat',
    note: 'Membunuh musuh alami dan bisa memicu tungau. Satu kode dengan lambda-sihalotrin dan deltametrin.' },
  { id: 'deltametrin', name: 'Deltametrin', kind: 'insektisida', code: 'IRAC 3A', group: 'Piretroid', mode: 'kontak',
    targets: ['ulat', 'kutu'], dose: 'Sesuai label (EC 25 g/L)', market: ['Decis 25 EC'], brands: [], max: '3 kali', level: 'darurat',
    note: 'Satu kode dengan sipermetrin dan lambda-sihalotrin.' },
  { id: 'fluopiram', name: 'Fluopiram', kind: 'nematisida', code: 'FRAC 7', group: 'SDHI', mode: 'sistemik',
    targets: ['nematoda'], dose: 'Sesuai label, dikocor', market: ['Velum'], brands: [], level: 'cadangan',
    note: 'Halaman Bayer Indonesia yang ditemukan mencantumkan tomat. Pastikan cabai tertulis di label sebelum dipakai.' },

  // ---------------- Fungisida kontak (pelindung) ----------------
  { id: 'mankozeb', name: 'Mankozeb', kind: 'fungisida', code: 'FRAC M03', group: 'Ditiokarbamat (multi-situs)', mode: 'kontak',
    targets: ['bercak', 'antraknosa', 'phyto'], dose: '2–3 g/L (WP 80%) · ±2 sdm/tangki', market: ['Dithane M-45 80 WP', 'Victory 80 WP', 'Detazeb 80 WP', 'Curtahane 80 WP'], brands: [], max: '3–5 kali', level: 'utama', sop: true,
    note: 'Tulang punggung SOP Mas Udin (kocor 21/41/61/81 HST & spray menjelang merah). Sebagian isolat antraknosa Jawa & Sumatera dilaporkan tahan; bila patek tetap menyebar, ganti kode.' },
  { id: 'propineb', name: 'Propineb', kind: 'fungisida', code: 'FRAC M03', group: 'Ditiokarbamat (multi-situs)', mode: 'kontak',
    targets: ['bercak', 'antraknosa', 'phyto'], dose: '2–3 g/L (WP 70%) · ±2 sdm/tangki', market: ['Antracol 70 WP'], brands: [], max: '4 kali', level: 'utama',
    note: 'Padanan mankozeb (kode sama) plus unsur Zn. Boleh dipakai bergantian dengan mankozeb, tetapi itu bukan rotasi kode.' },
  { id: 'klorotalonil', name: 'Klorotalonil', kind: 'fungisida', code: 'FRAC M05', group: 'Kloronitril (multi-situs)', mode: 'kontak',
    targets: ['bercak', 'antraknosa'], dose: '1–2 g/L (WP 75%) · 16–32 g/tangki', market: ['Daconil 75 WP', 'Grownil 75 WP', 'Agrionil 75 WP', 'Karibu 75 WP', 'Supranil 75 WP'], brands: [], max: '4–5 kali', level: 'utama',
    note: 'Pasangan rotasi kontak untuk mankozeb/propineb. Tahan cuci hujan cukup baik.' },
  { id: 'tembaga', name: 'Tembaga hidroksida', kind: 'bakterisida', code: 'FRAC M01', group: 'Tembaga (multi-situs)', mode: 'kontak',
    targets: ['bakteri', 'bercak', 'antraknosa'], dose: '1–2 g/L (WP 77%) · 16–32 g/tangki', market: ['Kocide', 'Funguran 80 WP'], brands: [], level: 'utama',
    note: 'Pilihan utama bila bercak disebabkan bakteri (bercak kecil berminyak bertepi kuning). Jangan dicampur pupuk daun asam.' },

  { id: 'kaptan', name: 'Kaptan', kind: 'fungisida', code: 'FRAC M04', group: 'Ftalimida (multi-situs)', mode: 'kontak',
    targets: ['antraknosa', 'bercak', 'layu'], dose: 'Sesuai label', market: ['Ingrofol'], brands: [], max: '5 kali', level: 'cadangan',
    note: 'Pelindung yang dipakai di contoh jadwal antraknosa cabai JICA. Kodenya berbeda dari mankozeb dan klorotalonil.' },
  { id: 'tembaga-oksida', name: 'Tembaga oksida', kind: 'bakterisida', code: 'FRAC M01', group: 'Tembaga (multi-situs)', mode: 'kontak',
    targets: ['bakteri', 'bercak'], dose: 'Sesuai label (WP 56%)', market: ['Nordox 56 WP'], brands: [], level: 'cadangan',
    note: 'Satu kode dengan tembaga hidroksida.' },

  // ---------------- Fungisida sistemik (pengobatan) ----------------
  { id: 'difenokonazol', name: 'Difenokonazol', kind: 'fungisida', code: 'FRAC 3', group: 'Triazol (DMI)', mode: 'sistemik',
    targets: ['bercak', 'antraknosa', 'tepung'], dose: '0,5–1 ml/L (EC 250 g/L) · 8–16 ml/tangki', market: ['Score 250 EC'], brands: [], max: '3 kali', level: 'utama',
    note: 'Kuat untuk Cercospora/bercak daun. Dosis berlebih membuat tanaman kerdil sementara.' },
  { id: 'tebukonazol', name: 'Tebukonazol', kind: 'fungisida', code: 'FRAC 3', group: 'Triazol (DMI)', mode: 'sistemik',
    targets: ['bercak', 'antraknosa', 'tepung'], dose: 'Sesuai label (WP 25%)', market: ['Folicur 25 WP'], brands: [], max: '3 kali', level: 'cadangan',
    note: 'Satu kode dengan difenokonazol & heksakonazol.' },
  { id: 'heksakonazol', name: 'Heksakonazol', kind: 'fungisida', code: 'FRAC 3', group: 'Triazol (DMI)', mode: 'sistemik',
    targets: ['bercak', 'tepung'], dose: 'Sesuai label (SC 50 g/L)', brands: ['Anvil'], level: 'cadangan' },
  { id: 'azoksistrobin', name: 'Azoksistrobin', kind: 'fungisida', code: 'FRAC 11', group: 'Strobilurin (QoI)', mode: 'sistemik',
    targets: ['antraknosa', 'bercak', 'tepung'], dose: '0,5–1 ml/L (SC 250 g/L) · 8–16 ml/tangki', brands: ['Amistar'], level: 'cadangan',
    note: 'Risiko resistensi golongan 11 tinggi; hasil uji antraknosa di Indonesia berbeda antardaerah. Selalu campur dengan fungisida kontak, maksimal 1/3 dari total aplikasi.' },
  { id: 'azoksi-difeno', name: 'Azoksistrobin + difenokonazol', kind: 'fungisida', code: 'FRAC 11+3', group: 'Strobilurin + triazol', mode: 'sistemik',
    targets: ['antraknosa', 'bercak', 'tepung'], dose: '0,5–1 ml/L (SC 325 g/L) · 8–16 ml/tangki', market: ['Amistartop 325 SC'], brands: [], max: '3 kali', level: 'utama',
    note: 'Campuran dua cara kerja dalam satu botol. Hitung sebagai kode 11 DAN 3 saat menyusun rotasi.' },
  { id: 'pirakl-metiram', name: 'Piraklostrobin + metiram', kind: 'fungisida', code: 'FRAC 11+M03', group: 'Strobilurin + ditiokarbamat', mode: 'sistemik',
    targets: ['antraknosa', 'bercak', 'phyto'], dose: '1,5–2 g/L (WG 60%) · 24–32 g/tangki', brands: ['Cabrio Top'], level: 'utama', sop: true,
    note: 'Disebut di SOP untuk tanaman tua / tekanan penyakit tinggi.' },
  { id: 'triflok-tebu', name: 'Trifloksistrobin + tebukonazol', kind: 'fungisida', code: 'FRAC 11+3', group: 'Strobilurin + triazol', mode: 'sistemik',
    targets: ['antraknosa', 'bercak', 'tepung'], dose: '0,3–0,5 g/L (WG 75%) · 5–8 g/tangki', market: ['Nativo 75 WG'], brands: [], level: 'cadangan' },
  { id: 'fluopiram-tebu', name: 'Fluopiram + tebukonazol', kind: 'fungisida', code: 'FRAC 7+3', group: 'SDHI + triazol', mode: 'sistemik',
    targets: ['antraknosa', 'bercak', 'tepung'], dose: 'Sesuai label (SC 400 g/L)', brands: ['Luna Experience'], level: 'cadangan',
    note: 'Kode 7 jarang dipakai petani cabai: berguna sebagai putaran pemutus bila 3 & 11 mulai kurang mempan.' },
  { id: 'karbendazim', name: 'Karbendazim', kind: 'fungisida', code: 'FRAC 1', group: 'Benzimidazol (MBC)', mode: 'sistemik',
    targets: ['antraknosa', 'layu'], dose: 'Sesuai label', brands: ['Bavistin'], level: 'darurat',
    note: 'Resistensi antraknosa terhadap karbendazim sudah dilaporkan di Indonesia. Tidak disarankan untuk rotasi rutin.' },
  { id: 'metalaksil', name: 'Metalaksil-M + mankozeb', kind: 'fungisida', code: 'FRAC 4+M03', group: 'Fenilamida + ditiokarbamat', mode: 'sistemik',
    targets: ['phyto', 'antraknosa'], dose: '2–3 g/L (WP 68%) · ±2 sdm/tangki', market: ['Ridomil Gold MZ 4/64 WG'], brands: [], level: 'utama', sop: true,
    note: 'Dipakai Mas Udin sebagai terapi antraknosa: 1 sdm fungisida + 6 sdm kalsium / 20 L, kocor 50–100 ml/lubang, 2 kali.' },
  { id: 'dimetomorf', name: 'Dimetomorf', kind: 'fungisida', code: 'FRAC 40', group: 'CAA', mode: 'sistemik',
    targets: ['phyto'], dose: '1 g/L (WP 50%) · 16 g/tangki', market: ['Acrobat 50 WP'], brands: [], max: '3 kali', level: 'cadangan',
    note: 'Khusus Phytophthora (busuk batang/daun). Rotasi dengan metalaksil & propamokarb.' },
  { id: 'propamokarb', name: 'Propamokarb', kind: 'fungisida', code: 'FRAC 28', group: 'Karbamat', mode: 'sistemik',
    targets: ['phyto', 'layu'], dose: 'Sesuai label (SL 722 g/L), kocor', market: ['Previcur N 722 SL'], brands: [], max: '3 kali', level: 'cadangan' },
  { id: 'fosetil', name: 'Fosetil-Al', kind: 'fungisida', code: 'FRAC P07', group: 'Fosfonat', mode: 'sistemik',
    targets: ['phyto'], dose: 'Sesuai label (WP 80%)', brands: ['Aliette'], level: 'cadangan',
    note: 'Bergerak ke akar: cocok kocor pencegahan busuk pangkal batang musim hujan.' },
  { id: 'streptomisin', name: 'Streptomisin sulfat', kind: 'bakterisida', code: 'FRAC 25', group: 'Antibiotik', mode: 'sistemik',
    targets: ['bakteri'], dose: '0,5–1 g/L (WP 20%) · 8–16 g/tangki', market: ['Agrept 20 WP', 'Plantomycin 7 SP'], brands: [], level: 'darurat',
    note: 'Maksimal 2× per musim, rotasi dengan tembaga. Bakteri cepat kebal antibiotik.' },
  { id: 'piraklostrobin', name: 'Piraklostrobin (tunggal)', kind: 'fungisida', code: 'FRAC 11', group: 'Strobilurin (QoI)', mode: 'sistemik',
    targets: ['antraknosa', 'bercak'], dose: 'Sesuai label (250 g/L)', market: ['Cabrio 250 EC'], brands: [], max: '2 kali', level: 'cadangan',
    note: 'Berbeda dari Cabrio Top yang sudah dicampur metiram. Campur dengan fungisida kontak.' },
  { id: 'benomil', name: 'Benomil / metil tiofanat', kind: 'fungisida', code: 'FRAC 1', group: 'Benzimidazol (MBC)', mode: 'sistemik',
    targets: ['antraknosa', 'bercak', 'layu'], dose: 'Sesuai label', market: ['Benlox', 'Topsin M 70 WP', 'Topsin 500 SC'], brands: [], max: '3 kali', level: 'cadangan',
    note: 'Satu kode dengan karbendazim. Jamur patek yang kebal golongan ini sudah dilaporkan di Indonesia; jangan jadi andalan.' },
  { id: 'zorvec', name: 'Oksatiapiprolin + famoksadon', kind: 'fungisida', code: 'FRAC 49+11', group: 'OSBPI + QoI', mode: 'sistemik',
    targets: ['phyto'], dose: 'Sesuai label', market: ['Zorvec Encantia'], brands: [], max: '2 kali', level: 'utama',
    note: 'Corteva Indonesia memasarkannya untuk busuk batang Phytophthora pada cabai. Semprot dengan air cukup sampai batang basah merata.' },
  { id: 'simoksanil', name: 'Simoksanil', kind: 'fungisida', code: 'FRAC 27', group: 'Sianoasetamida', mode: 'sistemik',
    targets: ['phyto'], dose: 'Sesuai label', market: ['Cymoxil 50 WP', 'Curzate 64 WP'], brands: [], max: '3 kali', level: 'cadangan',
    note: 'Untuk Phytophthora. Daya tahannya pendek, biasanya dipasangkan dengan fungisida kontak.' },
  { id: 'mandipropamid', name: 'Mandipropamid + klorotalonil', kind: 'fungisida', code: 'FRAC 40+M05', group: 'CAA + kloronitril', mode: 'translaminar',
    targets: ['phyto'], dose: 'Sesuai label (SC 440 g/L)', market: ['Revus Opti 440 SC'], brands: [], max: '2 kali', level: 'cadangan',
    note: 'Kode 40 sama dengan dimetomorf, jadi jangan digilir dengannya.' },
  { id: 'fluopikolid', name: 'Fluopikolid + propineb', kind: 'fungisida', code: 'FRAC 43+M03', group: 'Benzamida + ditiokarbamat', mode: 'translaminar',
    targets: ['phyto'], dose: 'Sesuai label (WP 73%)', market: ['Trivia 73 WP'], brands: [], max: '3 kali', level: 'cadangan',
    note: 'Kode 43 berguna sebagai giliran untuk Phytophthora.' },
  { id: 'metalaksil-benih', name: 'Metalaksil (perlakuan benih)', kind: 'fungisida', code: 'FRAC 4', group: 'Fenilamida', mode: 'sistemik',
    targets: ['phyto', 'layu'], dose: 'Sesuai label, untuk benih (SD 35%)', market: ['Saromyl 35 SD'], brands: [], level: 'cadangan',
    note: 'Bentuk SD dibuat untuk melapisi benih, bukan untuk disemprot.' },
  { id: 'oksitetrasiklin', name: 'Oksitetrasiklin', kind: 'bakterisida', code: 'FRAC 41', group: 'Antibiotik', mode: 'sistemik',
    targets: ['bakteri'], dose: 'Sesuai label (AL 150 g/L)', market: ['Bactocyn 150 AL'], brands: [], max: '2 kali', level: 'darurat',
    note: 'Bakteri cepat kebal antibiotik. Gilir dengan tembaga.' },
  { id: 'trichoderma', name: 'Trichoderma spp.', kind: 'hayati', code: 'Hayati', group: 'Jamur antagonis', mode: 'hayati',
    targets: ['layu', 'phyto'], dose: '2 sdm / 20 L air, kocor', brands: ['Trico-G', 'Biotrico'], level: 'utama', sop: true,
    note: 'Kocor H-1 SOP Mas Udin. Jeda ≥ 7 hari dari fungisida kocor.' },
  { id: 'pgpr', name: 'Bacillus subtilis / Pseudomonas fluorescens', kind: 'hayati', code: 'Hayati', group: 'Bakteri antagonis (PGPR)', mode: 'hayati',
    targets: ['layu', 'bakteri'], dose: 'Sesuai label, kocor atau celup akar', brands: ['PGPR (berbagai produsen)'], level: 'cadangan',
    note: 'Pelindung zona akar dari Fusarium & Ralstonia. Jangan satu tangki dengan bakterisida/fungisida.' }
];

/** Merek dari sumber lebih dulu, lalu contoh yang belum dicocokkan. */
export const brandNames = (a: Active) => [...(a.market ?? []), ...a.brands];

export const byId = (id: string) => ACTIVES.find((a) => a.id === id);

/** Warna lencana per keluarga kode, agar mata cepat mengenali "kode sama". */
export function codeTone(code: string): string {
  if (code.startsWith('IRAC')) return 'irac';
  if (code.startsWith('FRAC M')) return 'frac-m';
  if (code.startsWith('FRAC')) return 'frac';
  return 'bio';
}
