"use client";

import { useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";
import Container from "@/components/ui/Container";
import { processIntro, processSteps } from "@/content/home";
import { cn } from "@/lib/utils";
import TrailDot from "@/components/dot/ProcessDot";
import { DOT } from "@/components/dot/dot.config";

gsap.registerPlugin(ScrollTrigger, useGSAP);

// 05 — Process. Desktop: the chapter pins and Dot walks a dotted trail,
// stopping at each step with that step's tool in hand; each step brightens as
// he reaches it and its description takes the stage. Phones: a vertical
// dotted timeline that Dot walks down as you scroll. Reduced motion: no
// walking — he simply stands at the step you're looking at.

/** Walk from step to step, pausing at each: the trail's scroll timeline. */
function walkTimeline(walker: Element, axis: "x" | "y", positions: () => number[]) {
  const tl = gsap.timeline({ defaults: { ease: "none" } });
  tl.set(walker, { [axis]: () => positions()[0] }).to({}, { duration: DOT.trail.hold });
  for (let i = 1; i < 5; i++)
    tl.to(walker, { [axis]: () => positions()[i], duration: 1 }).to({}, { duration: DOT.trail.hold });
  return tl;
}

/** The step he has reached, from where he is now. */
const stepAt = (pos: number, positions: number[]) => positions.reduce((a, p, i) => (pos >= p - 2 ? i : a), 0);
export default function HomeProcess() {
  const root = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [pinned, setPinned] = useState(false);
  const [mStep, setMStep] = useState(0); // phones: the step Dot is at
  const n = processSteps.length;

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 768px) and (prefers-reduced-motion: no-preference)", () => {
        setPinned(true);
        const el = root.current!;
        const walker = el.querySelector("[data-walker='x']")!;
        const lit = el.querySelector<HTMLElement>("[data-trail-lit]")!;
        const track = el.querySelector<HTMLElement>("[data-track]")!;
        const steps = [...el.querySelectorAll<HTMLElement>("[data-step]")];
        const positions = () => steps.map((li) => li.offsetLeft);
        let pos = positions();
        const tl = gsap.timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: "+=240%",
            invalidateOnRefresh: true,
            pin: "[data-pin]",
            scrub: 0.7,
            onRefresh: () => (pos = positions()),
          },
          // runs as the scrubbed timeline renders, so it never lags behind him
          onUpdate: () => {
            const x = Number(gsap.getProperty(walker, "x")) || 0;
            setActive(stepAt(x, pos));
            // the trail lights up behind him
            lit.style.clipPath = `inset(0 ${Math.max(0, 100 - (x / track.offsetWidth) * 100)}% 0 0)`;
          },
        });
        tl.add(walkTimeline(walker, "x", positions), 0);
        return () => setPinned(false);
      });
      mm.add("(max-width: 767px) and (prefers-reduced-motion: no-preference)", () => {
        const el = root.current!;
        const walker = el.querySelector("[data-walker='y']")!;
        const lit = el.querySelector<HTMLElement>("[data-vline]")!;
        const box = el.querySelector<HTMLElement>("[data-vsteps]")!;
        const steps = [...el.querySelectorAll<HTMLElement>("[data-vstep]")];
        // he stands on each step's marker
        const positions = () => steps.map((li) => li.offsetTop + (li.querySelector<HTMLElement>("[data-marker]")?.offsetTop ?? 0) + 5);
        let pos = positions();
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: box,
            start: "top 62%",
            end: "bottom 45%",
            scrub: 0.6,
            invalidateOnRefresh: true,
            onRefresh: () => (pos = positions()),
          },
          onUpdate: () => {
            const y = Number(gsap.getProperty(walker, "y")) || 0;
            setMStep(stepAt(y, pos));
            lit.style.clipPath = `inset(0 0 ${Math.max(0, 100 - (y / box.offsetHeight) * 100)}% 0)`;
          },
        });
        tl.add(walkTimeline(walker, "y", positions), 0);
      });

      // reduced motion: no walking — he stands at the step in the middle of the screen
      mm.add("(prefers-reduced-motion: reduce)", () => {
        const el = root.current!;
        const io = new IntersectionObserver(
          (entries) =>
            entries.forEach((e) => {
              if (!e.isIntersecting) return;
              const li = e.target as HTMLElement;
              const i = Number(li.dataset.index);
              const phone = li.hasAttribute("data-vstep");
              const walker = el.querySelector(`[data-walker='${phone ? "y" : "x"}']`);
              if (phone) {
                setMStep(i);
                gsap.set(walker, { y: li.offsetTop + (li.querySelector<HTMLElement>("[data-marker]")?.offsetTop ?? 0) + 5 });
              } else {
                setActive(i);
                gsap.set(walker, { x: li.offsetLeft });
              }
            }),
          { rootMargin: "-45% 0px -45% 0px" }
        );
        el.querySelectorAll("[data-step], [data-vstep]").forEach((li) => io.observe(li));
        return () => io.disconnect();
      });
      return () => mm.revert();
    },
    { scope: root }
  );

  return (
    <div ref={root} className="relative">
      <div data-pin className="flex flex-col justify-center py-24 md:h-[100svh] md:py-0">
        <Container>
          <div className="grid gap-8 md:grid-cols-[1.35fr_0.65fr] md:items-end md:gap-16">
            <div className="flex flex-col gap-6">
              <span data-cs="fade" className="text-[11px] uppercase tracking-[0.28em] text-cream/55 md:text-xs">
                {processIntro.eyebrow}
              </span>
              <h2 className="display text-[2.7rem] leading-[0.95] md:text-6xl lg:text-7xl">
                <span data-cs="lines" className="block">
                  {processIntro.title[0]}
                </span>
                <span data-cs="lines" data-cs-delay="0.1" className="block text-orange">
                  {processIntro.title[1]}
                </span>
              </h2>
            </div>
            <p data-cs="fade" className="max-w-sm text-[17px] leading-relaxed text-cream/60">
              {processIntro.body}
            </p>
          </div>

          {/* desktop: the travelling line */}
          <div className="relative mt-24 hidden md:block lg:mt-28">
            {/* the dotted trail, lit in orange behind Dot */}
            <div data-track aria-hidden className="relative">
              <div className="dot-trail text-cream/20" />
              <div data-trail-lit className="dot-trail absolute inset-0 text-orange" style={{ clipPath: pinned ? undefined : "inset(0 0 0 0)" }} />
              <TrailDot axis="x" step={pinned ? active : n - 1} />
            </div>
            <ol className="mt-12 grid grid-cols-5 gap-6">
              {processSteps.map((s, i) => {
                const on = !pinned || i <= active;
                const current = !pinned || i === active;
                return (
                  <li key={s.no} data-step data-index={i} className="relative flex flex-col gap-3">
                    {/* the step's stop on the trail */}
                    <span
                      aria-hidden
                      className={cn(
                        "absolute -top-[calc(3rem+6px)] left-0 h-[9px] w-[9px] -translate-x-1/2 rounded-full border transition-colors duration-500",
                        on ? "border-orange bg-orange" : "border-cream/30 bg-ink"
                      )}
                    />
                    <span className={cn("font-display text-sm tabular-nums transition-colors duration-500", on ? "text-orange" : "text-cream/55")}>{s.no}</span>
                    <h3
                      className={cn(
                        "display origin-left text-4xl leading-none transition-[transform,opacity] duration-700 ease-skayl-out lg:text-5xl xl:text-6xl",
                        current ? "opacity-100" : on ? "scale-95 opacity-45" : "scale-95 opacity-25"
                      )}
                    >
                      {s.name}
                    </h3>
                    <p
                      className={cn(
                        "max-w-[17rem] text-[15px] leading-relaxed text-cream/65 transition-opacity duration-700",
                        current ? "opacity-100" : "opacity-0"
                      )}
                    >
                      {s.body}
                    </p>
                  </li>
                );
              })}
            </ol>
          </div>

          {/* phones: vertical timeline */}
          <div data-vsteps className="relative mt-14 pl-8 md:hidden">
            <span aria-hidden className="dot-trail-v absolute bottom-2 left-0 top-2 -translate-x-1/2 text-cream/20" />
            <span data-vline aria-hidden className="dot-trail-v absolute bottom-2 left-0 top-2 -translate-x-1/2 text-orange" />
            <TrailDot axis="y" step={mStep} />
            <ol className="flex flex-col gap-10">
              {processSteps.map((s, i) => (
                <li key={s.no} data-vstep data-index={i} data-cs-focus className="relative flex flex-col gap-2">
                  <span
                    data-marker
                    aria-hidden
                    className="absolute -left-8 top-[0.55em] h-2.5 w-2.5 -translate-x-1/2 rounded-full border border-orange bg-ink transition-[background-color,transform] duration-500 [.cs-mobile-fx_.cs-focus_&]:scale-150 [.cs-mobile-fx_.cs-focus_&]:bg-orange"
                  />
                  <div className="flex items-baseline gap-4">
                    <span className="font-display text-sm tabular-nums text-orange">{s.no}</span>
                    <h3 className="display text-4xl leading-none transition-opacity duration-500 [.cs-mobile-fx_&]:opacity-35 [.cs-mobile-fx_.cs-focus_&]:!opacity-100">{s.name}</h3>
                  </div>
                  <p className="pl-9 text-[15px] leading-relaxed text-cream/60 transition-opacity duration-500 [.cs-mobile-fx_&]:opacity-40 [.cs-mobile-fx_.cs-focus_&]:!opacity-100">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </Container>
      </div>
    </div>
  );
}
