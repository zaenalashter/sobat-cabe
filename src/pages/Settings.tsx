import { useRef, useState } from 'react';
import { actions, useStore } from '../lib/store';
import { CalendarExport, PageHead } from '../components';
import { requestNotify } from '../lib/notify';
import { sendPushTest, sendTest, syncReminders } from '../lib/reminders';
import { pushSupported, subscribePush, unsubscribePush } from '../lib/push';
import { setTheme, useTheme, type Theme } from '../lib/theme';

type Note = { ok: boolean; text: string } | null;
const NoteBox = ({ n }: { n: Note }) => (n ? <p className={'callout ' + (n.ok ? 'ok' : 'warn')}>{n.text}</p> : null);

export default function SettingsPage() {
  const s = useStore();
  const w = s.settings.wa;
  const file = useRef<HTMLInputElement>(null);
  const theme = useTheme();
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState('');
  const [notes, setNotes] = useState<Record<string, Note>>({});
  const note = (k: string, n: Note) => setNotes((x) => ({ ...x, [k]: n }));
  const run = async (k: string, fn: () => Promise<void>, okText: string) => {
    setBusy(k); note(k, null);
    try { await fn(); note(k, { ok: true, text: okText }); } catch (e) { note(k, { ok: false, text: e instanceof Error ? e.message : 'Gagal' }); }
    setBusy('');
  };
  const hasSecret = w.secret.length > 0;
  const waReady = w.phone.trim().length >= 9 && hasSecret;
  const permDenied = typeof Notification !== 'undefined' && Notification.permission === 'denied';

  const backup = () => {
    const url = URL.createObjectURL(new Blob([actions.exportJSON()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url; a.download = `sobat-cabe-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHead kicker="Aplikasi" title="Pengaturan" />

      <section className="card">
        <h2 className="sec first">Tema tampilan</h2>
        <div className="seg" role="radiogroup" aria-label="Tema">
          {([['light', 'Terang'], ['dark', 'Gelap'], ['system', 'Ikuti sistem']] as [Theme, string][]).map(([t, l]) => (
            <button key={t} role="radio" aria-checked={theme === t} className={theme === t ? 'on' : ''} onClick={() => setTheme(t)}>{l}</button>
          ))}
        </div>
      </section>

      <h2 className="sec">Pengingat di luar aplikasi</h2>
      <section className="card form">
        <h3 className="sub">1 · Sambungkan ke server</h3>
        <p className="muted small">Server mengirim pengingat tiap pagi (±04.00 WIB) walau aplikasi tertutup. Aplikasi menyinkronkan jadwal dan centang tugas secara otomatis.</p>
        <label>Kode rahasia
          <input type="password" value={w.secret} onChange={(e) => actions.patchWa({ secret: e.target.value })} placeholder="APP_SECRET dari pengaturan Vercel" autoComplete="off" />
          <small>Sama dengan <code>APP_SECRET</code> di environment Vercel. Mencegah orang lain memakai server pengingat Anda.</small>
        </label>
        <label className="check-row">
          <input type="checkbox" checked={w.tomorrow} onChange={(e) => actions.patchWa({ tomorrow: e.target.checked })} />
          <span>Sertakan tugas besok</span>
        </label>
        <button type="button" className="btn" disabled={!hasSecret || !!busy} onClick={() => run('sync', () => syncReminders(s), 'Jadwal tersinkron ke server.')}>{busy === 'sync' ? 'Menyinkronkan…' : 'Sinkronkan sekarang'}</button>
        <NoteBox n={notes.sync ?? null} />
        {w.lastSync && <p className="muted small">Terakhir tersinkron: {new Date(w.lastSync).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</p>}
      </section>

      <section className="card form">
        <h3 className="sub">2 · Notifikasi push <span className="tag cek">Android & Chrome</span></h3>
        <p className="muted small">Muncul di layar HP seperti notifikasi aplikasi biasa, walau aplikasi tertutup. Untuk hasil terbaik, pasang aplikasi lewat menu Chrome → <b>Instal aplikasi</b>.</p>
        {!pushSupported() && <p className="callout warn">Browser ini tidak mendukung notifikasi push.</p>}
        {permDenied && <p className="callout warn">Notifikasi diblokir untuk situs ini. Buka Chrome → ikon gembok di alamat → Izin → Notifikasi → Izinkan.</p>}
        <label className="check-row">
          <input type="checkbox" checked={w.push} disabled={!hasSecret || !pushSupported() || !!busy} onChange={async (e) => {
            if (e.target.checked) {
              await run('push', async () => { const sub = await subscribePush(); actions.patchWa({ push: true, pushSub: sub }); }, 'Notifikasi push aktif di perangkat ini. Coba tombol “Kirim notifikasi tes”.');
            } else {
              await unsubscribePush().catch(() => undefined);
              actions.patchWa({ push: false });
              note('push', { ok: true, text: 'Notifikasi push dimatikan di perangkat ini.' });
            }
          }} />
          <span><b>Aktifkan di perangkat ini</b></span>
        </label>
        {!hasSecret && <p className="muted small">Isi kode rahasia di langkah 1 dulu.</p>}
        <button type="button" className="btn" disabled={!w.push || !w.pushSub || !!busy} onClick={() => run('pushtest', () => sendPushTest(s), 'Notifikasi tes dikirim. Periksa layar HP Anda.')}>{busy === 'pushtest' ? 'Mengirim…' : 'Kirim notifikasi tes'}</button>
        <NoteBox n={notes.push ?? notes.pushtest ?? null} />
      </section>

      <section className="card form">
        <h3 className="sub">3 · WhatsApp</h3>
        <label>Nomor WhatsApp
          <input type="tel" inputMode="tel" value={w.phone} onChange={(e) => actions.patchWa({ phone: e.target.value })} placeholder="081234567890" autoComplete="tel" />
        </label>
        <label className="check-row">
          <input type="checkbox" checked={w.enabled} disabled={!waReady} onChange={(e) => {
            actions.patchWa({ enabled: e.target.checked });
            note('wa', { ok: true, text: e.target.checked ? 'Pengingat WhatsApp diaktifkan. Menyinkronkan jadwal…' : 'Pengingat WhatsApp dimatikan.' });
          }} />
          <span><b>Aktifkan pengingat WhatsApp</b></span>
        </label>
        {!waReady && <p className="muted small">Isi nomor dan kode rahasia dulu.</p>}
        <button type="button" className="btn" disabled={!waReady || !!busy} onClick={() => run('watest', () => sendTest(s), 'Pesan tes terkirim. Cek WhatsApp Anda.')}>{busy === 'watest' ? 'Mengirim…' : 'Kirim pesan tes'}</button>
        <NoteBox n={notes.wa ?? notes.watest ?? null} />
      </section>

      <section className="card">
        <h2 className="sec first">Ekspor semua lahan ke kalender</h2>
        <CalendarExport plantings={s.plantings} name="semua-lahan" />
      </section>

      <section className="card">
        <h2 className="sec first">Notifikasi saat aplikasi dibuka</h2>
        <label className="check-row form">
          <input type="checkbox" checked={s.settings.notify} onChange={async (e) => {
            if (e.target.checked) {
              const ok = await requestNotify();
              actions.setSettings({ notify: ok });
              setMsg(ok ? 'Aktif: muncul saat aplikasi dibuka bila ada tugas hari ini.' : 'Izin notifikasi ditolak browser.');
            } else actions.setSettings({ notify: false });
          }} />
          <span>Ingatkan saat aplikasi dibuka</span>
        </label>
        {msg && <p className="callout info">{msg}</p>}
      </section>

      <section className="card form">
        <h2 className="sec first">Jadwal</h2>
        <label>Spray generatif dijadwalkan sampai (HST)
          <input type="number" min={100} max={300} value={s.settings.endHst} onChange={(e) => actions.setSettings({ endHst: Math.max(100, Math.min(300, parseInt(e.target.value) || 180)) })} />
          <small>Masa produktif ±6 bulan ≈ 180 HST.</small>
        </label>
      </section>

      <section className="card">
        <h2 className="sec first">Data</h2>
        <p className="muted small">Data tersimpan di perangkat ini (offline). Cadangkan secara berkala atau pindahkan ke perangkat lain.</p>
        <div className="row">
          <button className="btn" onClick={backup}>Cadangkan (.json)</button>
          <button className="btn" onClick={() => file.current?.click()}>Pulihkan</button>
          <input ref={file} type="file" accept="application/json" hidden onChange={async (e) => {
            const f = e.target.files?.[0]; if (!f) return;
            try { actions.importJSON(await f.text()); setMsg('Data berhasil dipulihkan.'); } catch { setMsg('Berkas tidak valid.'); }
            e.target.value = '';
          }} />
        </div>
        <div className="row"><button className="btn danger" onClick={() => confirm('Hapus semua data lahan, jadwal, dan panen?') && actions.reset()}>Hapus semua data</button></div>
      </section>
      <p className="muted small center">Sobat Cabe 1.0 · berdasarkan Panduan Cabai Ori 212 Mas Udin, Edisi 3 (920 mdpl).<br />Patuhi label produk, gunakan APD, dan cocokkan dengan kondisi lahan Anda.</p>
    </>
  );
}
