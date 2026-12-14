/**
 * Dot's master art (dot.svg / dot-wave.svg), unchanged: same paths, same
 * stroke width 9, same round caps. The master's ids become data-part names
 * so several Dots can share a page. Outline, limbs and hands use currentColor.
 */
export const VIEWBOX = "-10 -20 330 550";
/** where things are in the master art (SVG units) */
export const ART = {
  head: { cx: 150, cy: 110, r: 78, outer: 82.5 },
  eyes: { cx: 150, cy: 104 },
  hips: 184,
  shoulders: 150,
  feet: 507, // bottom of the feet, stroke included
};

export function DotFigure({
  wave = false,
  greet = false,
  className = "",
  children,
}: {
  wave?: boolean;
  /** also carry the waving arm (dot-wave.svg's arm, hand and wave lines), hidden, ready to swing up */
  greet?: boolean;
  className?: string;
  /** accessories, drawn inside his SVG (see props.tsx) */
  children?: React.ReactNode;
}) {
  return (
    <svg className={className} viewBox={VIEWBOX} aria-hidden="true" focusable="false" overflow="visible">
      <g data-part="legs" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
        <path data-part="leg-l" d="M132 184 C128 300 122 400 118 492 q-1 10 12 10" />
        <path data-part="leg-r" d="M168 184 C173 300 180 400 184 492 q1 10 14 8" />
      </g>
      <g data-part="arms" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round">
        <path data-part="arm-l" d="M84 150 C66 200 60 250 66 300" />
        <path data-part="arm-r" d={wave ? "M216 150 C244 120 256 80 250 38" : "M216 150 C234 200 240 250 234 300"} />
      </g>
      <g data-part="dot-head">
        <circle data-part="head" cx="150" cy="110" r="78" fill="#E64A19" stroke="currentColor" strokeWidth="9" />
        <g data-part="eyes" fill="#0F0505">
          <circle data-part="eye-l" cx="128" cy="104" r="7" />
          <circle data-part="eye-r" cx="172" cy="104" r="7" />
        </g>
      </g>
      <g data-part="hands" fill="currentColor">
        <circle data-part="hand-l" cx="66" cy="304" r="10" />
        <circle data-part="hand-r" cx={wave ? 250 : 234} cy={wave ? 32 : 304} r="10" />
      </g>
      {greet && (
        <g data-part="wave-arm" opacity="0">
          <path d="M216 150 C244 120 256 80 250 38" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="250" cy="32" r="10" fill="currentColor" />
          <g data-part="wave-lines" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
            <path d="M274 30 q10 12 0 26" />
            <path d="M290 20 q15 20 0 44" />
          </g>
        </g>
      )}
      {children}
      {wave && (
        <g data-part="wave-lines" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
          <path d="M274 30 q10 12 0 26" />
          <path d="M290 20 q15 20 0 44" />
        </g>
      )}
    </svg>
  );
}
