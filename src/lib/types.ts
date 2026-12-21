export type Variety = 'rawit' | 'keriting';

export interface Planting {
  id: string;
  name: string;
  variety: Variety;
  plantDate: string; // YYYY-MM-DD = 0 HST
  plants: number;
  holes: 1 | 2; // lubang susulan per tanaman
  shift: number; // geser jadwal (hari, negatif = dimajukan) untuk fase setelah tanam
  includeSaran: boolean; // sertakan tugas opsional "SARAN SAYA"
  capital?: number; // modal (Rp)
  sprayTanks?: number; // tangki 16 L per aplikasi spray (perkiraan, untuk daftar belanja)
  rolling?: boolean; // program rolling obat (default aktif)
  fungiSpray?: boolean; // program fungisida spray tambahan (default mati: SOP Mas Udin hanya kocor)
  season?: 'auto' | 'hujan' | 'kemarau'; // menentukan program fungisida
  busukFrom?: string; // YYYY-MM-DD mode darurat busuk batang diaktifkan
  bercakFrom?: string; // YYYY-MM-DD mode darurat bercak daun diaktifkan
  createdAt: string;
}

export interface Harvest {
  id: string;
  plantingId: string;
  date: string;
  kg: number;
  price?: number; // Rp/kg
}

export type Category = 'persiapan' | 'tanam' | 'kocor' | 'susulan' | 'fungisida' | 'spray' | 'perawatan' | 'panen';
export type Source = 'SOP' | 'SARAN' | '920';

export interface Task {
  key: string;
  baseHst: number;
  hst: number;
  date: string;
  cat: Category;
  title: string;
  method: string;
  items: string[];
  note?: string;
  sources: Source[];
  optional?: boolean;
  expires?: boolean; // tidak perlu dikejar bila terlewat (mis. pemeriksaan mingguan)
  rot?: { ins?: string; con?: string; sys?: string }; // kode IRAC/FRAC putaran ini
}

export interface WaSettings {
  enabled: boolean;
  phone: string;
  secret: string; // kode rahasia (APP_SECRET di server)
  tomorrow: boolean; // sertakan tugas besok
  hour: number; // jam pengingat harian (WIB)
  push: boolean; // notifikasi push aktif di perangkat ini
  pushSub?: { endpoint: string; keys: { p256dh: string; auth: string } };
  lastSync?: string;
  syncError?: string; // sebab gagal sinkron terakhir
}

export interface Settings {
  notify: boolean;
  wa: WaSettings;
  endHst: number; // akhir jadwal spray generatif
}

export type ProductCat = 'pupuk' | 'hayati' | 'nutrisi' | 'fungisida' | 'insektisida' | 'sarana';
export interface Product {
  id: string;
  name: string;
  cat: ProductCat;
  unit: 'kg' | 'L' | 'unit';
  desc?: string;
  refLow?: number; // patokan harga per unit dari panduan
  refHigh?: number;
  manual?: boolean; // tidak dihitung otomatis di daftar belanja
  custom?: boolean;
}
/** Catatan pembelian ('beli') atau pengecekan harga ('cek'). */
export interface Entry {
  id: string;
  kind: 'beli' | 'cek';
  date: string;
  productId: string;
  qty: number;
  total: number; // Rp untuk qty tsb
  store?: string;
  plantingId?: string;
  note?: string;
}

export interface AppState {
  plantings: Planting[];
  entries: Entry[];
  customProducts: Product[];
  shopDone: Record<string, boolean>; // `${plantingId}:${productId}`
  harvests: Harvest[];
  done: Record<string, string>; // `${plantingId}:${taskKey}` -> ISO tanggal selesai
  settings: Settings;
}
