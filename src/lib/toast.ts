import { useSyncExternalStore } from 'react';

export interface ToastMsg { id: number; text: string; action?: { label: string; run: () => void } }
let cur: ToastMsg | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let n = 0;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function dismissToast() { clearTimeout(timer); cur = null; emit(); }
export function toast(text: string, action?: ToastMsg['action'], ms = 4500) {
  clearTimeout(timer);
  cur = { id: ++n, text, action };
  emit();
  timer = setTimeout(dismissToast, ms);
}
export const useToast = () => useSyncExternalStore((cb) => { subs.add(cb); return () => subs.delete(cb); }, () => cur);
