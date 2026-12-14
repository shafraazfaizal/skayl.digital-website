"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { DOT } from "./dot.config";
import { applyHidden, between, bus, canHover, clamp, isHidden, isNight, lerp, onFrame, pointer, prefersReducedMotion, scroll } from "./director";
import { fullStopInk } from "./glyph";
import "./dot.css";

const C = DOT.stop;
const H = DOT.hero;
const D = DOT.delight;

/**
 * The full stop at the end of a SKAYL headline — Dot, asleep.
 *
 * The real "." stays in the text (so layout, copy-paste and screen readers are
 * untouched) and turns transparent once Dot is measured and placed exactly over
 * it. Until then — or if Dot is hidden, or JavaScript never runs — the plain
 * orange full stop shows. At rest the two are indistinguishable.
 *
 * Headline animations re-split text (on resize, on font load, and twice in
 * development), which swaps these elements for fresh copies. So no Dot holds
 * on to "his" element: one manager finds every full stop on the page, including
 * new copies, and handles them all with shared listeners.
 *
 * Art: dot-fullstop.svg, unchanged. The master's ids (#head, #eyes, #eye-l,
 * #eye-r) become data-part names, because ids can't repeat on a page.
 */
export default function DotStop({ hero = false }: { hero?: boolean }) {
  useEffect(startStops, []);

  return (
    <span className="dot-stop text-orange" data-dot={hero ? "hero" : undefined}>
      .
      <svg className="dot-stop-art" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
        <g data-part="round">
        <g data-part="body">
          <circle data-part="head" cx="50" cy="50" r="50" fill="#E64A19" />
          <g data-part="look">
            <g data-part="eyes" fill="#0F0505" opacity="0">
              <circle data-part="eye-l" cx="35" cy="46" r="7" />
              <circle data-part="eye-r" cx="65" cy="46" r="7" />
            </g>
            {/* dizzy eyes (Phase 7), hidden until he's spun round */}
            <g data-part="spirals" fill="none" stroke="#0F0505" strokeWidth="3" strokeLinecap="round" opacity="0">
              <path d="M35 46 m0 0 a2 2 0 1 1 3 1 a5 5 0 1 1 -7 -6 a8 8 0 1 1 10 10" />
              <path d="M65 46 m0 0 a2 2 0 1 1 3 1 a5 5 0 1 1 -7 -6 a8 8 0 1 1 10 10" />
            </g>
          </g>
        </g>
        </g>
      </svg>
      <i className="dot-stop-base" aria-hidden="true" />
    </span>
  );
}

/** One shared canvas for measuring the "." glyph in fonts other than Bricolage. */
let ctx: CanvasRenderingContext2D | null = null;

type Stop = {
  el: HTMLElement;
  svg: SVGSVGElement;
  round: SVGGElement;
  body: SVGGElement;
  look: SVGGElement;
  eyes: SVGGElement;
  eyeR: SVGCircleElement;
  spirals: SVGGElement;
  base: HTMLElement;
  awake: boolean;
  ratio: number; // ink width ÷ height: how much he rounds up when he wakes
  eyeX: number;
  eyeY: number;
  tap: { x: number; y: number } | null;
  sleepTimer: number;
  stopLoop: (() => void) | null;
  hero: boolean;
};

const stops = new WeakMap<HTMLElement, Stop>();
let started = false;
let ro: ResizeObserver;
let io: IntersectionObserver | null = null;
const reduced = () => prefersReducedMotion();

/* ——— the hero full stop stays awake and watches the whole page ——— */
let heroAwake = false;
let heroVisible = true;
let heroIO: IntersectionObserver | null = null;
const lastTap = { x: 0, y: 0, t: 0 };
const tilt = { x: 0, y: 0, on: false };

/* ——— Phase 7: the hero Dot's little life ——— */
let heroAsleep = false;
let heroDizzy = false;
let idleTimer = 0;
let sleepTimer = 0;
const pokes: number[] = [];
const heroStops = () =>
  [...document.querySelectorAll<HTMLElement>('.dot-stop[data-dot="hero"]')].map(get).filter((x): x is Stop => !!x);

