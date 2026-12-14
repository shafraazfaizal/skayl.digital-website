/**
 * Dot's director — the one engine every Dot on the page shares:
 *  • one pointer tracker and one scroll-direction tracker (passive listeners)
 *  • one requestAnimationFrame loop, running only while some Dot needs frames,
 *    and paused while the tab is hidden
 *  • a tiny event bus so any section can tell Dot what's happening
 *  • the "Hide Dot" preference (stored on this device only)
 */
import { DOT } from "./dot.config";

type Frame = (time: number) => boolean; // return false when done

export const pointer = { x: 0, y: 0, active: false };
export const scroll = { dir: 1 as 1 | -1 };

const frames = new Set<Frame>();
let raf = 0;
let started = false;

function tick(time: number) {
  raf = 0;
  if (document.hidden) return; // resumed by visibilitychange
  frames.forEach((f) => {
    if (!f(time)) frames.delete(f);
  });
  if (frames.size) raf = requestAnimationFrame(tick);
}

function wakeLoop() {
  if (!raf && frames.size && !document.hidden) raf = requestAnimationFrame(tick);
}

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  let lastY = window.scrollY;
  window.addEventListener(
    "pointermove",
    (e) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.active = true;
    },
    { passive: true }
  );
  window.addEventListener(
    "scroll",
    () => {
      const y = window.scrollY;
      if (y !== lastY) scroll.dir = y > lastY ? 1 : -1;
      lastY = y;
    },
    { passive: true }
  );
  document.addEventListener("visibilitychange", wakeLoop);
}

/** Run a per-frame callback on the shared loop. Returns a stop function. */
export function onFrame(f: Frame) {
  start();
  frames.add(f);
  wakeLoop();
  return () => frames.delete(f);
}

/* ——— event bus ——— */
type Handler = (detail?: unknown) => void;
const handlers = new Map<string, Set<Handler>>();
export const bus = {
  on(type: string, h: Handler) {
    if (!handlers.has(type)) handlers.set(type, new Set());
    handlers.get(type)!.add(h);
    return () => handlers.get(type)?.delete(h);
  },
  emit(type: string, detail?: unknown) {
    handlers.get(type)?.forEach((h) => h(detail));
  },
};

/* ——— preferences ——— */
export function isHidden() {
  try {
    return localStorage.getItem(DOT.hiddenKey) === "1";
  } catch {
    return false;
  }
}
export function setHidden(hidden: boolean) {
  try {
    if (hidden) localStorage.setItem(DOT.hiddenKey, "1");
    else localStorage.removeItem(DOT.hiddenKey);
  } catch {}
  applyHidden();
  bus.emit("dot:hidden", hidden);
}
/** Mirror the "Hide Dot" choice on <html>, so CSS can tuck every Dot away. */
export function applyHidden() {
  if (typeof document !== "undefined") document.documentElement.classList.toggle("dot-hidden", isHidden());
}

/** Night time, by the visitor's own clock. */
export function isNight() {
  const h = new Date().getHours();
  return h >= DOT.delight.nightFrom || h < DOT.delight.nightTo;
}
export const between = ([lo, hi]: readonly number[]) => lo + Math.random() * (hi - lo);

export const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
export const canHover = () =>
  typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (v: number, lo = -1, hi = 1) => Math.max(lo, Math.min(hi, v));

/* ——— visits (Phase 3): a flag and a count, kept on this device only ——— */
/** Count this visit once per browser tab and say whether they've been before. */
export function visit(): { count: number; returning: boolean } {
  const R = DOT.returning;
  try {
    let n = Number(sessionStorage.getItem(R.sessionKey));
    if (!n) {
      n = (Number(localStorage.getItem(R.countKey)) || 0) + 1;
      localStorage.setItem(R.countKey, String(n));
      localStorage.setItem(R.seenKey, "1");
      sessionStorage.setItem(R.sessionKey, String(n));
    }
    return { count: n, returning: n > 1 };
  } catch {
    return { count: 1, returning: false };
  }
}
