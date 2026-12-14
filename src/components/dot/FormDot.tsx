"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { DOT } from "./dot.config";
import "./dot.css";
import { ART, DotFigure } from "./parts";
import { bus, clamp, isHidden, lerp, onFrame, prefersReducedMotion } from "./director";

const F = DOT.form;

/** Where the caret is in a text field, roughly (for his eyes to follow). */
let ctx: CanvasRenderingContext2D | null = null;
function caretPoint(el: HTMLInputElement | HTMLTextAreaElement) {
  const r = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  ctx ??= document.createElement("canvas").getContext("2d");
  let x = r.left + parseFloat(cs.paddingLeft);
  let y = r.top + r.height / 2;
  if (ctx && typeof el.selectionStart === "number") {
    ctx.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const before = el.value.slice(0, el.selectionStart);
    if (el instanceof HTMLTextAreaElement) {
      // last line of a textarea: the caret's line and its position along it
      const lines = before.split("\n");
      const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.5;
      x += ctx.measureText(lines[lines.length - 1]).width % Math.max(1, r.width);
      y = Math.min(r.bottom, r.top + parseFloat(cs.paddingTop) + lh * (lines.length - 0.5) - el.scrollTop);
    } else x += Math.min(ctx.measureText(before).width, r.width);
  }
  return { x, y };
}

/**
 * Phase 6 — Dot and the contact form. He peeks over the form's top edge, only
 * his head and his hands gripping the line, and watches whatever you're
 * typing in, his eyes following the caret. A validation error makes him tilt
 * his head with a "?" for a moment. When the message is sent he jumps out,
 * throws his arms up in a burst of orange dots, then waves.
 *
 * Listens for "form:error" and "form:sent" on Dot's event bus (sent by
 * ContactForm). The wrapper he's in must be position: relative; its top edge
 * is the edge he holds on to.
 */