/** dot.blink() / dot.yawn() — every few seconds while he's awake and idle */
function idleLife() {
  clearTimeout(idleTimer);
  idleTimer = window.setTimeout(() => {
    if (heroAwake && !heroAsleep && !heroDizzy && heroVisible && !document.hidden)
      heroStops().forEach((s) => (isNight() && Math.random() < D.yawnChance ? yawn(s) : blink(s)));
    idleLife();
  }, between(isNight() ? D.blinkEveryNight : D.blinkEvery));
}
function blink(s: Stop) {
  if (reduced()) gsap.fromTo(s.eyes, { opacity: 1 }, { opacity: 0, duration: 0.06, yoyo: true, repeat: 1 });
  else gsap.fromTo(s.eyes, { scaleY: 1 }, { scaleY: 0.1, svgOrigin: "50 46", duration: 0.06, yoyo: true, repeat: 1 });
}
function yawn(s: Stop) {
  if (reduced()) return blink(s);
  gsap
    .timeline()
    .to(s.eyes, { scaleY: 0.25, svgOrigin: "50 46", duration: 0.4, ease: "sine.inOut" })
    .to(s.round, { scaleY: s.ratio * 1.1, svgOrigin: "50 100", duration: 0.5, ease: "sine.inOut" }, 0)
    .to(s.round, { scaleY: s.ratio, duration: 0.5, ease: "sine.inOut" }, 1.1)
    .to(s.eyes, { scaleY: 1, duration: 0.3 }, 1.2);
}

/** dot.sleep() — nobody's around: his eyes droop, he settles down, and z's rise */
let zLayer: HTMLElement | null = null;
const zTweens: gsap.core.Timeline[] = [];
function fallAsleep() {
  if (!heroAwake || heroAsleep || heroDizzy || !heroVisible) return;
  heroAsleep = true;
  heroStops().forEach((s) => {
    s.stopLoop?.();
    s.stopLoop = null;
    gsap.killTweensOf([s.eyes, s.round]);
    gsap
      .timeline()
      .to(s.eyes, { scaleY: 0.35, svgOrigin: "50 46", duration: 0.8, ease: "sine.inOut" })
      .to(s.eyes, { scaleY: 0.08, duration: 0.6, ease: "sine.in" }, "+=0.5")
      .to(s.round, { scaleY: 1, svgOrigin: "50 100", duration: 0.6, ease: "sine.inOut" }, "<"); // settles into the oval
    if (reduced()) return;
    // little z's drifting up from him
    const r = s.svg.getBoundingClientRect();
    zLayer = document.createElement("div");
    zLayer.className = "dot-z";
    zLayer.setAttribute("aria-hidden", "true");
    Object.assign(zLayer.style, { left: `${r.right}px`, top: `${r.top}px`, fontSize: `${Math.max(10, r.height * 0.9)}px` });
    document.body.appendChild(zLayer);
    for (let i = 0; i < 3; i++) {
      const z = document.createElement("span");
      z.textContent = "z";
      zLayer.appendChild(z);
      zTweens.push(
        gsap
          .timeline({ repeat: -1, delay: 1.2 + i * 0.8, repeatDelay: 0.4 })
          .fromTo(z, { x: 0, y: 0, scale: 0.6 }, { x: 10 + i * 4, y: -36 - i * 6, scale: 1.1, duration: 2.4, ease: "sine.out" }, 0)
          .fromTo(z, { opacity: 0 }, { opacity: 1, duration: 0.4 }, 0)
          .to(z, { opacity: 0, duration: 0.6 }, 1.8)
      );
    }
  });
}
/** dot.wake() after a nap — a startled blink, and back to watching */
function wakeFromNap() {
  if (!heroAsleep) return;
  heroAsleep = false;
  zTweens.splice(0).forEach((t) => t.kill());
  zLayer?.remove();
  zLayer = null;
  heroStops().forEach((s) => {
    gsap.killTweensOf([s.eyes, s.round]);
    gsap.set(s.round, { scaleY: s.ratio, svgOrigin: "50 100" });
    gsap.fromTo(s.eyes, { scaleY: 1.35, opacity: 1 }, { scaleY: 1, svgOrigin: "50 46", duration: 0.35, ease: "back.out(3)" });
    if (!reduced() && !s.stopLoop) s.stopLoop = onFrame(() => track(s));
  });
}
function resetSleep() {
  wakeFromNap();
  clearTimeout(sleepTimer);
  sleepTimer = window.setTimeout(fallAsleep, D.sleepAfter);
}

