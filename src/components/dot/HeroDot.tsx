"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { gsap } from "gsap";
import { DOT } from "./dot.config";
import "./dot.css";
import { ART, DotFigure } from "./parts";
import { isHidden, prefersReducedMotion, visit } from "./director";
import { heroPoke, heroWake } from "./DotStop";

const H = DOT.hero;
const G = DOT.returning;
const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const played = () => {
  try {
    return sessionStorage.getItem(H.sessionKey) === "1";
  } catch {
    return false;
  }
};
const markPlayed = () => {
  try {
    sessionStorage.setItem(H.sessionKey, "1");
  } catch {}
};

/**
 * Phase 2 — the hero entrance. The headline arrives without its full stop;
 * then Dot drops in from above, lands beside "with you" with a squash, and
 * tucks himself into the full stop — the full stop at the end of every SKAYL
 * line. From then on his eyes follow you around the page.
 *
 * Plays once per visit (this browser tab). Later in the same visit, and for
 * reduced motion, he's simply there, awake. Never blocks reading or the CTA:
 * the overlay can't be clicked and the headline is never moved.
 *
 * Phase 3 — on a return visit (a later visit on this device), after landing
 * he swings his arm up for a big excited wave with a happy squint, and a small
 * "Welcome back." appears under the headline. Only a flag and a visit count are
 * stored, on this device; nothing is sent anywhere.
 */
