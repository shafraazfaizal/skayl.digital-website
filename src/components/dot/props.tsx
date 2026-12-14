/**
 * Dot's accessories — drawn in his own line style: outlines in currentColor
 * at stroke width 9 with round caps, orange (#E64A19) the only fill.
 * Coordinates are in the master art's space; each sits in his right hand,
 * which is at (234, 304).
 */
const line = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 9,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};
const solid = { ...line, fill: "#E64A19" };

/** Discover — a pencil, ready to take notes */
export const Pencil = () => (
  <g transform="translate(234 304) rotate(24)">
    <rect x="-15" y="-120" width="30" height="128" rx="6" {...solid} />
    <path d="M-15 -120 L0 -158 L15 -120" {...line} />
    <circle cx="0" cy="-152" r="5" fill="currentColor" />
    <path d="M-15 -14 H15" {...line} />
  </g>
);

/** Design — a ruler with tick marks */
export const Ruler = () => (
  <g transform="translate(234 304) rotate(16)">
    <rect x="-18" y="-150" width="36" height="168" rx="5" {...solid} />
    {[-128, -104, -80, -56, -32].map((y, i) => (
      <path key={y} d={`M-18 ${y} H${i % 2 ? -4 : 2}`} {...line} strokeWidth={6} />
    ))}
  </g>
);

/** Build — an open laptop */
export const Laptop = () => (
  <g transform="translate(222 300)">
    <rect x="0" y="-92" width="124" height="84" rx="10" {...solid} />
    <path d="M-14 4 H138" {...line} />
    <path d="M40 -50 l-12 10 l12 10 M84 -50 l12 10 l-12 10" {...line} strokeWidth={6} stroke="#0F0505" />
  </g>
);

/** Launch — a small rocket */
export const Rocket = () => (
  <g transform="translate(234 300) rotate(20)">
    <path d="M0 -170 C30 -140 34 -90 26 -40 H-26 C-34 -90 -30 -140 0 -170 Z" {...solid} />
    <circle cx="0" cy="-108" r="12" {...line} strokeWidth={7} />
    <path d="M-26 -60 L-46 -26 L-24 -36 M26 -60 L46 -26 L24 -36" {...line} />
    <path d="M-10 -26 L0 0 L10 -26" {...line} strokeWidth={7} />
  </g>
);

/** Grow — a sprout in a pot */
export const Sprout = () => (
  <g transform="translate(234 300)">
    <path d="M-30 -60 H54 L44 0 H-20 Z" {...solid} />
    <path d="M12 -60 V-130" {...line} />
    <path d="M12 -104 C-20 -110 -34 -140 -30 -160 C-2 -156 12 -134 12 -104 Z" {...solid} />
    <path d="M12 -118 C40 -124 58 -150 56 -170 C26 -166 12 -146 12 -118 Z" {...solid} />
  </g>
);

export const STEP_PROPS = [Pencil, Ruler, Laptop, Rocket, Sprout];

/* ——— Phase 5: one prop per project, for the case-study cards ——— */

/** Shajara Tea — a glass of tea, still steaming */
export const TeaGlass = () => (
  <g>
    <path d="M216 214 L224 300 H264 L272 214 Z" fill="#E64A19" stroke="none" />
    <path d="M210 196 L222 304 H266 L278 196" {...line} />
    <path d="M232 180 q-10 -14 0 -28 q10 -14 0 -28 M256 182 q-10 -14 0 -28" {...line} strokeWidth={6} />
  </g>
);

/** Framed Splendor — a small round LED mirror with its glowing rim */
export const LedMirror = () => (
  <g>
    <circle cx="252" cy="232" r="64" fill="none" stroke="#E64A19" strokeWidth="22" opacity="0.28" />
    <circle cx="252" cy="232" r="60" fill="none" stroke="#E64A19" strokeWidth="9" />
    <circle cx="252" cy="232" r="48" {...line} />
    <path d="M226 210 l20 -20 M234 226 l30 -30" {...line} strokeWidth={6} opacity="0.55" />
  </g>
);

/** JMA UK — a megaphone, for a charity with a lot to say */
export const Megaphone = () => (
  <g transform="translate(234 300) rotate(-32)">
    <path d="M-6 -10 V-44 L82 -78 V24 Z" {...solid} />
    <path d="M-6 -10 L-6 12 L14 12 L14 -4" {...line} />
    <path d="M98 -52 q14 22 0 44 M114 -64 q24 34 0 68" {...line} strokeWidth={6} />
  </g>
);

/** AutoVive — a spray bottle in one hand, a cloth over the other arm */
export const SprayKit = () => (
  <g>
    <rect x="218" y="226" width="40" height="80" rx="8" {...solid} />
    <path d="M228 226 V204 H248 V226 M232 204 V188 H264 l10 8 M248 196 l-6 18" {...line} />
    <circle cx="288" cy="184" r="4" fill="currentColor" />
    <circle cx="300" cy="196" r="4" fill="currentColor" />
    <circle cx="298" cy="172" r="4" fill="currentColor" />
    <path d="M50 232 H84 L80 290 L72 280 L64 292 L56 280 L50 288 Z" {...solid} />
  </g>
);

export const PROJECT_PROPS: Record<string, () => React.JSX.Element> = {
  "shajara-tea": TeaGlass,
  "framed-splendor": LedMirror,
  "jma-uk": Megaphone,
  autovive: SprayKit,
};

/** 404 — a little map, held up while he looks around */
export const Map = () => (
  <g transform="translate(234 304) rotate(-8)">
    <path d="M-10 -112 L26 -126 L62 -112 L98 -126 V-30 L62 -16 L26 -30 L-10 -16 Z" {...solid} />
    <path d="M26 -126 V-30 M62 -112 V-16" {...line} strokeWidth={6} />
    <path d="M4 -46 q14 -30 34 -20 q20 10 36 -30" {...line} strokeWidth={5} strokeDasharray="1 11" />
    <path d="M70 -104 l12 12 M82 -104 l-12 12" {...line} strokeWidth={6} />
  </g>
);