/** dot.dizzy() — tapped too many times: spiral eyes, a wobble, then he shakes it off */
function dizzy() {
  if (heroDizzy) return;
  heroDizzy = true;
  heroStops().forEach((s) => {
    gsap.killTweensOf([s.eyes, s.spirals, s.body, s.eyeR]);
    // back on the ground first if a hop was mid-air
    gsap.to(s.body, { x: 0, y: 0, scaleX: 1, scaleY: 1, svgOrigin: "50 100", duration: 0.15, ease: "power2.in" });
    gsap.set(s.eyeR, { scaleY: 1 });
    gsap.set(s.eyes, { opacity: 0 });
    gsap.set(s.spirals, { opacity: 1 });
    const tl = gsap.timeline({
      onComplete: () => {
        heroDizzy = false;
        gsap.set(s.spirals, { opacity: 0, rotation: 0 });
        gsap.set(s.eyes, { opacity: 1, scaleY: 1 });
      },
    });
    if (reduced()) {
      tl.to({}, { duration: D.dizzyFor });
      return;
    }
    tl.to(s.spirals.children, { rotation: 720, transformOrigin: "50% 50%", duration: D.dizzyFor, ease: "none" }, 0)
      .to(s.body, { rotation: 12, svgOrigin: "50 100", duration: 0.25, yoyo: true, repeat: 1, ease: "sine.inOut" }, 0.15)
      .to(s.body, { rotation: -12, svgOrigin: "50 100", duration: 0.25, yoyo: true, repeat: 1, ease: "sine.inOut" }, 0.5)
      .to(s.body, { rotation: 8, svgOrigin: "50 100", duration: 0.25, yoyo: true, repeat: 1, ease: "sine.inOut" }, 1)
      .to(s.body, { rotation: -6, svgOrigin: "50 100", duration: 0.25, yoyo: true, repeat: 1, ease: "sine.inOut" }, 1.5)
      // the shake that clears his head
      .to(s.body, { x: 6, duration: 0.05, yoyo: true, repeat: 5, ease: "none" }, D.dizzyFor)
      .set(s.body, { x: 0, rotation: 0 });
  });
}

/** Someone tapped (or pressed the "Say hi to Dot" button on) the hero Dot. */
export function heroPoke(at?: { x: number; y: number }) {
  const now = performance.now();
  pokes.push(now);
  while (pokes.length && now - pokes[0] > D.dizzyWindow) pokes.shift();
  resetSleep();
  if (pokes.length >= D.dizzyTaps) {
    pokes.length = 0;
    return dizzy();
  }
  if (heroDizzy) return;
  heroStops().forEach((s) => {
    if (at) s.tap = at;
    hop(s);
  });
}

/** Wake the hero full stop for good (after the entrance, or straight away). */
export function heroWake(instant = false) {
  if (!heroAwake) {
    idleLife();
    resetSleep();
  }
  heroAwake = true;
  document.querySelectorAll<HTMLElement>('.dot-stop[data-dot="hero"]').forEach((el) => {
    const s = get(el);
    if (s) {
      place(s);
      wake(s, instant);
    }
  });
}

/** Find (or set up) Dot for a full-stop element. */
function get(el: HTMLElement): Stop | null {
  let s = stops.get(el);
  if (s && s.svg.isConnected && el.contains(s.svg)) return s;
  const svg = el.querySelector<SVGSVGElement>(".dot-stop-art");
  const base = el.querySelector<HTMLElement>(".dot-stop-base");
  if (!svg || !base) return null;
  const part = <T extends Element>(name: string) => svg.querySelector<T>(`[data-part="${name}"]`)!;
  s = {
    el,
    svg,
    base,
    round: part("round"),
    body: part("body"),
    look: part("look"),
    eyes: part("eyes"),
    eyeR: part("eye-r"),
    spirals: part("spirals"),
    awake: false,
    ratio: 1,
    eyeX: 0,
    eyeY: 0,
    tap: null,
    sleepTimer: 0,
    stopLoop: null,
    hero: el.dataset.dot === "hero",
  };
  // a fresh copy may carry the old copy's mid-animation look: reset it
  gsap.set([s.round, s.body], { clearProps: "transform" });
  gsap.set(s.eyes, { opacity: 0, clearProps: "transform" });
  s.look.style.transform = "";
  stops.set(el, s);
  return s;
}

