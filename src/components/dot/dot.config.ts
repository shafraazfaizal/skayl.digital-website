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
  /** Phase 2 — the hero entrance (home page) */
  hero: {
    /** after the page loads, wait for "with you" to land before he drops (s) */
    startDelay: 0.9,
    /** while falling and landing his head is this many times the full stop */
    landScale: 3,
    /** he lands a little right of the full stop, then tucks into it (× full-stop width) */
    landOffset: 1.3,
    fall: 0.45,
    tuck: 0.3,
    /** awake in the hero, his eyes follow the pointer anywhere on the page:
     *  distance (px) at which they reach full travel */
    lookReach: 600,
    /** touch: a tap anywhere holds his gaze for this long (ms) */
    tapHoldMs: 2500,
    /** remembered for this browser tab: the entrance plays once per visit */
    sessionKey: "skayl:dot-entrance",
  },
  /** Phase 3 — the returning-visitor greeting. Stored on this device only:
   *  a "been here before" flag and a visit count — nothing else, nothing sent. */
  returning: {
    seenKey: "skayl:dot-seen",
    countKey: "skayl:dot-visits",
    /** which visit this browser tab is (so a reload doesn't count again) */
    sessionKey: "skayl:dot-visit",
    /** arm up (s), then the wave: rotations (deg) swung through in turn */
    armUp: 0.22,
    swings: [-24, 14, -24, 14, -18, 0],
    swing: 0.13,
    /** happy squint: how far the eyes close (1 = open) */
    squint: 0.35,
    /** show the small "Welcome back." line under the hero */
    welcomeLine: true,
  },
  /** Phase 4 — walking the "How we work" trail */
  trail: {
    /** his height on desktop / phones (px) */
    heightDesktop: 92,
    heightPhone: 58,
    /** scroll time spent standing at each step, relative to walking between steps (1) */
    hold: 0.7,
    /** walk cycle: px per stride (at desktop size), leg and arm swing (deg), body bob (SVG units) */
    stride: 46,
    legSwing: 22,
    armSwing: 14,
    bob: 8,
    /** how quickly he starts and stops striding (0–1 per frame) */
    stepEase: 0.18,
    /** while walking his eyes look ahead (SVG units) */
    lookAhead: 7,
  },
  /** Phase 5 — peeking over the project cards */
  card: {
    /** his full height (px); only his top part ever shows above the card */
    height: 128,
    /** how much of the figure shows when he's popped up (head, arms, prop) */
    shown: 0.62,
    /** at rest, just the top of his head peeks over the edge (share of head) */
    peek: 0.3,
    pop: 0.45,
    duck: 0.3,
    /** phones: how long he stays up after the card passes mid-screen (ms) */
    touchUpMs: 2500,
  },
  /** Phase 6 — the contact form */
  form: {
    /** his full height (px) when he jumps out to celebrate */
    height: 170,
    heightPhone: 128,
    /** peeking: the line across his face (SVG units) that sits on the form's edge */
    peekLine: 150,
    /** eye travel (SVG units) and how quickly they follow the caret (0–1) */
    lookX: 10,
    lookY: 8,
    lookLerp: 0.2,
    /** a validation error: head tilt (deg) and how long the "?" shows (s) */
    tilt: -14,
    puzzled: 1,
    /** a successful send: confetti dots, and how long the celebration lasts (s) */
    confetti: 16,
    celebrate: 1.2,
  },
  /** Phase 7 — moments of delight */
  delight: {
    /** dizzy: this many taps on the hero Dot within this time (ms)… */
    dizzyTaps: 5,
    dizzyWindow: 2000,
    /** …and he's dizzy for this long (s) before shaking it off */
    dizzyFor: 2,
    /** sleepy: no pointer, scroll, key or touch for this long (ms) */
    sleepAfter: 45000,
    /** idle blinks: a random gap between these (ms); slower at night */
    blinkEvery: [3000, 7000],
    blinkEveryNight: [6000, 10000],
    /** night is between these hours, local time */
    nightFrom: 21,
    nightTo: 5,
    /** at night, the chance an idle moment is a yawn instead of a blink */
    yawnChance: 0.3,
    /** type this anywhere (not in a field) to wake every full stop on screen */
    secretWord: "dot",
    /** the footer Dot */
    footerHeight: 84,
    footerHeightPhone: 68,
    /** legs swinging (deg) and how long one swing takes (s) */
    legSwing: 9,
    swingDur: 1.6,
    /** wait at least this long between footer waves (ms) */
    waveEvery: 8000,
  },
  /** The corner Dot: standing in the bottom-right corner with a speech bubble */
  corner: {
    height: 92,
    heightPhone: 70,
    /** he arrives once you've scrolled this much of a screen, or after this long (ms) */
    afterScroll: 0.6,
    afterMs: 12000,
    /** the bubble's words — closed, and once opened */
    ask: "Got a project in mind?",
    askShort: "Project in mind?",
    title: "Let’s get it sorted.",
    /** remembered for this visit when someone closes him */
    sessionKey: "skayl:dot-corner-closed",
    /** pages where he stays away (the contact page already has its own Dot) */
    skip: ["/contact"],
  },
  /** Phase 8 — the 404 page */
  lost: {
    height: 240,
    heightPhone: 170,
    /** his eyes search left and right: travel (SVG units) and one look (s) */
    search: 9,
    lookDur: 0.5,
  },
  /** remembered on this device only: someone chose a calm page without Dot */
  hiddenKey: "skayl:dot-hidden",
} as const;
