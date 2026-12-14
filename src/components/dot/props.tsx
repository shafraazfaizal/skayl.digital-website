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