export default function HeroDot() {
  const [show, setShow] = useState(false);
  const [welcome, setWelcome] = useState(false);
  const [btn, setBtn] = useState<{ left: number; top: number } | null>(null);
  const btnHost = useRef<HTMLSpanElement>(null);
  const fig = useRef<HTMLDivElement>(null);
  const plan = useRef<"drop" | "awake" | "none">("none");
  const greet = useRef(false); // a returning visitor, first time on the home page this visit

  // before the first paint: decide, and hide the hero full stop if he'll drop in
  useIsoLayoutEffect(() => {
    if (isHidden()) return;
    const { returning } = visit();
    greet.current = returning && !played();
    if (played() || prefersReducedMotion()) {
      plan.current = "awake";
      markPlayed();
      return;
    }
    plan.current = "drop";
    document.documentElement.classList.add("dot-entering");
    markPlayed();
    setShow(true);
  }, []);

  useEffect(() => {
    if (plan.current === "awake") {
      heroWake(true);
      if (greet.current) {
        if (G.welcomeLine) setWelcome(true);
        // still: no wave, but he squints happily for a moment (reduced motion)
        const eyes = document.querySelector('.dot-stop[data-dot="hero"] [data-part="eyes"]');
        if (eyes) {
          gsap.set(eyes, { scaleY: G.squint, svgOrigin: "50 46" });
          gsap.set(eyes, { scaleY: 1, delay: 1.4 });
        }
      }
      return;
    }
    if (plan.current !== "drop") return;
    const root = document.documentElement;
    const finish = () => {
      root.classList.remove("dot-entering");
      heroWake(true);
    };
    const failsafe = window.setTimeout(() => {
      finish();
      setShow(false);
    }, (H.startDelay + 3) * 1000);

    let tl: gsap.core.Timeline | null = null;
    const start = window.setTimeout(() => {
      const box = fig.current;
      const stop = document.querySelector<HTMLElement>('.dot-stop[data-dot="hero"]');
      const art = stop?.querySelector<SVGSVGElement>(".dot-stop-art");
      const r = art?.getBoundingClientRect();
      // no room for a show (scrolled away, not measured yet): he's just there
      if (!box || !stop || !r || !r.width || r.bottom < 0 || r.top > innerHeight) {
        finish();
        setShow(false);
        if (greet.current && G.welcomeLine) setWelcome(true);
        return;
      }
      // the word he ends is still settling from its reveal: aim where it will rest
      const word = stop.closest<HTMLElement>(".cs-word");
      const wordY = word ? Number(gsap.getProperty(word, "y")) || 0 : 0;
      const w = r.width; // his round, awake size
      const baseline = r.bottom - wordY + scrollY;
      const cx = r.left + r.width / 2 + scrollX;

      const S = (H.landScale * w) / (ART.head.outer * 2); // px per SVG unit
      const figW = 330 * S;
      const figH = 550 * S;
      // land just right of the full stop, clear of the line above (his head is
      // taller than one line), and never off the edge of the screen
      const headR = (H.landScale * w) / 2;
      const figTopInView = baseline - scrollY - (ART.feet + 20) * S;
      let above = 0; // right edge of the words beside him, on the lines above
      stop.closest("h1")?.querySelectorAll<HTMLElement>(".cs-word").forEach((wd) => {
        const b = wd.getBoundingClientRect();
        if (b.bottom <= r.top && b.bottom > figTopInView) above = Math.max(above, b.right + scrollX);
      });
      const landX = Math.min(
        Math.max(cx + H.landOffset * w, above + headR + w * 0.6),
        scrollX + innerWidth - headR - 8
      );
      const left = landX - (ART.head.cx + 10) * S;
      const top = baseline - (ART.feet + 20) * S;
      const headX = (ART.head.cx + 10) * S;
      const headY = (ART.head.cy + 20) * S;
      Object.assign(box.style, { left: `${left}px`, top: `${top}px`, width: `${figW}px`, height: `${figH}px` });

      const svg = box.querySelector("svg")!;
      const q = (p: string) => svg.querySelector(`[data-part="${p}"]`)!;
      const feet = `${((ART.feet + 20) / 550) * 100}%`;

      const t = gsap.timeline({ onComplete: () => setShow(false) });
      tl = t;
      t.set(box, { autoAlpha: 1 })
        // dot.drop() — from above the screen, with gravity
        .fromTo(box, { y: -(top - scrollY + figH + 40) }, { y: 0, duration: H.fall, ease: "power2.in" })
        .fromTo(q("eyes"), { y: 7 }, { y: 0, duration: 0.25, ease: "power2.out" }, "<0.2") // watching the landing spot
        // dot.land() — squash on impact, overshoot, settle
        .to(svg, { scaleX: DOT.stop.squash.x, scaleY: DOT.stop.squash.y, transformOrigin: `50% ${feet}`, duration: 0.08, ease: "power2.out" }, H.fall)
        .to(svg, { scaleX: 0.95, scaleY: 1.06, duration: 0.1, ease: "power2.out" })
        .to(svg, { scaleX: 1, scaleY: 1, duration: 0.14, ease: "power2.inOut" });

      // dot.wave() — returning visitors get a big excited wave first
      if (greet.current) {
        const arm = q("wave-arm");
        const idle = [q("arm-r"), q("hand-r")];
        t.add(() => {
          if (G.welcomeLine) setWelcome(true);
        })
          .set(idle, { opacity: 0 })
          .set(arm, { opacity: 1, rotation: 156, svgOrigin: "216 150" })
          .to(arm, { rotation: 0, duration: G.armUp, ease: "back.out(1.6)" })
          .to(q("eyes"), { scaleY: G.squint, svgOrigin: "150 104", duration: 0.12 }, "<")
          .to(svg, { y: -6, duration: G.armUp / 2, yoyo: true, repeat: 1, ease: "power2.out" }, "<");
        G.swings.forEach((deg) => t.to(arm, { rotation: deg, duration: G.swing, ease: "sine.inOut" }));
        t.fromTo(
          q("wave-lines").children,
          { opacity: 0.25 },
          { opacity: 1, duration: G.swing, stagger: G.swing / 2, repeat: G.swings.length / 2, yoyo: true },
          `-=${G.swing * G.swings.length}`
        )
          .to(q("eyes"), { scaleY: 1, duration: 0.12 })
          .to(arm, { rotation: 156, duration: 0.18, ease: "power2.in" }, "<")
          .set(arm, { opacity: 0 })
          .set(idle, { opacity: 1 });
      }

      t
        // dot.tuck() — limbs in, outline off, and into the full stop
        .addLabel("tuck")
        .to(q("legs"), { scaleY: 0, svgOrigin: `150 ${ART.hips}`, duration: H.tuck, ease: "power2.in" }, "tuck")
        .to(q("arms"), { scale: 0, svgOrigin: `150 ${ART.shoulders}`, duration: H.tuck * 0.8, ease: "power2.in" }, "tuck")
        .to(q("hands"), { opacity: 0, duration: H.tuck * 0.5 }, "tuck")
        .to(q("head"), { attr: { "stroke-opacity": 0 }, duration: H.tuck }, "tuck")
        .to(q("eye-l"), { scale: 78 / 50, svgOrigin: "128 104", duration: H.tuck }, "tuck") // the full stop's eyes are a touch bigger
        .to(q("eye-r"), { scale: 78 / 50, svgOrigin: "172 104", duration: H.tuck }, "tuck")
        .to(
          box,
          {
            x: cx - (left + headX),
            y: baseline - w / 2 - (top + headY),
            scale: 1 / H.landScale,
            transformOrigin: `${headX}px ${headY}px`,
            duration: H.tuck,
            ease: "power3.inOut",
          },
          "tuck"
        )
        // swap: the real (awake) full stop takes over
        .add(finish)
        .to(box, { autoAlpha: 0, duration: 0.06 });
    }, H.startDelay * 1000);

    return () => {
      clearTimeout(start);
      clearTimeout(failsafe);
      tl?.kill();
      root.classList.remove("dot-entering");
    };
  }, []);

  // Phase 7 — a real button over the hero Dot ("Say hi to Dot"), so tapping
  // him (5 quick taps makes him dizzy) works from the keyboard too. It lives
  // outside the headline so the heading still reads cleanly.
  useEffect(() => {
    if (isHidden()) return;
    const host = btnHost.current?.parentElement;
    if (!host) return;
    const place = () => {
      const art = document.querySelector('.dot-stop[data-dot="hero"] .dot-stop-art');
      if (!art || document.documentElement.classList.contains("dot-entering")) return;
      const a = art.getBoundingClientRect();
      const h = host.getBoundingClientRect();
      if (!a.width) return;
      setBtn({ left: a.left + a.width / 2 - h.left, top: a.top + a.height / 2 - h.top });
    };
    const t = window.setInterval(place, 500); // follows the headline as it settles
    const stop = window.setTimeout(() => clearInterval(t), (H.startDelay + 4) * 1000);
    const ro = new ResizeObserver(place);
    ro.observe(host);
    place();
    return () => {
      clearInterval(t);
      clearTimeout(stop);
      ro.disconnect();
    };
  }, []);

  return (
    <>
      <span ref={btnHost} hidden />
      {btn && (
        <button
          type="button"
          className="dot-hero-btn"
          aria-label="Say hi to Dot"
          style={{ left: btn.left, top: btn.top }}
          onClick={(e) => heroPoke(e.detail ? { x: e.clientX, y: e.clientY } : undefined)}
        />
      )}
      {welcome && <p className="dot-welcome">Welcome back.</p>}
      {show &&
        typeof document !== "undefined" &&
        createPortal(
          <div ref={fig} className="dot-hero-fall" aria-hidden="true">
            <DotFigure greet={greet.current} />
          </div>,
          document.body
        )}
    </>
  );
}
