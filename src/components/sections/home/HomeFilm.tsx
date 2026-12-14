"use client";

import { useEffect, useRef, useState } from "react";
import Container from "@/components/ui/Container";

// The SKAYL launch film. Plays muted when it scrolls into view and pauses when
// it leaves. 16:9 on tablets and desktops, 9:16 on phones — only the visible
// one is ever loaded (preload="none" + play on view). No music in the film.
// The first frame is used as the still until it plays (#t=0.1), and the
// label reads the real running time from the file itself.
const FILMS = {
  wide: { src: "/video/SKAYL-launch-film-FINAL-v2-16x9.mp4" },
  tall: { src: "/video/SKAYL-launch-film-FINAL-v2-9x16.mp4" },
};

export default function HomeFilm() {
  const wideRef = useRef<HTMLVideoElement>(null);
  const tallRef = useRef<HTMLVideoElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [seconds, setSeconds] = useState<number | null>(null);

  const active = () => {
    const wide = typeof window !== "undefined" && window.matchMedia("(min-width: 768px)").matches;
    return wide ? wideRef.current : tallRef.current;
  };

  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReduced(rm);
    // The running time comes from the file itself, read after hydration so
    // the server and browser always render the same first label.
    const videos = [wideRef.current, tallRef.current].filter((v): v is HTMLVideoElement => !!v);
    const readLength = (v: HTMLVideoElement) => {
      if (Number.isFinite(v.duration) && v.duration > 0) setSeconds(Math.round(v.duration));
    };
    const onMeta = (e: Event) => readLength(e.currentTarget as HTMLVideoElement);
    videos.forEach((v) => {
      if (v.readyState >= 1) readLength(v);
      v.addEventListener("loadedmetadata", onMeta);
    });
    const el = boxRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        const v = active();
        if (!v) return;
        if (entry.isIntersecting && !rm) {
          v.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
        } else if (!entry.isIntersecting) {
          v.pause();
          setPlaying(false);
        }
      },
      { threshold: 0.45 }
    );
    io.observe(el);
    return () => {
      io.disconnect();
      videos.forEach((v) => v.removeEventListener("loadedmetadata", onMeta));
    };
  }, []);

  const toggleSound = () => {
    const v = active();
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (v.paused) v.play().then(() => setPlaying(true)).catch(() => {});
  };

  const togglePlay = () => {
    const v = active();
    if (!v) return;
    if (v.paused) v.play().then(() => setPlaying(true)).catch(() => {});
    else {
      v.pause();
      setPlaying(false);
    }
  };

  const videoProps = {
    muted: true,
    loop: true,
    playsInline: true,
    preload: "metadata" as const,
    disablePictureInPicture: true,
    className: "absolute inset-0 h-full w-full object-cover",
  };

  return (
    <section className="py-16 md:py-24" aria-label="The SKAYL launch film">
      <Container>
        <div className="mb-8 flex items-end justify-between gap-6 md:mb-10">
          <span data-cs="fade" className="flex items-center gap-3 text-[11px] uppercase tracking-[0.28em] text-muted md:text-xs">
            {seconds ? `The studio in ${seconds} seconds` : "The launch film"}
          </span>
        </div>

        <div ref={boxRef} data-cs="clip" className="relative mx-auto max-w-[calc(82svh*9/16)] overflow-hidden rounded-[24px] bg-ink md:max-w-none md:rounded-[32px]">
          {/* phones: 9:16, never taller than the screen */}
          <div className="relative aspect-[9/16] w-full md:hidden">
            <video ref={tallRef} {...videoProps}>
              <source src={`${FILMS.tall.src}#t=0.1`} type="video/mp4" />
            </video>
          </div>
          {/* tablets and up: 16:9 */}
          <div className="relative hidden aspect-video w-full md:block">
            <video ref={wideRef} {...videoProps}>
              <source src={`${FILMS.wide.src}#t=0.1`} type="video/mp4" />
            </video>
          </div>

          <div className="absolute bottom-4 right-4 flex gap-2 md:bottom-6 md:right-6">
            <button
              type="button"
              onClick={togglePlay}
              aria-label={playing ? "Pause the film" : "Play the film"}
              className="rounded-full bg-cream/10 px-4 py-2.5 text-[11px] uppercase tracking-[0.2em] text-cream backdrop-blur-md transition-colors hover:bg-cream/20"
            >
              {playing ? "Pause" : reduced ? "Play film" : "Play"}
            </button>
            <button
              type="button"
              onClick={toggleSound}
              aria-label={muted ? "Turn sound on" : "Turn sound off"}
              className="rounded-full bg-cream/10 px-4 py-2.5 text-[11px] uppercase tracking-[0.2em] text-cream backdrop-blur-md transition-colors hover:bg-cream/20"
            >
              {muted ? "Sound on" : "Sound off"}
            </button>
          </div>
        </div>
      </Container>
    </section>
  );
}
