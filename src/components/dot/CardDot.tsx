"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { DOT } from "./dot.config";
import "./dot.css";
import { DotFigure } from "./parts";
import { PROJECT_PROPS } from "./props";
import { bus, canHover, clamp, isHidden, prefersReducedMotion } from "./director";

const K = DOT.card;

/**
 * Phase 5 — Dot behind a project card. At rest only the top of his head peeks
 * over the card's top edge. Hover or focus the card and he pops up holding
 * that project's prop, looks at the card's title, blinks, and ducks back
 * down when you leave. On phones he pops up as the card crosses the middle of
 * the screen. Reduced motion: he stays up, still, and just blinks.
 *
 * The card's wrapper needs data-dot-card (and position: relative, with its
 * top edge at the card's top edge); the title gets data-dot-title.
 */
export default function CardDot({
  project,
  place = { right: "9%" },
  height = K.height,
  tone = "ink",
}: {
  project: string;
  /** where along the card's top edge he lives */
  place?: React.CSSProperties;
  height?: number;
  /** outline colour: ink on cream backgrounds, cream on dark ones */
  tone?: "ink" | "cream";
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  const Prop = PROJECT_PROPS[project];

  // shown unless "Hide Dot" is on — and follows the footer toggle live
  useEffect(() => {
    setOn(!isHidden());
    const off = bus.on("dot:hidden", (hidden) => setOn(!hidden));
    return () => {
      off();
    };
  }, []);

  useEffect(() => {
    const win = ref.current;
    const card = win?.closest<HTMLElement>("[data-dot-card]");
    if (!on || !win || !card) return;
    const body = win.firstElementChild as HTMLElement;
    const svg = body.querySelector("svg")!;
    const eyes = svg.querySelector('[data-part="eyes"]')!;
    const s = height / 550;
    const shownH = height * K.shown;
    // at rest: only the top of his head (head top is 47.5 units down the art)
    const rest = shownH - (47.5 + 165 * K.peek) * s;
    const reduced = prefersReducedMotion();

    const blink = (delay = 0) =>
      gsap.fromTo(eyes, { scaleY: 1 }, { scaleY: 0.1, svgOrigin: "150 104", duration: 0.06, yoyo: true, repeat: 1, delay });

    if (reduced) {
      gsap.set(body, { y: 0 });
      const onEnter = () => blink();
      card.addEventListener("pointerenter", onEnter);
      card.addEventListener("focusin", onEnter);
      return () => {
        card.removeEventListener("pointerenter", onEnter);
        card.removeEventListener("focusin", onEnter);
      };
    }

    gsap.set(body, { y: rest });
    let up = false;
    let timer = 0;

    /** dot.popUp() — up from behind the edge, then a look at the title */
    const popUp = () => {
      clearTimeout(timer);
      if (up) return;
      up = true;
      gsap.to(body, { y: 0, duration: K.pop, ease: "back.out(1.7)", overwrite: true });
      const title = card.querySelector<HTMLElement>("[data-dot-title]");
      if (title) {
        const a = win.getBoundingClientRect();
        const t = title.getBoundingClientRect();
        const dx = t.left + t.width / 2 - (a.left + a.width / 2);
        const dy = t.top + t.height / 2 - (a.top + a.height / 2);
        const d = Math.hypot(dx, dy) || 1;
        gsap.to(eyes, { x: clamp(dx / d) * 10, y: clamp(dy / d) * 8, duration: 0.3, delay: 0.15, ease: "power2.out" });
      }
      blink(0.7);
    };
    /** dot.duck() — back down behind the card */
    const duck = () => {
      up = false;
      gsap.to(eyes, { x: 0, y: 0, duration: 0.2 });
      gsap.to(body, { y: rest, duration: K.duck, ease: "power2.in", overwrite: true });
    };

    const onEnter = () => popUp();
    const onLeave = () => duck();
    const onBlur = (e: FocusEvent) => {
      if (!card.contains(e.relatedTarget as Node)) duck();
    };
    if (canHover()) {
      card.addEventListener("pointerenter", onEnter);
      card.addEventListener("pointerleave", onLeave);
    }
    card.addEventListener("focusin", onEnter);
    card.addEventListener("focusout", onBlur);

    // phones: up as the card passes the middle of the screen
    let io: IntersectionObserver | null = null;
    if (!canHover()) {
      io = new IntersectionObserver(
        ([e]) => {
          if (!e.isIntersecting) return;
          popUp();
          timer = window.setTimeout(duck, K.touchUpMs);
        },
        { rootMargin: "-40% 0px -40% 0px" }
      );
      io.observe(card);
    }

    return () => {
      clearTimeout(timer);
      io?.disconnect();
      card.removeEventListener("pointerenter", onEnter);
      card.removeEventListener("pointerleave", onLeave);
      card.removeEventListener("focusin", onEnter);
      card.removeEventListener("focusout", onBlur);
      gsap.killTweensOf([body, eyes]);
    };
  }, [on, height]);

  if (!on || !Prop) return null;
  const width = (height * 330) / 550;
  return (
    <div
      ref={ref}
      aria-hidden="true"
      className="dot-peek"
      style={{ ...place, width, height: height * K.shown, color: tone === "ink" ? "#0F0505" : "#F5F0E1" }}
    >
      <div className="dot-peek-body" style={{ height }}>
        <DotFigure>
          <Prop />
        </DotFigure>
      </div>
    </div>
  );
}
