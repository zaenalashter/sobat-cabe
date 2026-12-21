/**
 * Referensi kendala pada cabai: gejala, cara memastikan, penanganan, pencegahan, dan pilihan obat.
 * Rujukan: BPTP = "Hama dan Penyakit pada Tanaman Cabai serta Pengendaliannya" (BPTP Jambi, Kementan, 2014);
 * JICA = materi teknis hortikultura JICA berbahasa Indonesia (2022–2024); MB = artikel Mitra Bertani.
 * Entri tanpa `src` disusun dari pengetahuan umum.
 */
import type { Target } from './actives';

export type Group = 'daun' | 'layu' | 'buah' | 'hama' | 'hara';
export const GROUP_LABEL: Record<Group, string> = {
  daun: 'Daun & pucuk', layu: 'Layu & akar', buah: 'Bunga & buah', hama: 'Hama', hara: 'Kurang hara & cuaca'
};
export const SRC: Record<string, { label: string; url: string }> = {
  BPTP: { label: 'BPTP Jambi, Kementan (2014)', url: 'https://repository.pertanian.go.id/bitstream/handle/123456789/10254/14bookcabe.pdf' },
  JICA: { label: 'Materi JICA (2022–2024)', url: 'https://openjicareport.jica.go.jp/pdf/12377537_09.pdf' },
  MB: { label: 'Praktik petani, Mitra Bertani', url: 'https://mitrabertani.com/artikel/detail/Tanaman-Cabai-Layu-Jangan-Dicabut-Dulu-3-Kali-Kocor-Fungisida-Ini-Bisa-Menghentikan-Penyebaran-Layu' }
};

export interface Problem {
  id: string;
  name: string;
  groups: Group[];
  symptom: string;
  cause: string;
  check?: string; // cara memastikan / membedakan
  steps: string[];
  prevent?: string[];
  target?: Target; // saringan di halaman bahan aktif
  actives?: string[]; // id di data/actives
  noDrug?: string; // alasan bila obat tidak menyembuhkan
  src?: (keyof typeof SRC)[];
}

