"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { DOT } from "./dot.config";
import "./dot.css";
import { DotFigure } from "./parts";
import { Map } from "./props";
import { prefersReducedMotion } from "./director";

const L = DOT.lost;

/**
 * Phase 8 — the 404 page. Dot stands holding a little map, his eyes searching
 * left and right, the odd puzzled tilt of the head. Decorative only.
 */
export default function LostDot() {
  const ref = useRef<HTMLDivElement>(null);
  const [h, setH] = useState<number>(L.height);
  useEffect(() => setH(window.matchMedia("(max-width: 767px)").matches ? L.heightPhone : L.height), []);

  useEffect(() => {
    const svg = ref.current?.querySelector("svg");
    if (!svg) return;
    const q = (p: string) => svg.querySelector(`[data-part="${p}"]`)!;
    const eyes = q("eyes");
    const head = q("dot-head");
    if (prefersReducedMotion()) {
      gsap.set(eyes, { x: L.search }); // still: looking off to one side
      return;
    }
    // dot.search() — left… right… a look at the map… a puzzled tilt
    const tl = gsap.timeline({ repeat: -1, defaults: { ease: "power2.inOut" } });
    tl.to(eyes, { x: -L.search, duration: L.lookDur }, 0.4)
      .to(eyes, { x: L.search, duration: L.lookDur * 1.4 }, "+=0.7")
      .to(eyes, { x: 6, y: 7, duration: L.lookDur }, "+=0.7") // down at the map
      .to(head, { rotation: -8, svgOrigin: "150 188", duration: 0.35 }, "+=0.5")
      .to(eyes, { scaleY: 0.1, svgOrigin: "150 104", duration: 0.06, yoyo: true, repeat: 1 }, "+=0.2")
      .to(head, { rotation: 0, duration: 0.35 }, "+=0.4")
      .to(eyes, { x: 0, y: 0, duration: L.lookDur }, "<");
    const bob = gsap.to(svg, { y: -3, duration: 1.6, yoyo: true, repeat: -1, ease: "sine.inOut" });
    return () => {
      tl.kill();
      bob.kill();
    };
  }, [h]);

  return (
    <div ref={ref} aria-hidden="true" className="dot-lost" style={{ width: (h * 330) / 550, height: h }}>
      <DotFigure>
        <Map />
      </DotFigure>
    </div>
  );
}
