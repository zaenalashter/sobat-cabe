import type { Planting, Task } from './types';
import { rollingOn } from './rolling';
import { baseFert, drench, npkKg } from './calc';
import { buildSchedule } from './schedule';

export const SDM_POWDER_KG = 0.0125; // 1 sdm serbuk ≈ 12,5 g (perkiraan; PDF: 2 sdm mankozeb ≈ 20–30 g)
export const defSprayTanks = (plants: number) => Math.max(1, Math.round(plants / 300));

export interface Need { productId: string; qty: number; basis: string[] }

/** Kebutuhan bahan satu musim sesuai jadwal. Total spray bergantung pada jumlah tangki per aplikasi (perkiraan). */
export function seasonNeeds(p: Planting, endHst: number): Need[] {
  const tasks = buildSchedule(p, endHst);
  const tk = p.sprayTanks ?? defSprayTanks(p.plants);
  const map = new Map<string, Need>();
  const add = (productId: string, qty: number, basis: string) => {
    const n = map.get(productId) ?? { productId, qty: 0, basis: [] };
    n.qty += qty; n.basis.push(basis); map.set(productId, n);
  };
  const cnt = (re: RegExp) => tasks.filter((t) => re.test(t.key)).length;

  const bf = baseFert(p.plants);
  add('kandang', bf.kandangKg, 'Pupuk dasar');
  add('phonska', bf.phonskaKg, 'Pupuk dasar');
  add('sp36', bf.sp36Kg, 'Pupuk dasar');

  const h1 = drench(p.plants, 150).liters;
  add('trichoderma', (2 * h1 * SDM_POWDER_KG) / 20, 'Kocor H-1 (2 sdm/20 L)');
  add('silica', (1 * h1 * SDM_POWDER_KG) / 20, 'Kocor H-1 (1 sdm/20 L)');
  add('powersoil', (2 * h1 * SDM_POWDER_KG) / 20, 'Kocor H-1 (2 sdm/20 L)');

  const k = drench(p.plants).liters;
  add('mordenfol', (3 * 100 * k) / 20 / 1000, 'Kocor akar 3× (100 ml/20 L)');
  add('amino', (3 * 50 * k) / 20 / 1000, 'Kocor akar 3× (50 ml/20 L)');

  add('npk', cnt(/^susulan/) * npkKg(p.plants, p.holes).mid, `Susulan ${cnt(/^susulan/)}× (${p.holes} sdm/tanaman)`);
  add('mankozeb', (cnt(/^fungi/) * 2 * k * SDM_POWDER_KG) / 20, `Fungisida kocor ${cnt(/^fungi/)}× (2 sdm/20 L)`);

  const nv = cnt(/^spv/), ng = tasks.filter((t) => /^spg/.test(t.key)).length;
  const nCal = tasks.filter((t) => /^spg/.test(t.key) && t.title.includes('Cal-Ha')).length;
  const nVit = ng - nCal;
  add('amino', (nv * tk * 50) / 1000, `Spray vegetatif ${nv}× (50 ml/16 L)`);
  add('kalinet', (ng * tk * 100) / 1000, `Spray generatif ${ng}× × ${tk} tangki (100 ml/16 L)`);
  if (rollingOn(p)) {
    // Hitung per kode putaran rolling (termasuk spray mode bercak)
    const sprays = tasks.filter((t) => t.rot && t.cat === 'spray');
    const n = (pred: (r: NonNullable<Task['rot']>) => boolean) => sprays.filter((t) => pred(t.rot!)).length;
    const nAba = n((r) => r.ins === 'IRAC 6');
    const nIns = n((r) => !!r.ins && r.ins !== 'IRAC 6');
    const nM03 = n((r) => r.con === 'FRAC M03');
    const nM05 = n((r) => r.con === 'FRAC M05');
    const nF3 = n((r) => r.sys === 'FRAC 3');
    const nF11 = n((r) => r.sys === 'FRAC 11+M03');
    if (nAba) add('abamektin', (nAba * tk * 15) / 1000, `Rolling IRAC 6: ${nAba}× × ${tk} tangki (15 ml/16 L)`);
    if (nIns) add('insektisida', (nIns * tk * 12) / 1000, `Rolling IRAC 12A/5/13: ${nIns}× (±12 ml/16 L rata-rata)`);
    if (nM03) add('mankozeb', nM03 * tk * 2 * SDM_POWDER_KG, `Spray kontak M03 ${nM03}× (2 sdm/16 L)`);
    if (nM05) add('klorotalonil', (nM05 * tk * 24) / 1000, `Spray kontak M05 ${nM05}× (±24 g/16 L)`);
    if (nF3) add('difenokonazol', (nF3 * tk * 12) / 1000, `Sistemik FRAC 3: ${nF3}× (±12 ml/16 L)`);
    if (nF11) add('cabrio', (nF11 * tk * 28) / 1000, `Sistemik FRAC 11+M03: ${nF11}× (±28 g/16 L)`);
  } else {
    add('abamektin', (nv * tk * 15) / 1000, `Spray vegetatif ${nv}× × ${tk} tangki (15 ml/16 L)`);
    add('insektisida', (ng * tk * 20) / 1000, `Spray generatif ${ng}× (20 ml/16 L)`);
  }
  const nKal = cnt(/^kalsium/);
  if (nKal) add('calha', (nKal * 6 * k * SDM_POWDER_KG) / 20, `Kocor kalsium ${nKal}× (6 sdm/20 L, opsional)`);
  add('calha', nCal * tk * 2 * SDM_POWDER_KG, `Cal-Ha ${nCal}× (2 sdm/16 L)`);
  add('vitaron', (nVit * tk * 25) / 1000, `Vitaron SL ${nVit}× (25 ml/16 L)`);
  add('amino', (tk * 50) / 1000, 'Spray 85 HST');
  add('mankozeb', tk * 2 * SDM_POWDER_KG, 'Spray menjelang merah (2 sdm/16 L)');
  return [...map.values()];
}
