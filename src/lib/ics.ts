import type { Planting, Task } from './types';
import { buildSchedule, doneKey } from './schedule';

export interface IcsOptions {
  time: string; // "HH:MM" waktu setempat
  eve: boolean; // alarm tambahan pukul 18.00 hari sebelumnya
  pendingOnly: boolean;
  endHst: number;
  done: Record<string, string>;
}

const esc = (t: string) => t.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Lipat baris maksimal 75 byte UTF-8 (RFC 5545). */
function fold(line: string): string {
  const out: string[] = [];
  let cur = '', bytes = 0, limit = 75;
  for (const ch of line) {
    const b = new TextEncoder().encode(ch).length;
    if (bytes + b > limit) { out.push(cur); cur = ' '; bytes = 1; limit = 75; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join('\r\n');
}

const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

export function buildICS(plantings: Planting[], o: IcsOptions): { text: string; count: number } {
  const [hh, mm] = o.time.split(':').map(Number);
  const startMin = (hh || 0) * 60 + (mm || 0);
  const endMin = Math.min(startMin + 30, 23 * 60 + 59);
  const hm = (m: number) => String(Math.floor(m / 60)).padStart(2, '0') + String(m % 60).padStart(2, '0') + '00';
  const now = stamp(new Date());
  const L: string[] = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sobat Cabe//Jadwal Cabai Mas Udin//ID', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Sobat Cabe', 'X-WR-TIMEZONE:Asia/Jakarta'];
  let count = 0;

  for (const p of plantings) {
    const tasks: Task[] = buildSchedule(p, o.endHst).filter((t) => !(o.pendingOnly && o.done[doneKey(p.id, t.key)]));
    for (const t of tasks) {
      const day = t.date.replace(/-/g, '');
      const desc = [...t.items.map((i) => '• ' + i), t.note ? `Catatan: ${t.note}` : ''].filter(Boolean).join('\n');
      L.push(
        'BEGIN:VEVENT',
        `UID:${p.id}-${t.key}@sobat-cabe`,
        `DTSTAMP:${now}`,
        `DTSTART:${day}T${hm(startMin)}`,
        `DTEND:${day}T${hm(endMin)}`,
        `SUMMARY:${esc(`[${p.name}] ${t.title}`)}`,
        `DESCRIPTION:${esc(desc)}`,
        `CATEGORIES:${esc(t.cat)}`,
        'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(t.title)}`, 'TRIGGER:PT0S', 'END:VALARM'
      );
      if (o.eve) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc('Besok: ' + t.title)}`, `TRIGGER:-PT${360 + startMin}M`, 'END:VALARM');
      L.push('END:VEVENT');
      count++;
    }
  }
  L.push('END:VCALENDAR');
  return { text: L.map(fold).join('\r\n') + '\r\n', count };
}

export function downloadICS(text: string, name: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
