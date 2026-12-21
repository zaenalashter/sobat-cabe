// Fungsi serverless Vercel untuk pengingat WhatsApp.
//   POST /api/wa?action=sync  — simpan nomor + daftar tugas dari aplikasi (header x-app-secret)
//   POST /api/wa?action=test  — kirim pesan tes ke nomor (header x-app-secret)
//   POST /api/wa?action=pushtest — kirim notifikasi push tes ke perangkat (header x-app-secret)
//   POST /api/wa?action=status — pemeriksaan: env, penyimpanan, perangkat, hasil pengiriman terakhir
//   POST /api/wa?action=runnow — jalankan jalur pengingat harian sekarang juga (uji menyeluruh)
//   GET  /api/wa?action=vapid — kunci publik VAPID untuk berlangganan push
//   GET  /api/wa?action=cron&jam=N — dipanggil Vercel Cron tiap jam (N = jam WIB); hanya mengirim pada jam pilihan pengguna
//        dan sekali lagi sejam kemudian bila gagal. Tanpa &jam = kirim sekarang. (Authorization: Bearer CRON_SECRET)
// Web Push (RFC 8291 + VAPID) ditulis dengan node:crypto, tanpa pustaka tambahan.
// Tidak mengimpor berkas lokal agar aman dibundel Vercel. Kunci API WhatsApp hanya ada di env server.

interface Req { method?: string; query: Record<string, string | string[] | undefined>; body?: unknown; headers: Record<string, string | string[] | undefined> }
interface Res { status(n: number): Res; json(b: unknown): void; setHeader(k: string, v: string): void }
import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign } from 'node:crypto';

interface Sub { endpoint: string; keys: { p256dh: string; auth: string } }
interface Item { date: string; planting: string; title: string; detail: string }
interface Record_ { hour?: number; enabled: boolean; phone: string; tomorrow: boolean; items: Item[]; updatedAt: string; lastSent?: string; subs: Sub[]; lastPush?: string }

class HttpError extends Error { constructor(public status: number, msg: string) { super(msg); } }
const env = (k: string) => process.env[k] || undefined;
const KEY = 'sobat-cabe:reminders';
const TZ = 'Asia/Jakarta';
const DEFAULT_HOUR = 4;

