import { useEffect, useRef } from 'react';
import type { AppState } from './types';
import { actions, useStore } from './store';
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
      const detail = t.items.slice(0, 2).join('; ');
      out.push({ date: t.date, planting: p.name, title: t.title, detail: detail.length > 190 ? detail.slice(0, 187) + '…' : detail });
    }
  return out;
}

async function call(action: 'sync' | 'test' | 'pushtest', secret: string, body: unknown) {
  let r: Response;
  try {
    r = await fetch(`/api/wa?action=${action}`, { method: 'POST', headers: { 'content-type': 'application/json', 'x-app-secret': secret }, body: JSON.stringify(body) });
  } catch { throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.'); }
  const text = await r.text();
  let j: { error?: string } | null = null;
  try { j = JSON.parse(text); } catch { /* bukan JSON */ }
  if (!j) throw new Error('Server pengingat tidak ditemukan. Fitur ini hanya aktif di versi yang sudah di-deploy ke Vercel.');
  if (!r.ok) throw new Error(j.error ?? `Gagal (HTTP ${r.status})`);
}

export async function syncReminders(s: AppState) {
  const w = s.settings.wa;
  await call('sync', w.secret, {
    enabled: w.enabled, phone: w.phone, tomorrow: w.tomorrow,
    push: { enabled: w.push, subscription: w.pushSub },
    items: w.enabled || w.push ? buildItems(s) : []
  });
  actions.patchWa({ lastSync: new Date().toISOString() });
}
export const sendTest = (s: AppState) => call('test', s.settings.wa.secret, { phone: s.settings.wa.phone });
export const sendPushTest = (s: AppState) => call('pushtest', s.settings.wa.secret, { subscription: s.settings.wa.pushSub });

/** Menyinkronkan jadwal ke server setiap ada perubahan (ditunda 1,5 detik). Gagal diam-diam; status ada di Setelan. */
export function useAutoSync() {
  const s = useStore();
  const w = s.settings.wa;
  const latest = useRef(s);
  latest.current = s;
  useEffect(() => {
    if (!w.secret || (!w.enabled && !w.push && !w.lastSync)) return;
    const t = setTimeout(() => { syncReminders(latest.current).catch(() => undefined); }, 1500);
    return () => clearTimeout(t);
  }, [s.plantings, s.done, s.settings.endHst, w.enabled, w.push, w.pushSub?.endpoint, w.phone, w.secret, w.tomorrow]);
}
