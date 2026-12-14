"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { gsap } from "gsap";
import { DOT } from "./dot.config";
import "./dot.css";
import { DotFigure } from "./parts";
import { bus, isHidden, prefersReducedMotion } from "./director";
import { contact } from "@/content/contact";

const K = DOT.corner;

/** Is the page behind this point dark? (so his outline can switch to cream) */
function darkBehind(x: number, y: number, self: Element) {
  for (const el of document.elementsFromPoint(x, y)) {
    if (self.contains(el)) continue;
    const bg = getComputedStyle(el).backgroundColor;
    const m = bg.match(/rgba?\(([^)]+)\)/);
    if (!m) continue;
    const [r, g, b, a = 1] = m[1].split(",").map(Number);
    if (a < 0.5) continue;
    return 0.2126 * r + 0.7152 * g + 0.0722 * b < 110;
  }
  return false;
}

/**
 * Dot in the corner. Once you've had a look around, he walks up into the
 * bottom-right corner, waves, and asks if you've got a project in mind. Tap
 * him (or the bubble) for two ways to get going: the contact page, or a
 * message straight to the studio's phone. He steps aside when the footer
 * (and its own Dot) comes into view, stays off the contact page, and can be
 * closed for the rest of the visit. Hidden with "Hide Dot".
 */
export default function CornerDot() {
  const path = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false); // allowed on this page, not closed
  const [shown, setShown] = useState(false); // has arrived
  const [open, setOpen] = useState(false);
  const [dark, setDark] = useState(false);
  const [atFooter, setAtFooter] = useState(false);
  const [phone, setPhone] = useState(false);
  const firstLink = useRef<HTMLAnchorElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  // allowed here? (not hidden, not closed this visit, not a skipped page)
  useEffect(() => {
    const check = () => {
      let closed = false;
      try {
        closed = sessionStorage.getItem(K.sessionKey) === "1";
      } catch {}
      setReady(!isHidden() && !closed && !(K.skip as readonly string[]).includes(path));
    };
    check();
    setPhone(window.matchMedia("(max-width: 767px)").matches);
    const off = bus.on("dot:hidden", check);
    return () => {
      off();
    };
  }, [path]);

  // he arrives after a scroll or a little while
  useEffect(() => {
    if (!ready || shown) return;
    const arrive = () => setShown(true);
    const onScroll = () => window.scrollY > window.innerHeight * K.afterScroll && arrive();
    const t = window.setTimeout(arrive, K.afterMs);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      clearTimeout(t);
      window.removeEventListener("scroll", onScroll);
    };
  }, [ready, shown]);

  // step aside while the footer (and its Dot) is on screen
  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;
    const io = new IntersectionObserver(([e]) => setAtFooter(e.isIntersecting), { rootMargin: "0px 0px -10% 0px" });
    io.observe(footer);
    return () => io.disconnect();
  }, [path]);

  // outline colour: ink on light pages, cream over dark sections
  useEffect(() => {
    if (!shown) return;
    let raf = 0;
    const check = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.querySelector(".dot-corner-fig")?.getBoundingClientRect();
      if (r) setDark(darkBehind(r.left + r.width / 2, r.top + r.height * 0.6, el));
    };
    const onScroll = () => (raf ||= requestAnimationFrame(check));
    window.addEventListener("scroll", onScroll, { passive: true });
    check();
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [shown]);

  // dot.arrive() — up from the bottom edge, a wave, then the bubble
  useEffect(() => {
    const el = ref.current;
    if (!shown || !el) return;
    const fig = el.querySelector(".dot-corner-fig")!;
    const bubble = el.querySelector(".dot-corner-bubble")!;
    const svg = fig.querySelector("svg")!;
    const q = (p: string) => svg.querySelector(`[data-part="${p}"]`)!;
    if (prefersReducedMotion()) {
      gsap.set([fig, bubble], { autoAlpha: 1 });
      return;
    }
    const waveArm = q("wave-arm");
    const armR = [q("arm-r"), q("hand-r")];
    const tl = gsap.timeline({ delay: 0.2 });
    tl.fromTo(fig, { autoAlpha: 1, yPercent: 110 }, { yPercent: 0, duration: 0.5, ease: "back.out(1.4)" })
      .set(armR, { opacity: 0 })
      .set(waveArm, { opacity: 1, rotation: 156, svgOrigin: "216 150" })
      .to(waveArm, { rotation: 0, duration: 0.22, ease: "back.out(1.6)" });
    DOT.returning.swings.forEach((deg) => tl.to(waveArm, { rotation: deg, duration: DOT.returning.swing, ease: "sine.inOut" }));
    tl.to(waveArm, { rotation: 156, duration: 0.18, ease: "power2.in" })
      .set(waveArm, { opacity: 0 })
      .set(armR, { opacity: 1 })
      .fromTo(bubble, { autoAlpha: 0, scale: 0.6, y: 10 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.35, ease: "back.out(2)" }, 0.6);
    // and a slow blink every so often
    const eyes = q("eyes");
    const blink = gsap.timeline({ repeat: -1, repeatDelay: 4.5, delay: 3 }).to(eyes, { scaleY: 0.1, svgOrigin: "150 104", duration: 0.06, yoyo: true, repeat: 1 });
    return () => {
      tl.kill();
      blink.kill();
    };
  }, [shown]);

  // keyboard: Escape closes the options; focus moves into them when they open
  useEffect(() => {
    if (!open) return;
    firstLink.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        opener.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (!ready || !shown) return null;
  const h = phone ? K.heightPhone : K.height;
  const w = (h * 330) / 550;
  const close = () => {
    try {
      sessionStorage.setItem(K.sessionKey, "1");
    } catch {}
    setReady(false);
  };

  return (
    <div
      ref={ref}
      className={`dot-corner${atFooter ? " is-away" : ""}`}
      style={{ color: dark ? "#F5F0E1" : "#0F0505" }}
    >
      <div className="dot-corner-bubble" id="dot-corner-panel" style={{ marginBottom: h * 0.55 }}>
        {open ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-start justify-between gap-4">
              <p className="display text-lg leading-tight text-ink">{K.title}</p>
              <button type="button" onClick={close} aria-label="Close and hide for this visit" className="-mr-1 -mt-1 rounded-full px-2 text-lg leading-none text-ink/50 hover:text-ink">
                ×
              </button>
            </div>
            <Link ref={firstLink} href="/contact" onClick={() => setOpen(false)} className="dot-corner-option bg-ink text-cream">
              Start a project <span aria-hidden>→</span>
            </Link>
            <a href={contact.directMessage.href} target="_blank" rel="noopener noreferrer" className="dot-corner-option border border-ink/15 text-ink">
              {contact.directMessage.label} <span aria-hidden>↗</span>
            </a>
          </div>
        ) : (
          <button ref={opener} type="button" onClick={() => setOpen(true)} aria-expanded={false} aria-controls="dot-corner-panel" className="text-left text-[15px] leading-snug text-ink">
            {phone ? K.askShort : K.ask}
          </button>
        )}
      </div>
      <button
        type="button"
        className="dot-corner-fig"
        style={{ width: w, height: h }}
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? "Close the options" : "Got a project in mind? Talk to SKAYL"}
        aria-expanded={open}
      >
        <DotFigure greet />
      </button>
    </div>
  );
}
