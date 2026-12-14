/**
 * Dot — every tuning value in one place. Change numbers here, not in the logic.
 * Distances inside Dot are in SVG units of the art they belong to.
 */
export const DOT = {
  /** Phase 1 — the sleeping full stop at the end of headlines */
  stop: {
    /** how far the eyes travel when he looks around (full-stop art: head r=50,
     *  so the master's ±10 / ±8 on an r=78 head scales to ±6.4 / ±5.1) */
    lookX: 6.4,
    lookY: 5.1,
    /** eye easing per frame (0–1): lower = lazier, smoother eyes */
    lookLerp: 0.15,
    /** pointer distance (px) at which the eyes reach full travel */
    lookReach: 320,
    /** how long he stays awake after the last hover, focus or scroll-by (ms) */
    awakeMs: 2000,
    /** eyes opening / slowly closing (s) */
    openDur: 0.18,
    closeDur: 0.5,
    /** touch: he wakes when he crosses this band in the middle of the screen */
    centreBand: "-42% 0px -42% 0px",
    /** happy hop on click / tap: height as a share of his own size (s for timings) */
    hopHeight: 0.9,
    squash: { x: 1.15, y: 0.85 },
    stretch: { x: 0.9, y: 1.12 },
    /** wink length (s) */
    winkDur: 0.16,
    /** invisible tap target around him (px) — the full stop itself is tiny */
    hitArea: 44,
    /** asleep he is exactly Bricolage's full stop, a slightly wide oval; awake
     *  he rounds up into his true circle (s) */
    roundDur: 0.22,
  },
  /** remembered on this device only: someone chose a calm page without Dot */
  hiddenKey: "skayl:dot-hidden",
} as const;
