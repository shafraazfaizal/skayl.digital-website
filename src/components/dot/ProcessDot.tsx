"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { DOT } from "./dot.config";
import "./dot.css";
import { DotFigure } from "./parts";
import { STEP_PROPS } from "./props";
import { lerp, onFrame } from "./director";

const T = DOT.trail;
const FEET_X = 160 / 330; // his feet, across the figure's width
const FEET_Y = 527 / 550; // his feet, down the figure's height

/**
 * Phase 4 — Dot on the "How we work" trail. The section moves him (scroll-
 * linked); he works out for himself whether he's walking: legs and arms
 * swing in step with the distance covered, his body bobs, his eyes look
 * ahead — and he stands still, prop in hand, when the scroll holds him at a
 * step. One accessory per step, popping into his hand as he arrives.
 */
export default function TrailDot({
  axis,
  step,
  className = "",
}: {
  /** "x" walks along the desktop line, "y" down the phone timeline */
  axis: "x" | "y";
  /** the step he's at (or last passed): picks the prop in his hand */
  step: number;
  className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const h = axis === "x" ? T.heightDesktop : T.heightPhone;
  const w = (h * 330) / 550;

  // the walk cycle, driven by how far he has actually moved
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const svg = el.querySelector("svg")!;
    const q = (p: string) => svg.querySelector(`[data-part="${p}"]`)!;
    const legL = q("leg-l");
    const legR = q("leg-r");
    const armL = q("arm-l");
    const handL = q("hand-l");
    const eyes = q("eyes");
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    let last = Number(gsap.getProperty(el, axis)) || 0;
    let phase = 0;
    let amp = 0;
    let stop: (() => void) | null = null;
    const pxPerUnit = h / 550;
    const strideH = (T.stride * h) / T.heightDesktop; // stride in px at this size

    const frame = () => {
      const now = Number(gsap.getProperty(el, axis)) || 0;
      const moved = now - last;
      last = now;
      phase += (Math.abs(moved) / strideH) * Math.PI; // one leg forward per stride
      amp = lerp(amp, Math.abs(moved) > 0.15 ? 1 : 0, T.stepEase);
      const s = Math.sin(phase) * amp;
      gsap.set(legL, { rotation: s * T.legSwing, svgOrigin: "132 184" });
      gsap.set(legR, { rotation: -s * T.legSwing, svgOrigin: "168 184" });
      gsap.set([armL, handL], { rotation: -s * T.armSwing, svgOrigin: "84 150" });
      gsap.set(svg, { y: -Math.abs(Math.sin(phase)) * T.bob * amp * pxPerUnit });
      const ahead = Math.sign(moved) * T.lookAhead * amp;
      gsap.set(eyes, axis === "x" ? { x: ahead, y: 0 } : { x: 0, y: Math.abs(ahead) });
      return true;
    };

    // only spend frames while the trail is on screen
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !stop) stop = onFrame(frame);
      else if (!e.isIntersecting && stop) {
        stop();
        stop = null;
      }
    });
    io.observe(el);
    return () => {
      io.disconnect();
      stop?.();
    };
  }, [axis, h]);

  // dot.holdProp() — the new step's accessory pops into his hand
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const props = el.querySelectorAll<SVGGElement>("[data-prop]");
    // scaled around his hand (234, 304), written straight to the transform
    // attribute so repeated pops never drift
    const tweens = [...props].map((p, i) => {
      const on = i === step;
      const st = { s: on ? 0.4 : 1, o: Number(p.getAttribute("opacity") ?? 0) };
      const write = () => {
        p.setAttribute("transform", `translate(234 304) scale(${st.s}) translate(-234 -304)`);
        p.setAttribute("opacity", String(st.o));
      };
      return gsap.to(st, {
        s: on ? 1 : 0.4,
        o: on ? 1 : 0,
        duration: on ? 0.35 : 0.15,
        ease: on ? "back.out(2.2)" : "power1.out",
        onUpdate: write,
        onStart: write,
      });
    });
    return () => tweens.forEach((t) => t.kill());
  }, [step]);

  return (
    <div
      ref={ref}
      data-walker={axis}
      aria-hidden="true"
      className={`dot-walker ${className}`}
      style={{
        width: w,
        height: h,
        ...(axis === "x" ? { left: -w * FEET_X, bottom: -h * (1 - FEET_Y) } : { left: -w * FEET_X, top: -h * FEET_Y }),
      }}
    >
      <DotFigure>
        {STEP_PROPS.map((Prop, i) => (
          <g key={i} data-prop={i} opacity={i === step ? 1 : 0}>
            <Prop />
          </g>
        ))}
      </DotFigure>
    </div>
  );
}