/* ---------- penyimpanan (Upstash Redis REST) ---------- */
async function redis(cmd: string[]): Promise<unknown> {
  const url = env('UPSTASH_REDIS_REST_URL') ?? env('KV_REST_API_URL');
  const token = env('UPSTASH_REDIS_REST_TOKEN') ?? env('KV_REST_API_TOKEN');
  if (!url || !token) throw new HttpError(500, 'Penyimpanan belum dikonfigurasi (UPSTASH_REDIS_REST_URL dan UPSTASH_REDIS_REST_TOKEN).');
  const r = await fetch(url, { method: 'POST', headers: { Authorization: `Bearer ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = (await r.json().catch(() => ({}))) as { result?: unknown; error?: string };
  if (!r.ok || j.error) throw new HttpError(502, `Penyimpanan error: ${j.error ?? r.status}`);
  return j.result;
}
const load = async (): Promise<Record_ | null> => {
  const raw = await redis(['GET', KEY]);
  if (typeof raw !== 'string') return null;
  const r = JSON.parse(raw) as Record_;
  return { ...r, subs: r.subs ?? [] };
};
const save = (r: Record_) => redis(['SET', KEY, JSON.stringify(r)]);

/* ---------- pengirim WhatsApp (generik, dikonfigurasi lewat env) ---------- */
const normPhone = (raw: string) => {
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  if (d.length < 9 || d.length > 15) throw new HttpError(400, 'Nomor WhatsApp tidak valid. Contoh: 081234567890');
  return d + (env('WA_PHONE_SUFFIX') ?? '');
};
const fill = (v: unknown, vars: Record<string, string>): unknown =>
  typeof v === 'string' ? v.replace(/\{\{(\w+)\}\}/g, (_, k: string) => vars[k] ?? '')
    : Array.isArray(v) ? v.map((x) => fill(x, vars))
    : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, fill(x, vars)]))
    : v;

async function sendWA(phone: string, message: string) {
  const url = env('WA_API_URL');
  if (!url) throw new HttpError(500, 'WA_API_URL belum diatur di environment Vercel.');
  const method = (env('WA_API_METHOD') ?? 'POST').toUpperCase();
  let tpl: unknown;
  try { tpl = JSON.parse(env('WA_BODY_TEMPLATE') ?? '{"target":"{{phone}}","message":"{{message}}"}'); }
  catch { throw new HttpError(500, 'WA_BODY_TEMPLATE bukan JSON yang valid.'); }
  const body = fill(tpl, { phone: normPhone(phone), message }) as Record<string, string>;
  const headers: Record<string, string> = {};
  const auth = env('WA_AUTH_HEADER_VALUE');
  if (auth) headers[env('WA_AUTH_HEADER_NAME') ?? 'Authorization'] = auth;

  let target = url, init: RequestInit;
  if (method === 'GET') {
    target += (url.includes('?') ? '&' : '?') + new URLSearchParams(body).toString();
    init = { method, headers };
  } else if ((env('WA_CONTENT_TYPE') ?? 'json') === 'form') {
    init = { method, headers: { ...headers, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body).toString() };
  } else {
    init = { method, headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(body) };
  }
  const r = await fetch(target, init);
  const text = await r.text();
  let j: Record<string, unknown> | null = null;
  try { j = JSON.parse(text) as Record<string, unknown>; } catch { /* bukan JSON */ }
  // Banyak gateway membalas HTTP 200 meski gagal: periksa penanda umum.
  const failed = !r.ok || j?.status === false || j?.success === false || j?.error === true;
  if (failed) throw new HttpError(502, `Gateway WhatsApp menolak: ${String(j?.reason ?? j?.message ?? text).slice(0, 200)}`);
}

/* ---------- pesan ---------- */
const todayJakarta = () => new Date().toLocaleDateString('en-CA', { timeZone: TZ });
const shift = (iso: string, n: number) => { const d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
const longDate = (iso: string) => new Date(iso + 'T00:00:00Z').toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const line = (i: Item) => `• ${i.planting}: ${i.title}` + (i.detail ? `\n   ${i.detail}` : '');

function groups(r: Record_, today: string) {
  return {
    todays: r.items.filter((i) => i.date === today),
    late: r.items.filter((i) => i.date < today && i.date >= shift(today, -7)),
    next: r.tomorrow ? r.items.filter((i) => i.date === shift(today, 1)) : []
  };
}

function compose(r: Record_, today: string): string | null {
  const { todays, late, next } = groups(r, today);
  if (!todays.length && !late.length && !next.length) return null;
  const parts = [`🌶️ *Sobat Cabe* — ${longDate(today)}`];
  if (todays.length) parts.push(`*Hari ini*\n${todays.map(line).join('\n')}`);
  if (late.length) parts.push(`*Terlambat*\n${late.map(line).join('\n')}`);
  if (next.length) parts.push(`*Besok*\n${next.map(line).join('\n')}`);
  const stale = (Date.now() - new Date(r.updatedAt).getTime()) / 86400000;
  parts.push(stale > 7 ? '_Jadwal terakhir disinkron >7 hari lalu. Buka aplikasi agar data terbaru terkirim._' : '_Centang tugas selesai di aplikasi agar tidak diingatkan lagi._');
  return parts.join('\n\n');
}

function pushPayload(r: Record_, today: string) {
  const { todays, late, next } = groups(r, today);
  const rows = [
    ...todays.map((i) => `• ${i.planting}: ${i.title}`),
    ...late.map((i) => `⚠ Terlambat · ${i.planting}: ${i.title}`),
    ...next.map((i) => `Besok · ${i.planting}: ${i.title}`)
  ];
  if (!rows.length) return null;
  const body = rows.slice(0, 5).join('\n') + (rows.length > 5 ? `\n+${rows.length - 5} lainnya` : '');
  const title = todays.length ? `${todays.length} tugas kebun hari ini` : late.length ? `${late.length} tugas terlambat` : 'Tugas kebun besok';
  return { title, body, url: '/' };
}

/* ---------- Web Push ---------- */
const b64u = (b: Uint8Array) => Buffer.from(b).toString('base64url');
const unb64u = (v: string) => Buffer.from(v, 'base64url');

function vapidAuth(endpoint: string): string {
  const pub = env('VAPID_PUBLIC_KEY'), priv = env('VAPID_PRIVATE_KEY');
  if (!pub || !priv) throw new HttpError(500, 'VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY belum diatur di Vercel (jalankan: npm run vapid).');
  const pk = unb64u(pub);
  const key = createPrivateKey({ key: { kty: 'EC', crv: 'P-256', d: priv, x: b64u(pk.subarray(1, 33)), y: b64u(pk.subarray(33, 65)) }, format: 'jwk' });
  const head = b64u(Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'ES256' })));
  const claims = b64u(Buffer.from(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env('VAPID_SUBJECT') ?? 'mailto:admin@example.com' })));
  const sig = sign('sha256', Buffer.from(`${head}.${claims}`), { key, dsaEncoding: 'ieee-p1363' });
  return `vapid t=${head}.${claims}.${b64u(sig)}, k=${pub}`;
}

/** Enkripsi pesan aes128gcm (RFC 8291) satu record. */
export function encryptPush(payload: Buffer, p256dh: string, authSecret: string): Buffer {
  const ua = unb64u(p256dh), auth = unb64u(authSecret);
  const ecdh = createECDH('prime256v1');
  ecdh.generateKeys();
  const asPub = ecdh.getPublicKey();
  const shared = ecdh.computeSecret(ua);
  const salt = randomBytes(16);
  const ikm = Buffer.from(hkdfSync('sha256', shared, auth, Buffer.concat([Buffer.from('WebPush: info\0'), ua, asPub]), 32));
  const cek = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: aes128gcm\0'), 16));
  const nonce = Buffer.from(hkdfSync('sha256', ikm, salt, Buffer.from('Content-Encoding: nonce\0'), 12));
  const c = createCipheriv('aes-128-gcm', cek, nonce);
  const ct = Buffer.concat([c.update(Buffer.concat([payload, Buffer.from([2])])), c.final(), c.getAuthTag()]);
  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096);
  return Buffer.concat([salt, rs, Buffer.from([asPub.length]), asPub, ct]);
}

/** true = terkirim, 'gone' = langganan sudah tidak berlaku (hapus). */
async function sendPush(sub: Sub, payload: object): Promise<true | 'gone'> {
  const body = encryptPush(Buffer.from(JSON.stringify(payload)), sub.keys.p256dh, sub.keys.auth);
  const r = await fetch(sub.endpoint, {
    method: 'POST',
    headers: { Authorization: vapidAuth(sub.endpoint), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '86400', Urgency: 'high' },
    body: new Uint8Array(body)
  });
  if (r.status === 404 || r.status === 410) return 'gone';
  if (!r.ok) throw new HttpError(502, `Layanan push menolak (${r.status}): ${(await r.text()).slice(0, 150)}`);
  return true;
}

async function pushAll(r: Record_, payload: object): Promise<{ sent: number; subs: Sub[]; errors: string[] }> {
  let sent = 0;
  const errors: string[] = [];
  const keep: Sub[] = [];
  for (const sub of r.subs) {
    try {
      if ((await sendPush(sub, payload)) === true) { sent++; keep.push(sub); }
      else errors.push('Langganan satu perangkat sudah kedaluwarsa; aktifkan ulang notifikasi di HP itu.');
    } catch (e) { keep.push(sub); errors.push(msgOf(e)); }
  }
  return { sent, subs: keep, errors };
}

/* ---------- pengiriman harian ---------- */
const LOG = KEY + ':log';
const TICK = KEY + ':tick';
const msgOf = (e: unknown) => (e instanceof Error ? e.message : 'Kesalahan tidak dikenal');
interface RunLog { at: string; via: 'cron' | 'manual'; push: string; wa: string; errors: string[] }

/** Push dan WhatsApp dikirim terpisah: kegagalan salah satu tidak membatalkan yang lain. Hasil dicatat untuk halaman Setelan. */
async function runDaily(via: RunLog['via']): Promise<RunLog> {
  const manual = via === 'manual';
  const log: RunLog = { at: new Date().toISOString(), via, push: 'tidak aktif', wa: 'tidak aktif', errors: [] };
  const today = todayJakarta();
  const r = await load();
  if (!r) log.errors.push('Jadwal belum pernah tersinkron ke server.');
  else {
    const next = { ...r };
    if (r.subs.length) {
      const p = pushPayload(r, today);
      if (!manual && r.lastPush === today) log.push = 'sudah terkirim hari ini';
      else if (!p) log.push = 'tidak ada tugas untuk diingatkan';
      else {
        const o = await pushAll(r, p);
        next.subs = o.subs;
        if (o.sent && !manual) next.lastPush = today;
        log.push = `terkirim ke ${o.sent} dari ${r.subs.length} perangkat`;
        log.errors.push(...o.errors);
      }
    }
    // Uji manual hanya menguji push; WhatsApp punya tombol tes sendiri.
    if (r.enabled && r.phone && !manual) {
      const msg = compose(r, today);
      if (r.lastSent === today) log.wa = 'sudah terkirim hari ini';
      else if (!msg) log.wa = 'tidak ada tugas untuk diingatkan';
      else {
        try { await sendWA(r.phone, msg); next.lastSent = today; log.wa = 'terkirim'; }
        catch (e) { log.wa = 'gagal'; log.errors.push(msgOf(e)); }
      }
    }
    await save(next);
  }
  await redis(['SET', LOG + ':' + via, JSON.stringify(log)]);
  return log;
}

/** Panggilan cron tiap jam: catat denyut, lalu kirim hanya pada jam pilihan (atau ulangi sejam kemudian bila belum terkirim). */
async function hourly(jam: number) {
  await redis(['SET', TICK, new Date().toISOString()]);
  const r = await load();
  const hour = r?.hour ?? DEFAULT_HOUR;
  if (!r) return { ok: true, skipped: 'belum disinkron' };
  if (jam !== hour && jam !== hour + 1) return { ok: true, skipped: `jam pengingat ${hour}.00 WIB` };
  if (jam === hour + 1) {
    const today = todayJakarta();
    const pushDone = !r.subs.length || r.lastPush === today || !pushPayload(r, today);
    const waDone = !r.enabled || !r.phone || r.lastSent === today || !compose(r, today);
    if (pushDone && waDone) return { ok: true, skipped: 'sudah selesai' };
  }
  return runDaily('cron');
}

async function status(endpoint: string) {
  const out = {
    cronSecret: !!env('CRON_SECRET'), vapid: !!(env('VAPID_PUBLIC_KEY') && env('VAPID_PRIVATE_KEY')),
    production: env('VERCEL_ENV') === 'production', storage: false, storageError: '', synced: '', devices: 0, thisDevice: false,
    items: 0, today: 0, lastCron: null as RunLog | null, lastTick: ''
  };
  try {
    const r = await load();
    out.storage = true;
    if (r) {
      const day = todayJakarta();
      Object.assign(out, { synced: r.updatedAt, devices: r.subs.length, thisDevice: r.subs.some((x) => x.endpoint === endpoint), items: r.items.length, today: r.items.filter((x) => x.date === day).length });
    }
    const raw = await redis(['GET', LOG + ':cron']);
    if (typeof raw === 'string') out.lastCron = JSON.parse(raw) as RunLog;
    const tick = await redis(['GET', TICK]);
    if (typeof tick === 'string') out.lastTick = tick;
  } catch (e) { out.storageError = msgOf(e); }
  return out;
}

/* ---------- validasi input ---------- */
const str = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
function parseItems(v: unknown): Item[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 1500).flatMap((x): Item[] => {
    const o = x as Record<string, unknown>;
    const date = str(o?.date, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(date) ? [{ date, planting: str(o.planting, 60), title: str(o.title, 120), detail: str(o.detail, 200) }] : [];
  });
}
function parseSub(v: unknown): Sub | null {
  const o = v as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null;
  const endpoint = str(o?.endpoint, 600), p256dh = str(o?.keys?.p256dh, 200), auth = str(o?.keys?.auth, 100);
  if (!endpoint.startsWith('https://') || !p256dh || !auth) return null;
  return { endpoint, keys: { p256dh, auth } };
}
const header = (req: Req, k: string) => { const v = req.headers[k]; return Array.isArray(v) ? v[0] : v; };

function requireSecret(req: Req) {
  const secret = env('APP_SECRET');
  if (!secret) throw new HttpError(500, 'APP_SECRET belum diatur di environment Vercel.');
  if (header(req, 'x-app-secret') !== secret) throw new HttpError(401, 'Kode rahasia salah.');
}

export default async function handler(req: Req, res: Res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    const action = String(req.query.action ?? '');
    if (action === 'vapid') {
      const publicKey = env('VAPID_PUBLIC_KEY');
      if (!publicKey) throw new HttpError(500, 'VAPID_PUBLIC_KEY belum diatur di Vercel.');
      return res.status(200).json({ publicKey });
    }
    if (action === 'cron') {
      const cs = env('CRON_SECRET');
      if (!cs) throw new HttpError(500, 'CRON_SECRET belum diatur.');
      if (header(req, 'authorization') !== `Bearer ${cs}`) throw new HttpError(401, 'Tidak diizinkan.');
      const jam = req.query.jam === undefined ? NaN : Number(req.query.jam);
      return res.status(200).json(Number.isInteger(jam) ? await hourly(jam) : await runDaily('cron'));
    }

    if (req.method !== 'POST') throw new HttpError(405, 'Gunakan POST.');
    requireSecret(req);
    const b = (typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {}) as Record<string, unknown>;

    if (action === 'sync') {
      const enabled = b.enabled === true;
      const phone = str(b.phone, 30);
      if (enabled) normPhone(phone); // validasi
      const prev = await load();
      let subs = prev?.subs ?? [];
      const pc = (b.push ?? {}) as { enabled?: unknown; subscription?: unknown };
      const sub = parseSub(pc.subscription);
      if (sub) subs = [...subs.filter((x) => x.endpoint !== sub.endpoint), ...(pc.enabled === true ? [sub] : [])].slice(-10);
      const h = b.hour;
      const hour = typeof h === 'number' && Number.isInteger(h) && h >= 0 && h <= 22 ? h : prev?.hour ?? DEFAULT_HOUR;
      await save({ hour, enabled, phone, tomorrow: b.tomorrow === true, items: parseItems(b.items), updatedAt: new Date().toISOString(), lastSent: prev?.lastSent, lastPush: prev?.lastPush, subs });
      return res.status(200).json({ ok: true });
    }
    if (action === 'status') return res.status(200).json(await status(str(b.endpoint, 600)));
    if (action === 'runnow') return res.status(200).json(await runDaily('manual'));
    if (action === 'test') {
      await sendWA(str(b.phone, 30), '✅ *Sobat Cabe*\nPengingat WhatsApp berhasil tersambung. Tugas harian akan dikirim setiap hari pada jam yang Anda pilih di Setelan.');
      return res.status(200).json({ ok: true });
    }
    if (action === 'pushtest') {
      const sub = parseSub(b.subscription);
      if (!sub) throw new HttpError(400, 'Perangkat belum berlangganan push.');
      const r = await sendPush(sub, { title: 'Sobat Cabe ✅', body: 'Notifikasi push berhasil. Tugas harian akan muncul pada jam pilihan Anda, walau aplikasi tertutup.', url: '/' });
      if (r === 'gone') throw new HttpError(410, 'Langganan push sudah tidak berlaku. Matikan lalu aktifkan lagi.');
      return res.status(200).json({ ok: true });
    }
    throw new HttpError(404, 'Aksi tidak dikenal.');
  } catch (e) {
    if (e instanceof HttpError) return res.status(e.status).json({ error: e.message });
    return res.status(500).json({ error: e instanceof Error ? e.message : 'Kesalahan server' });
  }
}