export default function FormDot() {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const [h, setH] = useState<number>(F.height);
  useEffect(() => {
    setH(window.matchMedia("(max-width: 767px)").matches ? F.heightPhone : F.height);
    setOn(!isHidden());
    const off = bus.on("dot:hidden", (hidden) => setOn(!hidden));
    return () => {
      off();
    }; // follows the footer toggle live
  }, []);

  useEffect(() => {
    const root = ref.current;
    const host = root?.parentElement;
    if (!on || !root || !host) return;
    const reduced = prefersReducedMotion();
    const fig = root.querySelector<HTMLElement>(".dot-form-fig")!;
    const svg = fig.querySelector("svg")!;
    const grip = root.querySelector<SVGGElement>(".dot-form-grip")!;
    const qm = root.querySelector<HTMLElement>(".dot-form-q")!;
    const burst = root.querySelector<HTMLElement>(".dot-form-burst")!;
    const q = (p: string) => svg.querySelector(`[data-part="${p}"]`)!;
    const eyes = q("eyes");
    const head = q("dot-head");
    const s = h / 550;
    const peekY = (ART.feet - F.peekLine) * s; // shift down so only his face shows
    gsap.set(fig, { y: peekY });

    /* ——— eyes on the field you're typing in ——— */
    let field: HTMLInputElement | HTMLTextAreaElement | null = null;
    let ex = 0;
    let ey = 0;
    let stop: (() => void) | null = null;
    const look = () => {
      let tx = 0;
      let ty = 0;
      if (field && field.isConnected) {
        const p = caretPoint(field);
        const r = svg.getBoundingClientRect();
        const cx = r.left + ((ART.eyes.cx + 10) / 330) * r.width;
        const cy = r.top + ((ART.eyes.cy + 20) / 550) * r.height;
        const d = Math.hypot(p.x - cx, p.y - cy) || 1;
        tx = clamp((p.x - cx) / d) * F.lookX;
        ty = clamp((p.y - cy) / d) * F.lookY;
      }
      ex = lerp(ex, tx, F.lookLerp);
      ey = lerp(ey, ty, F.lookLerp);
      gsap.set(eyes, { x: ex, y: ey });
      if (!field && Math.abs(ex) < 0.05 && Math.abs(ey) < 0.05) {
        stop = null;
        return false;
      }
      return true;
    };
    const onFocus = (e: FocusEvent) => {
      const t = e.target as HTMLElement;
      field = t instanceof HTMLInputElement && /^(text|email|search|tel|url)$/.test(t.type)
        ? t
        : t instanceof HTMLTextAreaElement
          ? t
          : null;
      if (!field) return;
      if (reduced) return; // still: no eye movement
      if (!stop) stop = onFrame(look);
    };
    const onBlur = () => {
      field = null;
    };
    host.addEventListener("focusin", onFocus);
    host.addEventListener("focusout", onBlur);

    /* ——— dot.puzzled(): a validation error ——— */
    const offError = bus.on("form:error", () => {
      gsap.killTweensOf([head, qm]);
      const tl = gsap.timeline();
      if (!reduced) tl.to(head, { rotation: F.tilt, svgOrigin: "150 188", duration: 0.25, ease: "back.out(2)" });
      tl.fromTo(qm, { autoAlpha: 0, y: reduced ? 0 : 6 }, { autoAlpha: 1, y: 0, duration: 0.2 }, 0)
        .to(qm, { autoAlpha: 0, duration: 0.2 }, F.puzzled)
        .to(head, { rotation: 0, svgOrigin: "150 188", duration: 0.3, ease: "power2.inOut" }, F.puzzled);
    });

    /* ——— dot.celebrate(): the message is sent ——— */
    const offSent = bus.on("form:sent", () => {
      stop?.();
      stop = null;
      field = null;
      gsap.set(eyes, { x: 0, y: 0 });
      gsap.to(grip, { autoAlpha: 0, duration: 0.15 });
      const armL = [q("arm-l"), q("hand-l")];
      const armR = [q("arm-r"), q("hand-r")];
      const waveArm = q("wave-arm");
      if (reduced) {
        // still: no jumping — he stays peeking, with a happy squint
        gsap.set(grip, { autoAlpha: 1 });
        gsap.set(eyes, { scaleY: 0.4, svgOrigin: "150 104" });
        return;
      }
      const tl = gsap.timeline();
      // jump out, land on the edge
      tl.to(fig, { y: -h * 0.28, duration: 0.3, ease: "power2.out" })
        .to(fig, { y: 0, duration: 0.22, ease: "power2.in" })
        .to(svg, { scaleX: 1.12, scaleY: 0.88, transformOrigin: "50% 96%", duration: 0.07 })
        .to(svg, { scaleX: 1, scaleY: 1, duration: 0.25, ease: "elastic.out(1, 0.5)" })
        // arms up, eyes squeezed happy, and a burst of orange dots
        .addLabel("party", "-=0.2")
        .to(armL, { rotation: 143, svgOrigin: "84 150", duration: 0.22, ease: "back.out(2)" }, "party")
        .to(armR, { rotation: -143, svgOrigin: "216 150", duration: 0.22, ease: "back.out(2)" }, "party")
        .to(eyes, { scaleY: 0.4, svgOrigin: "150 104", duration: 0.12 }, "party")
        .add(() => confetti(burst), "party")
        .to(fig, { y: -8, duration: 0.18, yoyo: true, repeat: 3, ease: "power1.inOut" }, "party")
        // then arms down, and a wave goodbye
        .to(armL, { rotation: 0, svgOrigin: "84 150", duration: 0.2 }, `party+=${F.celebrate}`)
        .to(armR, { rotation: 0, svgOrigin: "216 150", duration: 0.2 }, "<")
        .to(eyes, { scaleY: 1, duration: 0.12 }, "<")
        .set(armR, { opacity: 0 })
        .set(waveArm, { opacity: 1, rotation: 156, svgOrigin: "216 150" })
        .to(waveArm, { rotation: 0, duration: 0.22, ease: "back.out(1.6)" });
      DOT.returning.swings.forEach((deg) => tl.to(waveArm, { rotation: deg, duration: DOT.returning.swing, ease: "sine.inOut" }));
      // and back to peeking over the edge, so he never sits on top of anything
      tl.to(waveArm, { rotation: 156, duration: 0.18, ease: "power2.in" })
        .set(waveArm, { opacity: 0 })
        .set(armR, { opacity: 1 })
        .to(fig, { y: peekY, duration: 0.35, ease: "power2.inOut" }, "+=0.15")
        .to(grip, { autoAlpha: 1, duration: 0.2 }, "-=0.1");
    });

    return () => {
      stop?.();
      offError();
      offSent();
      host.removeEventListener("focusin", onFocus);
      host.removeEventListener("focusout", onBlur);
      gsap.killTweensOf([fig, svg, head, eyes, grip, qm]);
    };
  }, [on, h]);

  if (!on) return null;
  const w = (h * 330) / 550;
  const s = h / 550;
  return (
    <div ref={ref} aria-hidden="true" className="dot-form" style={{ width: w }}>
      <div className="dot-form-window" style={{ height: h * 1.3 }}>
        <div className="dot-form-fig" style={{ height: h }}>
          <DotFigure greet />
        </div>
      </div>
      <svg className="dot-form-grip" viewBox={`0 0 ${w} ${24 * s}`} width={w} height={24 * s} overflow="visible">
        <circle cx={(ART.head.cx - 60 + 10) * s} cy={12 * s} r={11 * s} fill="currentColor" />
        <circle cx={(ART.head.cx + 60 + 10) * s} cy={12 * s} r={11 * s} fill="currentColor" />
      </svg>
      {/* the "?" sits just off the top-right of his head */}
      <span className="dot-form-q" style={{ left: w * 0.86, bottom: (F.peekLine - 10) * s }}>
        ?
      </span>
      <div className="dot-form-burst" />
    </div>
  );
}

/** A burst of little orange dots from where he stands. */
function confetti(layer: HTMLElement) {
  layer.innerHTML = "";
  for (let i = 0; i < F.confetti; i++) {
    const d = document.createElement("span");
    const size = 4 + Math.random() * 6;
    Object.assign(d.style, { width: `${size}px`, height: `${size}px` });
    layer.appendChild(d);
    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
    const dist = 50 + Math.random() * 70;
    gsap
      .timeline({ onComplete: () => d.remove() })
      .fromTo(
        d,
        { x: 0, y: 0, scale: 0.4, opacity: 1 },
        { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, scale: 1, duration: 0.45, ease: "power2.out" }
      )
      .to(d, { y: `+=${40 + Math.random() * 40}`, opacity: 0, duration: 0.6, ease: "power1.in" });
  }
}
