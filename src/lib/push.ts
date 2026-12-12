import type { WaSettings } from './types';

export const pushSupported = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;

async function publicKey(): Promise<Uint8Array<ArrayBuffer>> {
  let text = '';
  try { text = await (await fetch('/api/wa?action=vapid')).text(); } catch { throw new Error('Tidak bisa terhubung ke server.'); }
  let j: { publicKey?: string; error?: string } | null = null;
  try { j = JSON.parse(text); } catch { /* bukan JSON */ }
  if (!j) throw new Error('Server pengingat tidak ditemukan. Fitur ini hanya aktif di versi yang sudah di-deploy ke Vercel.');
  if (!j.publicKey) throw new Error(j.error ?? 'Kunci VAPID belum diatur di server.');
  const bin = atob(j.publicKey.replace(/-/g, '+').replace(/_/g, '/'));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

/** Meminta izin, lalu berlangganan push di perangkat ini. */
export async function subscribePush(): Promise<NonNullable<WaSettings['pushSub']>> {
  if (!pushSupported()) throw new Error('Browser ini tidak mendukung notifikasi push.');
  if ((await Notification.requestPermission()) !== 'granted') throw new Error('Izin notifikasi ditolak. Aktifkan lewat pengaturan situs di browser.');
  const key = await publicKey();
  const reg = await navigator.serviceWorker.ready;
  const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }));
  const j = sub.toJSON();
  if (!j.endpoint || !j.keys?.p256dh || !j.keys.auth) throw new Error('Langganan push tidak lengkap. Coba lagi.');
  return { endpoint: j.endpoint, keys: { p256dh: j.keys.p256dh, auth: j.keys.auth } };
}

export async function unsubscribePush() {
  if (!pushSupported()) return;
  const reg = await navigator.serviceWorker.ready;
  await (await reg.pushManager.getSubscription())?.unsubscribe();
}
