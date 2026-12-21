import { useEffect, useRef } from 'react';
import type { AppState } from './types';
import { actions, getState, useStore } from './store';
import { subscribePush } from './push';
import { buildSchedule, doneKey } from './schedule';
import { addDays, todayISO } from './date';

export interface ReminderItem { date: string; planting: string; title: string; detail: string }

/** Tugas belum selesai (7 hari lalu s/d 45 hari ke depan) yang akan dikirim server pada hari-H. */
export function buildItems(s: AppState): ReminderItem[] {
  const from = addDays(todayISO(), -7), to = addDays(todayISO(), 45);
  const out: ReminderItem[] = [];
  for (const p of s.plantings)
    for (const t of buildSchedule(p, s.settings.endHst)) {
      if (t.date < from || t.date > to || s.done[doneKey(p.id, t.key)]) continue;
      if (t.expires && t.date < todayISO()) continue;
      const detail = t.items.slice(0, 2).join('; ');
      out.push({ date: t.date, planting: p.name, title: t.title, detail: detail.length > 190 ? detail.slice(0, 187) + '…' : detail });
    }
  return out;
}

async function call<T = unknown>(action: 'sync' | 'test' | 'pushtest' | 'status' | 'runnow', secret: string, body: unknown): Promise<T> {
  let r: Response;
  try {
    r = await fetch(`/api/wa?action=${action}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-secret': secret }, body: JSON.stringify(body) });
  } catch { throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.'); }
  const text = await r.text();
  let j: { error?: string } | null = null;
  try { j = JSON.parse(text); } catch { /* bukan JSON */ }
  if (!j) throw new Error('Server pengingat tidak ditemukan. Fitur ini hanya aktif di versi yang sudah di-deploy ke Vercel.');
  if (!r.ok) throw new Error(j.error ?? `Gagal (HTTP ${r.status})`);
  return j as T;
}

export async function syncReminders(s: AppState) {
  const w = s.settings.wa;
  try { await call('sync', w.secret, {
    enabled: w.enabled, phone: w.phone, tomorrow: w.tomorrow, hour: w.hour,
    push: { enabled: w.push, subscription: w.pushSub },
    items: w.enabled || w.push ? buildItems(s) : []
  }); } catch (e) { actions.patchWa({ syncError: e instanceof Error ? e.message : 'Gagal' }); throw e; }
  actions.patchWa({ lastSync: new Date().toISOString(), syncError: undefined });
}
export const sendTest = (s: AppState) => call<void>('test', s.settings.wa.secret, { phone: s.settings.wa.phone });
export const sendPushTest = (s: AppState) => call<void>('pushtest', s.settings.wa.secret, { subscription: s.settings.wa.pushSub });

export interface RunLog { at: string; via: 'cron' | 'manual'; push: string; wa: string; errors: string[] }
export interface ServerStatus {
  cronSecret: boolean; vapid: boolean; production: boolean; storage: boolean; storageError: string; synced: string;
  devices: number; thisDevice: boolean; items: number; today: number; lastCron: RunLog | null; lastTick: string;
}
export const getStatus = (s: AppState) => call<ServerStatus>('status', s.settings.wa.secret, { endpoint: s.settings.wa.pushSub?.endpoint ?? '' });
/** Sinkron, lalu jalankan jalur pengingat harian yang sama dengan cron. */
export async function runDailyNow(): Promise<RunLog> {
  await syncReminders(getState());
  return call<RunLog>('runnow', getState().settings.wa.secret, {});
}

/** Menyinkronkan jadwal ke server setiap ada perubahan (ditunda 1,5 detik). Sebab gagal disimpan dan tampil di Setelan. */
export function useAutoSync() {
  const s = useStore();
  const w = s.settings.wa;
  const latest = useRef(s);
  latest.current = s;
  // Langganan push bisa diganti browser sewaktu-waktu: samakan lagi setiap aplikasi dibuka.
  useEffect(() => {
    const w0 = getState().settings.wa;
    if (!w0.push || !w0.secret || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    subscribePush().then((sub) => { if (sub.endpoint !== getState().settings.wa.pushSub?.endpoint) actions.patchWa({ pushSub: sub }); }).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!w.secret || (!w.enabled && !w.push && !w.lastSync)) return;
    const t = setTimeout(() => { syncReminders(latest.current).catch(() => undefined); }, 1500);
    return () => clearTimeout(t);
  }, [s.plantings, s.done, s.settings.endHst, w.enabled, w.push, w.pushSub?.endpoint, w.phone, w.secret, w.tomorrow, w.hour]);
}