export const PROBLEMS: Problem[] = [
  // ---------------- Layu & akar ----------------
  {
    id: 'busuk-batang', target: 'phyto', name: 'Busuk pangkal batang (Phytophthora)', groups: ['layu'],
    symptom: 'Pangkal batang coklat kehitaman, tanaman layu mendadak',
    cause: 'Jamur air Phytophthora. Cepat menyebar saat hujan dan air menggenang.',
    check: 'Potong pangkal batang lalu celupkan ke air bening. Tidak keluar cairan keruh berarti bukan layu bakteri.',
    steps: [
      'Alirkan genangan dan perdalam parit. Ini yang paling menentukan.',
      'Cabut tanaman yang pangkalnya busuk, bawa keluar lahan. Batang yang sudah busuk tidak bisa disembuhkan.',
      'Kocor tanaman di sekitarnya. Contoh urutan mingguan dari petani: tembaga → klorotalonil + metalaksil → metalaksil + mankozeb, takaran ikut label.',
      'Jangan mengocor Trichoderma bersamaan. Beri jeda minimal 7 hari.'
    ],
    prevent: ['Bedengan tinggi dan parit lancar', 'Kandang harus matang', 'Jangan menanam cabai, tomat, terung, atau kentang terus-menerus di lahan yang sama'],
    actives: ['metalaksil', 'zorvec', 'dimetomorf', 'propamokarb', 'simoksanil', 'mandipropamid', 'fosetil', 'tembaga'], src: ['MB', 'JICA']
  },
  {
    id: 'layu-fusarium', target: 'layu', name: 'Layu Fusarium', groups: ['layu'],
    symptom: 'Layu bertahap dari daun bawah, daun menguning',
    cause: 'Jamur tanah Fusarium oxysporum.',
    check: 'Belah batang bawah: bagian dalamnya coklat. Layunya pelan dan daunnya menguning; pada layu bakteri daun tetap hijau.',
    steps: ['Cabut dan musnahkan tanaman sakit beserta akarnya', 'Kocor lubang bekas dan tanaman sekitarnya', 'Obat hanya pilihan terakhir; tanaman yang sudah layu berat jarang pulih'],
    prevent: ['Trichoderma atau Gliocladium diberikan bersama pupuk dasar', 'Naikkan pH bila tanah masam', 'Pergiliran tanaman dan jemur tanah sebelum tanam'],
    actives: ['trichoderma', 'pgpr', 'benomil', 'karbendazim'], src: ['BPTP', 'JICA']
  },
  {
    id: 'layu-bakteri', target: 'bakteri', name: 'Layu bakteri (Ralstonia)', groups: ['layu'],
    symptom: 'Layu tiba-tiba, tetapi daun masih hijau',
    cause: 'Bakteri Ralstonia solanacearum. Menular lewat tanah, air, bibit, alat, dan nematoda.',
    check: 'Celupkan potongan batang bawah ke air jernih. Keluar cairan keruh seperti asap berarti layu bakteri.',
    steps: ['Cabut dan musnahkan tanaman sakit; jangan dialiri air ke tanaman lain', 'Rendam alat 30 menit dalam pemutih klorin 1 bagian : air 9 bagian', 'Kerjakan bagian yang sakit paling akhir', 'Bakterisida hanya pilihan terakhir untuk tanaman di sekitarnya'],
    prevent: ['Pergiliran tanaman, hindari sefamili terung', 'Benih dan bibit sehat', 'Jangan melukai akar saat menyiang'],
    actives: ['tembaga', 'oksitetrasiklin', 'streptomisin', 'pgpr'], noDrug: 'Fungisida biasa tidak mempan karena penyebabnya bakteri.', src: ['BPTP', 'JICA']
  },
  {
    id: 'rebah-semai', target: 'layu', name: 'Rebah semai', groups: ['layu'],
    symptom: 'Bibit rebah, pangkal batang mengecil dan basah',
    cause: 'Jamur tanah (Pythium, Rhizoctonia). Media terlalu basah dan persemaian terlalu rapat.',
    steps: ['Buang bibit rebah beserta medianya', 'Kurangi siraman, beri cahaya dan angin', 'Bila masih menyebar, siram fungisida sesuai label untuk persemaian'],
    prevent: ['Media semai baru dan bersih', 'Siram pagi, jangan sampai becek', 'Trichoderma pada media sebelum semai'],
    actives: ['propamokarb', 'kaptan', 'metalaksil-benih', 'trichoderma']
  },
  {
    id: 'nematoda', target: 'nematoda', name: 'Nematoda puru akar', groups: ['layu', 'hama'],
    symptom: 'Tanaman kerdil dan layu siang hari, akar berbintil',
    cause: 'Cacing sangat kecil Meloidogyne. Sering pada tanah miskin bahan organik dan ditanami terus-menerus.',
    check: 'Cabut satu tanaman. Ada bintil atau bengkak menyatu dengan akar dan tidak bisa dilepas.',
    steps: ['Cabut tanaman parah beserta seluruh akarnya, jangan ditinggal di lahan', 'Tambah bahan organik matang', 'Cuci alat sebelum pindah lahan'],
    prevent: ['Jemur tanah tertutup plastik bening 3–4 minggu sebelum tanam', 'Pergiliran tanaman, tanam kenikir atau tagetes'],
    actives: ['fluopiram'], src: ['JICA']
  },
  // ---------------- Daun ----------------
  {
    id: 'bercak-daun', target: 'bercak', name: 'Bercak daun Cercospora', groups: ['daun'],
    symptom: 'Bercak bulat, tengah pucat, tepi coklat',
    cause: 'Jamur Cercospora, ramai saat hujan terus-menerus.',
    check: 'Tengah bercak pucat atau putih, yang tua bisa berlubang. Bila kecil, basah, dan bertepi kuning, curigai bakteri.',
    steps: ['Petik daun sakit dan bawa keluar lahan', 'Tunda nutrisi daun dan pupuk tinggi nitrogen', 'Semprot obat sistemik + kontak, ganti kode di semprotan berikutnya', 'Mode bercak daun di menu Obat menyusun langkah 12 hari'],
    prevent: ['Buang sisa tanaman sakit', 'Perbaiki drainase', 'Bibit sehat, jarak tanam tidak rapat'],
    actives: ['difenokonazol', 'azoksi-difeno', 'mankozeb', 'klorotalonil', 'propineb', 'triflok-tebu'], src: ['BPTP']
  },
  {
    id: 'bercak-alternaria', target: 'bercak', name: 'Bercak kering Alternaria', groups: ['daun'],
    symptom: 'Bercak coklat bergaris melingkar seperti papan sasaran',
    cause: 'Jamur Alternaria, sering mulai dari daun tua.',
    steps: ['Petik daun bawah yang sakit', 'Semprot fungisida kontak; tambah sistemik bila menyebar'],
    prevent: ['Jaga pemupukan tetap cukup', 'Hindari daun basah semalaman'],
    actives: ['difenokonazol', 'azoksi-difeno', 'propineb', 'klorotalonil']
  },
  {
    id: 'bercak-bakteri', target: 'bakteri', name: 'Bercak bakteri', groups: ['daun'],
    symptom: 'Bercak kecil basah bertepi kuning, daun mudah rontok',
    cause: 'Bakteri Xanthomonas. Menyebar lewat percikan air dan benih.',
    check: 'Pagi hari bercak tampak basah berminyak bila dilihat dari bawah daun.',
    steps: ['Jangan bekerja di lahan saat daun basah', 'Petik daun sakit', 'Semprot tembaga; antibiotik maksimal 2 kali per musim'],
    prevent: ['Benih sehat', 'Mulsa untuk mengurangi percikan tanah'],
    actives: ['tembaga', 'tembaga-oksida', 'oksitetrasiklin', 'streptomisin'], noDrug: 'Fungisida biasa tidak mempan karena penyebabnya bakteri.', src: ['JICA']
  },
  {
    id: 'embun-tepung', target: 'tepung', name: 'Embun tepung', groups: ['daun'],
    symptom: 'Lapisan putih seperti tepung di bawah daun',
    cause: 'Jamur embun tepung, sering saat siang kering dan malam lembap.',
    steps: ['Petik daun yang parah', 'Semprot sampai bawah daun', 'Belerang jangan dipakai saat terik'],
    actives: ['belerang', 'difenokonazol', 'azoksi-difeno', 'heksakonazol']
  },
  {
    id: 'virus-kuning', target: 'kutu', name: 'Virus kuning (Gemini)', groups: ['daun', 'hama'],
    symptom: 'Pucuk kuning terang, daun kecil menggulung, tanaman kerdil',
    cause: 'Virus Gemini yang dibawa kutu kebul.',
    check: 'Goyangkan tanaman. Serangga putih kecil beterbangan berarti ada kutu kebul.',
    steps: ['Cabut tanaman muda yang sakit supaya tidak menular', 'Kendalikan kutu kebul, sasar bawah daun', 'Tanaman yang sudah berbuah: beri pupuk cukup agar tetap menghasilkan', 'Bersihkan ciplukan, babadotan, dan gulma inang lain'],
    prevent: ['Mulsa plastik perak', 'Tanaman pagar jagung atau tagetes', 'Varietas tahan dan bibit dari persemaian berjaring'],
    actives: ['diafentiuron', 'spirotetramat', 'pimetrozin', 'imidakloprid', 'tiametoksam', 'beauveria'], noDrug: 'Tidak ada obat untuk virusnya. Obat di bawah hanya untuk kutu pembawanya.', src: ['BPTP', 'JICA']
  },
  {
    id: 'virus-mosaik', target: 'kutu', name: 'Virus mosaik & keriting', groups: ['daun'],
    symptom: 'Daun belang hijau muda-tua, keriput, dan kecil',
    cause: 'Virus yang dibawa kutu daun dan thrips, atau menular lewat getah di tangan dan alat.',
    check: 'Belangnya tidak teratur dan tidak membaik setelah dipupuk. Kurang hara polanya rata di banyak tanaman.',
    steps: ['Cabut tanaman yang parah', 'Cuci tangan dan alat setelah memegang tanaman sakit', 'Kendalikan kutu daun dan thrips'],
    prevent: ['Bibit sehat', 'Jangan merempel tanaman sehat setelah tanaman sakit'],
    actives: ['imidakloprid', 'pimetrozin', 'abamektin', 'spinetoram'], noDrug: 'Tidak ada obat untuk virusnya. Obat di bawah hanya untuk hama pembawanya.', src: ['BPTP', 'JICA']
  },
  // ---------------- Buah ----------------
  {
    id: 'antraknosa', target: 'antraknosa', name: 'Patek (antraknosa)', groups: ['buah'],
    symptom: 'Bercak cekung basah pada buah, melingkar hitam atau oranye',
    cause: 'Jamur Colletotrichum. Terbawa benih dan menyebar lewat percikan hujan.',
    steps: ['Petik semua buah sakit, bawa keluar lahan, jangan ditumpuk di bedengan', 'Semprot pelindung sebelum hujan', 'Infeksi ringan: pelindung tiap minggu. Bila parah: pelindung dan sistemik bergantian tiap minggu', 'Terapi dari Mas Udin: 6 sdm kalsium + 1 sdm fungisida metalaksil per 20 L, kocor 50–100 ml/lubang, sore, 2 kali'],
    prevent: ['Benih sehat', 'Pergiliran tanaman', 'Jarak tanam longgar dan buah tidak menyentuh tanah'],
    actives: ['mankozeb', 'propineb', 'klorotalonil', 'kaptan', 'difenokonazol', 'azoksi-difeno', 'pirakl-metiram', 'triflok-tebu'], src: ['BPTP', 'JICA']
  },
  {
    id: 'lalat-buah', target: 'lalat', name: 'Lalat buah', groups: ['buah', 'hama'],
    symptom: 'Titik hitam di pangkal buah, buah busuk, berbelatung, lalu rontok',
    cause: 'Lalat Bactrocera bertelur di dalam buah. Paling berat saat musim hujan.',
    steps: ['Pungut dan kubur buah jatuh setiap hari', 'Pasang perangkap metil eugenol: 1 ml per perangkap, 40 perangkap per hektar', 'Ganti cairannya tiap 2 minggu sampai panen selesai'],
    prevent: ['Pasang perangkap sejak tanaman umur 2 minggu', 'Pergiliran tanaman'],
    actives: ['metileugenol', 'spinosad'], noDrug: 'Semprotan biasa kurang berguna karena telur dan belatung ada di dalam buah.', src: ['BPTP', 'JICA']
  },
  {
    id: 'ujung-buah', name: 'Busuk ujung buah', groups: ['buah', 'hara'],
    symptom: 'Ujung buah coklat kehitaman, kering, dan cekung',
    cause: 'Kalsium tidak sampai ke buah. Sering karena tanah kering, atau pupuk amonium, kalium, atau magnesium berlebih.',
    check: 'Selalu di ujung buah dan tidak menular. Patek bisa di mana saja pada buah.',
    steps: ['Siram teratur, jangan kering lalu basah kuyup', 'Beri kalsium: Cal-Ha semprot sesuai SOP', 'Kurangi dulu pupuk tinggi nitrogen dan kalium'],
    prevent: ['Dolomit saat olah tanah bila pH rendah', 'Mulsa agar lengas tanah stabil'], src: ['JICA']
  },
  {
    id: 'rontok', name: 'Bunga & buah muda rontok', groups: ['buah', 'hara'],
    symptom: 'Bunga atau buah kecil banyak yang gugur',
    cause: 'Nitrogen atau air terlalu banyak atau terlalu sedikit, suhu ekstrem, kurang boron, atau serangan thrips.',
    check: 'Ketuk bunga di atas kertas putih. Bila ada serangga kecil memanjang, tangani thrips dulu.',
    steps: ['Atur siraman', 'Lanjutkan Kalinet dan Cal-Ha sesuai jadwal', 'Tunda pupuk tinggi nitrogen bila daun terlalu rimbun'], src: ['JICA']
  },
  {
    id: 'ulat-buah', target: 'ulat', name: 'Ulat buah & ulat grayak', groups: ['buah', 'hama'],
    symptom: 'Buah berlubang ada kotoran ulat, daun bolong',
    cause: 'Ulat Helicoverpa dan Spodoptera. Aktif sore sampai malam.',
    steps: ['Petik buah berlubang, kumpulkan kelompok telur di bawah daun', 'Semprot sore saat ulat masih kecil', 'Ganti kode bila disemprot ulang'],
    prevent: ['Bersihkan gulma', 'Perangkap feromon'],
    actives: ['bt', 'emamektin', 'klorantraniliprol', 'spinetoram', 'lufenuron', 'piridalil'], src: ['JICA']
  },
  // ---------------- Hama ----------------
  {
    id: 'thrips', target: 'thrips', name: 'Thrips', groups: ['hama', 'daun'],
    symptom: 'Daun keriting ke atas, bagian bawah keperakan',
    cause: 'Thrips parvispinus. Cepat berkembang saat kemarau dan membawa virus.',
    check: 'Ketuk pucuk atau bunga di atas kertas putih. Thrips tampak kecil memanjang dan bergerak.',
    steps: ['Pasang perangkap kuning berlem, 40 buah per hektar, sejak umur 2 minggu', 'Semprot bila kerusakan sekitar 15% atau lebih per tanaman contoh', 'Sasar bawah daun, pucuk, dan bunga', 'Ganti kode obat; satu kode terus-menerus membuat thrips kebal'],
    prevent: ['Mulsa perak', 'Tanam kenikir kuning sebagai perangkap', 'Potong bagian yang terserang parah'],
    actives: ['abamektin', 'spinetoram', 'klorfenapir', 'diafentiuron', 'siantraniliprol', 'lufenuron', 'fipronil', 'integrete'], src: ['BPTP', 'JICA']
  },
  {
    id: 'tungau', target: 'tungau', name: 'Tungau', groups: ['hama', 'daun'],
    symptom: 'Daun keriting ke bawah, kaku, berwarna tembaga',
    cause: 'Tungau kuning dan tungau merah. Berat saat kemarau.',
    check: 'Daun melengkung ke bawah (thrips ke atas). Tungau sangat kecil, perlu kaca pembesar.',
    steps: ['Potong dan musnahkan pucuk yang parah', 'Pakai akarisida, sasar bawah daun', 'Hindari piretroid karena membunuh musuh alaminya'],
    actives: ['abamektin', 'piridaben', 'diafentiuron', 'propargit', 'spiromesifen', 'klorfenapir', 'belerang'], src: ['BPTP']
  },
  {
    id: 'kutu-kebul', target: 'kutu', name: 'Kutu kebul', groups: ['hama'],
    symptom: 'Serangga putih kecil beterbangan saat tanaman digoyang',
    cause: 'Bemisia tabaci, pembawa virus kuning.',
    steps: ['Pasang perangkap kuning', 'Bersihkan gulma inang', 'Semprot bawah daun, pagi hari', 'Ganti kode; jangan imidakloprid lalu tiametoksam karena kodenya sama'],
    prevent: ['Mulsa perak dan tanaman pagar jagung', 'Persemaian berjaring'],
    actives: ['diafentiuron', 'spirotetramat', 'pimetrozin', 'imidakloprid', 'tiametoksam', 'integrete', 'siantraniliprol', 'beauveria'], src: ['BPTP']
  },
  {
    id: 'kutu-daun', target: 'kutu', name: 'Kutu daun', groups: ['hama', 'daun'],
    symptom: 'Kutu bergerombol di pucuk, daun mengerut, lengket, dan berjelaga',
    cause: 'Myzus dan Aphis. Ramai saat kemarau, pembawa virus mosaik.',
    steps: ['Serangan sedikit: pijat atau semprot air ke pucuk', 'Obat bila lebih dari 50 kutu per tanaman muda', 'Kendalikan semut karena melindungi kutu'],
    prevent: ['Jangan berlebihan nitrogen', 'Biarkan kumbang macan dan laba-laba hidup'],
    actives: ['imidakloprid', 'asetamiprid', 'pimetrozin', 'tiametoksam'], src: ['BPTP']
  },
  // ---------------- Hara & cuaca ----------------
  {
    id: 'kurang-n', name: 'Kurang nitrogen', groups: ['hara', 'daun'],
    symptom: 'Daun bawah kuning merata, tanaman kurus',
    cause: 'Pupuk kurang, tercuci hujan, atau akar terganggu genangan.',
    check: 'Mulai dari daun tua. Cek dulu akar dan genangan sebelum menambah pupuk.',
    steps: ['Jalankan susulan sesuai jadwal', 'Alirkan genangan', 'Cek pH tanah']
  },
  {
    id: 'kurang-k', name: 'Kurang kalium', groups: ['hara', 'daun'],
    symptom: 'Tepi daun tua kuning lalu kering seperti terbakar',
    cause: 'Kebutuhan kalium naik saat berbuah.',
    steps: ['Pastikan semprot Kalinet sesuai jadwal', 'Bila memakai KNO3 putih, jadikan pengganti Kalinet, bukan tambahan'],
    prevent: ['Jangan berlebihan: kalium mengganggu serapan kalsium dan magnesium']
  },
  {
    id: 'kurang-mg', name: 'Kurang magnesium', groups: ['hara', 'daun'],
    symptom: 'Daun tua kuning, tetapi tulang daunnya tetap hijau',
    cause: 'Tanah masam atau kalium berlebih.',
    steps: ['Semprot magnesium sulfat sesuai label', 'Dolomit bila tanah masam', 'Kurangi kalium bila berlebih']
  },
  {
    id: 'kurang-fe', name: 'Kurang besi & unsur mikro', groups: ['hara', 'daun'],
    symptom: 'Daun muda kuning, tulang daun hijau',
    cause: 'pH terlalu tinggi atau akar terganggu.',
    check: 'Mulai dari daun muda. Kurang magnesium mulai dari daun tua.',
    steps: ['Cek pH, hentikan kapur bila sudah di atas 6,8', 'Semprot unsur mikro chelate seperti Vitaron SL']
  },
  {
    id: 'kerdil', name: 'Tanaman kerdil', groups: ['hara', 'layu'],
    symptom: 'Tanaman tidak kunjung besar',
    cause: 'Tanah masam atau padat, akar rusak, kandang mentah, nematoda, atau virus.',
    check: 'Cabut satu tanaman dan lihat akarnya: sehat berwarna putih, sakit berwarna coklat atau berbintil.',
    steps: ['Cek pH, beri dolomit bila di bawah 5,5', 'Gemburkan tanah dan perbaiki parit', 'Bila akar berbintil, lihat bagian nematoda']
  },
  {
    id: 'daun-terbakar', name: 'Daun terbakar obat', groups: ['daun', 'hara'],
    symptom: 'Daun coklat atau hitam 1–3 hari setelah disemprot',
    cause: 'Takaran terlalu pekat, campuran tidak cocok, atau disemprot saat terik.',
    steps: ['Bilas dengan semprotan air bersih', 'Berhenti menyemprot 2–3 hari', 'Beri asam amino setelah mulai pulih'],
    prevent: ['Uji campuran di gelas dan di 2–3 tanaman dulu', 'Semprot pagi atau sore']
  },
  {
    id: 'terbakar-matahari', name: 'Buah terbakar matahari', groups: ['buah', 'hara'],
    symptom: 'Bagian buah yang kena matahari memutih dan tipis',
    cause: 'Buah terbuka karena daun rontok atau terlalu banyak dirempel.',
    check: 'Hanya di sisi yang menghadap matahari.',
    steps: ['Petik buah yang rusak agar tidak ditumbuhi jamur', 'Jaga daun tetap rimbun', 'Tangani penyebab daun rontok'], src: ['JICA']
  }
];