/* ——— place Dot exactly over the real full stop ——— */
function place(s: Stop) {
  const { el, base } = s;
  if (isHidden()) return el.classList.remove("is-dot");
  const cs = getComputedStyle(el);
  const px = parseFloat(cs.fontSize);
  let ink: { left: number; width: number; height: number; bottom: number };
  if (/Bricolage/i.test(cs.fontFamily)) {
    const g = fullStopInk(parseFloat(cs.fontWeight) || 600, px);
    ink = { left: g.left * px, width: g.width * px, height: g.height * px, bottom: g.bottom * px };
  } else {
    // any other font: measure the glyph with a canvas instead
    ctx ??= document.createElement("canvas").getContext("2d");
    if (!ctx) return;
    ctx.font = `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = ctx.measureText(".");
    ink = {
      left: -m.actualBoundingBoxLeft,
      width: m.actualBoundingBoxRight + m.actualBoundingBoxLeft,
      height: m.actualBoundingBoxAscent + m.actualBoundingBoxDescent,
      bottom: -m.actualBoundingBoxDescent,
    };
  }
  if (!ink.width || !ink.height) return;
  const baseline = base.offsetTop; // the 0×0 marker sits on the baseline
  const top = baseline - ink.bottom - ink.height;
  s.ratio = ink.width / ink.height;
  el.style.setProperty("--dot-w", `${ink.width}px`);
  el.style.setProperty("--dot-h", `${ink.height}px`);
  el.style.setProperty("--dot-x", `${ink.left}px`);
  el.style.setProperty("--dot-y", `${top}px`);
  el.style.setProperty("--dot-cx", `${ink.left + ink.width / 2}px`);
  el.style.setProperty("--dot-cy", `${top + ink.height / 2}px`);
  el.style.setProperty("--dot-hit", `${C.hitArea}px`);
  el.classList.add("is-dot");
}

/* ——— eyes ——— */
function track(s: Stop) {
  const watching = s.hero && heroAwake;
  if (!s.el.isConnected || (watching && !heroVisible)) return (s.stopLoop = null), false;
  const r = s.svg.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  const reach = watching ? H.lookReach : C.lookReach;
  const recentTap = watching && performance.now() - lastTap.t < H.tapHoldMs;
  let tx = 0;
  let ty = 0;
  if (s.tap || recentTap) {
    const t = recentTap ? lastTap : s.tap!;
    tx = clamp((t.x - cx) / reach);
    ty = clamp((t.y - cy) / reach);
  } else if (canHover() && pointer.active) {
    tx = clamp((pointer.x - cx) / reach);
    ty = clamp((pointer.y - cy) / reach);
  } else if (watching && tilt.on) {
    tx = tilt.x; // phones that share their tilt without asking
    ty = tilt.y;
  } else {
    ty = scroll.dir * 0.8; // touch: he looks the way you're scrolling
  }
  const goX = s.awake ? tx * C.lookX : 0;
  const goY = s.awake ? ty * C.lookY : 0;
  s.eyeX = lerp(s.eyeX, goX, C.lookLerp);
  s.eyeY = lerp(s.eyeY, goY, C.lookLerp);
  s.look.style.transform = `translate(${s.eyeX.toFixed(2)}px, ${s.eyeY.toFixed(2)}px)`;
  if (!s.awake && Math.abs(s.eyeX) < 0.05 && Math.abs(s.eyeY) < 0.05) {
    s.stopLoop = null;
    return false;
  }
  return true;
}

/** dot.wake() — he rounds up, his eyes blink open and he starts looking around */
function wake(s: Stop, instant = false) {
  if (!s.el.classList.contains("is-dot")) return;
  clearTimeout(s.sleepTimer);
  if (instant && !s.awake) {
    s.awake = true;
    gsap.killTweensOf([s.eyes, s.round]);
    gsap.set(s.round, { scaleY: s.ratio, svgOrigin: "50 100" });
    gsap.set(s.eyes, { opacity: 1, scaleY: 1, svgOrigin: "50 46" });
  }
  if (!s.awake) {
    s.awake = true;
    gsap.killTweensOf([s.eyes, s.round]);
    // asleep he's the font's slightly wide oval; awake, his true round self
    gsap.to(s.round, { scaleY: s.ratio, svgOrigin: "50 100", duration: C.roundDur, ease: "back.out(2)" });
    if (reduced()) gsap.to(s.eyes, { opacity: 1, duration: C.openDur });
    else
      gsap.fromTo(
        s.eyes,
        { opacity: 1, scaleY: 0.1, svgOrigin: "50 46" },
        { scaleY: 1, duration: C.openDur, ease: "power2.out" }
      );
  }
  if (!reduced() && !s.stopLoop) s.stopLoop = onFrame(() => track(s));
}

/** dot.sleep() — after a while, his eyes slowly close and he settles back into the full stop */
function sleepSoon(s: Stop, ms: number = C.awakeMs) {
  if (s.hero && heroAwake) return; // the hero full stop stays awake (he only naps when nobody's around)
  clearTimeout(s.sleepTimer);
  s.sleepTimer = window.setTimeout(() => {
    s.awake = false;
    s.tap = null;
    const dur = reduced() ? C.openDur : C.closeDur;
    gsap.to(s.eyes, { scaleY: 0.1, opacity: 0, svgOrigin: "50 46", duration: dur, ease: "power2.inOut" });
    gsap.to(s.round, { scaleY: 1, svgOrigin: "50 100", duration: dur, ease: "power2.inOut", delay: dur * 0.6 });
  }, ms);
}

/** dot.hop() — a quick happy hop (squash & stretch) and a wink */
function hop(s: Stop) {
  wake(s);
  sleepSoon(s);
  gsap.fromTo(
    s.eyeR,
    { scaleY: 1 },
    { scaleY: 0.1, duration: C.winkDur / 2, yoyo: true, repeat: 1, svgOrigin: "65 46", delay: reduced() ? 0 : 0.25 }
  );
  if (reduced()) return;
  const h = -C.hopHeight * 100;
  gsap.killTweensOf(s.body);
  gsap
    .timeline({ defaults: { svgOrigin: "50 100" } })
    .to(s.body, { scaleX: C.squash.x, scaleY: C.squash.y, duration: 0.07, ease: "power2.out" })
    .to(s.body, { y: h, scaleX: C.stretch.x, scaleY: C.stretch.y, duration: 0.2, ease: "power2.out" })
    .to(s.body, { y: 0, scaleX: 1, scaleY: 1, duration: 0.17, ease: "power2.in" })
    .to(s.body, { scaleX: C.squash.x, scaleY: C.squash.y, duration: 0.06, ease: "power2.out" })
    .to(s.body, { scaleX: 1, scaleY: 1, duration: 0.45, ease: "elastic.out(1, 0.45)" });
}

/* ——— one manager for every full stop on the page ——— */
function adopt(el: HTMLElement) {
  const s = get(el);
  if (!s) return;
  place(s);
  ro.observe(el);
  if (s.hero) {
    heroIO?.observe(el);
    if (heroAwake) wake(s, true); // a fresh copy of the hero stop: already awake
  } else io?.observe(el);
}

function adoptAll(root: ParentNode = document) {
  root.querySelectorAll<HTMLElement>(".dot-stop").forEach(adopt);
}

const stopFrom = (t: EventTarget | null) => {
  const el = (t as Element | null)?.closest?.<HTMLElement>(".dot-stop");
  return el ? get(el) : null;
};

function startStops() {
  if (started) {
    adoptAll(); // a new page: pick up its full stops
    return;
  }
  started = true;

  ro = new ResizeObserver((entries) =>
    entries.forEach((e) => {
      const s = get(e.target as HTMLElement);
      if (s) place(s);
    })
  );

  // touch: he wakes as he passes through the middle of the screen
  if (!canHover()) {
    io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          const s = e.isIntersecting ? get(e.target as HTMLElement) : null;
          if (s) {
            wake(s);
            sleepSoon(s);
          }
        }),
      { rootMargin: C.centreBand }
    );
  }

  // the hero full stop only spends frames while he's on screen
  heroIO = new IntersectionObserver((entries) =>
    entries.forEach((e) => {
      heroVisible = e.isIntersecting;
      const s = get(e.target as HTMLElement);
      if (s && heroVisible && heroAwake && !heroAsleep && !s.stopLoop && !reduced()) s.stopLoop = onFrame(() => track(s));
    })
  );

  // touch: a tap anywhere catches the hero's eye
  document.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "mouse") return;
      lastTap.x = e.clientX;
      lastTap.y = e.clientY;
      lastTap.t = performance.now();
    },
    { passive: true }
  );

  // phones that report tilt without a permission prompt (we never ask on load)
  type DOE = typeof DeviceOrientationEvent & { requestPermission?: unknown };
  const DOEvent = (typeof window !== "undefined" && window.DeviceOrientationEvent) as DOE | undefined;
  if (DOEvent && typeof DOEvent.requestPermission !== "function" && !canHover()) {
    window.addEventListener(
      "deviceorientation",
      (e) => {
        if (e.gamma == null || e.beta == null) return;
        tilt.on = true;
        tilt.x = clamp(e.gamma / 30);
        tilt.y = clamp((e.beta - 45) / 30);
      },
      { passive: true }
    );
  }

  // headline animations swap elements for fresh copies: adopt the new ones
  new MutationObserver((records) => {
    for (const r of records)
      r.addedNodes.forEach((n) => {
        if (n.nodeType !== 1) return;
        const e = n as HTMLElement;
        if (e.matches(".dot-stop")) adopt(e);
        else if (e.querySelector(".dot-stop")) adoptAll(e);
      });
  }).observe(document.body, { childList: true, subtree: true });

  // shared listeners (delegated), instead of a set per full stop
  document.addEventListener("pointerover", (e) => {
    if (!canHover()) return;
    const s = stopFrom(e.target);
    if (s && !s.el.contains(e.relatedTarget as Node)) wake(s);
  });
  document.addEventListener("pointerout", (e) => {
    if (!canHover()) return;
    const s = stopFrom(e.target);
    if (s && !s.el.contains(e.relatedTarget as Node)) sleepSoon(s);
  });
  document.addEventListener("pointerup", (e) => {
    const s = stopFrom(e.target);
    if (!s) return;
    s.tap = { x: e.clientX, y: e.clientY };
    hop(s);
  });
  // keyboard: when the link or button he sits in gets focus, he wakes too
  const inHost = (t: EventTarget | null) =>
    [...((t as Element | null)?.closest?.("a, button")?.querySelectorAll<HTMLElement>(".dot-stop") ?? [])]
      .map(get)
      .filter((s): s is Stop => !!s);
  document.addEventListener("focusin", (e) => inHost(e.target).forEach((s) => wake(s)));
  document.addEventListener("focusout", (e) => inHost(e.target).forEach((s) => sleepSoon(s)));

  // any sign of life wakes a napping hero Dot and restarts the nap timer
  (["pointermove", "pointerdown", "keydown", "scroll", "touchstart", "wheel"] as const).forEach((type) =>
    window.addEventListener(type, () => heroAwake && resetSleep(), { passive: true })
  );

  // type the secret word anywhere (not in a field): every full stop wakes up
  let typed = "";
  window.addEventListener("keydown", (e) => {
    const t = e.target as HTMLElement | null;
    if (t?.closest("input, textarea, select, [contenteditable='true']") || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-D.secretWord.length);
    if (typed === D.secretWord) {
      typed = "";
      bus.emit("stops:wake");
    }
  });

  applyHidden();

  // site-wide moments: wake every full stop at once
  // Every full stop on screen wakes at once and hops — including the hero Dot,
  // who's already awake, so you always see it happen — then they all look at
  // the pointer and (apart from the hero) drift back to sleep.
  bus.on("stops:wake", () =>
    document.querySelectorAll<HTMLElement>(".dot-stop").forEach((el, i) => {
      const s = get(el);
      if (!s) return;
      const r = s.svg.getBoundingClientRect();
      const onScreen = r.bottom > 0 && r.top < innerHeight;
      if (onScreen && !heroDizzy) window.setTimeout(() => hop(s), i * 60);
      else {
        wake(s);
        sleepSoon(s);
      }
    })
  );
  bus.on("dot:hidden", () => adoptAll());

  document.fonts?.ready.then(() => adoptAll()).catch(() => {});
  adoptAll();
}
