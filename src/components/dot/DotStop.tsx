"use client";

import { useEffect } from "react";
import { gsap } from "gsap";
import { DOT } from "./dot.config";
import { bus, canHover, clamp, isHidden, lerp, onFrame, pointer, prefersReducedMotion, scroll } from "./director";
import { fullStopInk } from "./glyph";
import "./dot.css";

const C = DOT.stop;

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
export default function DotStop() {
  useEffect(startStops, []);

  return (
    <span className="dot-stop text-orange">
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
  base: HTMLElement;
  awake: boolean;
  ratio: number; // ink width ÷ height: how much he rounds up when he wakes
  eyeX: number;
  eyeY: number;
  tap: { x: number; y: number } | null;
  sleepTimer: number;
  stopLoop: (() => void) | null;
};

const stops = new WeakMap<HTMLElement, Stop>();
let started = false;
let ro: ResizeObserver;
let io: IntersectionObserver | null = null;
const reduced = () => prefersReducedMotion();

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
    awake: false,
    ratio: 1,
    eyeX: 0,
    eyeY: 0,
    tap: null,
    sleepTimer: 0,
    stopLoop: null,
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
  if (!s.el.isConnected) return (s.stopLoop = null), false;
  const r = s.svg.getBoundingClientRect();
  const cx = r.left + r.width / 2;
  const cy = r.top + r.height / 2;
  let tx = 0;
  let ty = 0;
  if (s.tap) {
    tx = clamp((s.tap.x - cx) / C.lookReach);
    ty = clamp((s.tap.y - cy) / C.lookReach);
  } else if (canHover() && pointer.active) {
    tx = clamp((pointer.x - cx) / C.lookReach);
    ty = clamp((pointer.y - cy) / C.lookReach);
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
function wake(s: Stop) {
  if (!s.el.classList.contains("is-dot")) return;
  clearTimeout(s.sleepTimer);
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
  io?.observe(el);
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
  document.addEventListener("focusin", (e) => inHost(e.target).forEach(wake));
  document.addEventListener("focusout", (e) => inHost(e.target).forEach((s) => sleepSoon(s)));

  // site-wide moments (e.g. the "type dot" easter egg in a later phase)
  bus.on("stops:wake", () =>
    document.querySelectorAll<HTMLElement>(".dot-stop").forEach((el) => {
      const s = get(el);
      if (s) {
        wake(s);
        sleepSoon(s);
      }
    })
  );
  bus.on("dot:hidden", () => adoptAll());

  document.fonts?.ready.then(() => adoptAll()).catch(() => {});
  adoptAll();
}
