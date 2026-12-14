"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { DOT } from "./dot.config";
import "./dot.css";
import { DotFigure } from "./parts";
import { applyHidden, between, bus, isHidden, isNight, prefersReducedMotion, setHidden } from "./director";

const D = DOT.delight;

/**
 * Phase 7 — the footer. A tiny Dot sits on the footer's line, legs dangling
 * and swinging slowly, breathing, blinking, glancing about — and he waves
 * when the footer scrolls into view. Next to him, the "Hide Dot" switch for
 * anyone who'd rather have a calm page (remembered on this device only).
 *
 * The element he's placed in must be position: relative, with the line along
 * its top edge.
 */
export default function FooterDot() {
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHiddenState] = useState(false);
  const [h, setH] = useState<number>(D.footerHeight);

  useEffect(() => {
    applyHidden();
    setHiddenState(isHidden());
    setH(window.matchMedia("(max-width: 767px)").matches ? D.footerHeightPhone : D.footerHeight);
    const off = bus.on("dot:hidden", (v) => setHiddenState(!!v));
    return () => {
      off();
    };
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el || hidden) return;
    const svg = el.querySelector("svg")!;
    const q = (p: string) => svg.querySelector(`[data-part="${p}"]`)!;
    const reduced = prefersReducedMotion();
    const armL = [q("arm-l"), q("hand-l")];
    const armR = [q("arm-r"), q("hand-r")];
    const waveArm = q("wave-arm");
    const eyes = q("eyes");

    // sitting: hands resting on the ledge either side of him
    gsap.set(armL, { rotation: 70, svgOrigin: "84 150" });
    gsap.set(armR, { rotation: -70, svgOrigin: "216 150" });
    if (reduced) return;

    // legs dangling and swinging, a slow breath, the odd blink and glance
    const life = gsap.timeline({ repeat: -1, yoyo: true, defaults: { ease: "sine.inOut", duration: D.swingDur } });
    life
      .fromTo(q("leg-l"), { rotation: -D.legSwing }, { rotation: D.legSwing, svgOrigin: "132 184" }, 0)
      .fromTo(q("leg-r"), { rotation: D.legSwing * 0.7 }, { rotation: -D.legSwing * 0.7, svgOrigin: "168 184" }, 0)
      .fromTo(q("dot-head"), { y: 0 }, { y: -3, duration: D.swingDur * 1.2 }, 0);

    let idle = 0;
    const tick = () => {
      idle = window.setTimeout(() => {
        if (Math.random() < 0.35) gsap.to(eyes, { x: Math.random() < 0.5 ? -8 : 8, duration: 0.25, yoyo: true, repeat: 1, repeatDelay: 0.8 });
        else gsap.fromTo(eyes, { scaleY: 1 }, { scaleY: 0.1, svgOrigin: "150 104", duration: 0.06, yoyo: true, repeat: 1 });
        tick();
      }, between(isNight() ? D.blinkEveryNight : D.blinkEvery));
    };

    // dot.wave() as the footer comes into view (not too often)
    let lastWave = -Infinity;
    const wave = () => {
      if (performance.now() - lastWave < D.waveEvery) return;
      lastWave = performance.now();
      const tl = gsap.timeline();
      tl.set(armR, { opacity: 0 }).set(waveArm, { opacity: 1, rotation: 156, svgOrigin: "216 150" }).to(waveArm, { rotation: 0, duration: 0.22, ease: "back.out(1.6)" });
      DOT.returning.swings.forEach((deg) => tl.to(waveArm, { rotation: deg, duration: DOT.returning.swing, ease: "sine.inOut" }));
      tl.to(waveArm, { rotation: 156, duration: 0.18, ease: "power2.in" }).set(waveArm, { opacity: 0 }).set(armR, { opacity: 1 });
    };

    // only alive while he's on screen
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          life.play();
          tick();
          wave();
        } else {
          life.pause();
          clearTimeout(idle);
        }
      },
      { threshold: 0.6 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      clearTimeout(idle);
      life.kill();
      gsap.killTweensOf([eyes, waveArm, ...armL, ...armR]);
    };
  }, [hidden, h]);

  const w = (h * 330) / 550;
  return (
    <>
      <button
        type="button"
        onClick={() => setHidden(!hidden)}
        aria-pressed={hidden}
        className="w-fit text-left text-sm text-cream/55 underline-offset-4 transition-colors hover:text-cream hover:underline"
      >
        {hidden ? "Show Dot" : "Hide Dot"}
      </button>
      {!hidden && (
        <div
          ref={ref}
          aria-hidden="true"
          className="dot-footer"
          // his hips sit on the line; his legs hang over it
          style={{ width: w, height: h, top: -((184 + 20) / 550) * h }}
        >
          <DotFigure greet />
        </div>
      )}
    </>
  );
}
