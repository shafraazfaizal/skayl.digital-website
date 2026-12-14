import "@/components/dot/dot.css";

/**
 * Phase 8 — while a page is on its way: three Dot faces bouncing in turn,
 * like a typing indicator. It only fades in after 300ms, so quick page
 * changes never flash it. Pure CSS: no JavaScript to load first.
 * Art: dot-face.svg, unchanged.
 */
const Face = () => (
  <svg viewBox="63 23 174 174" aria-hidden="true" focusable="false">
    <circle cx="150" cy="110" r="78" fill="#E64A19" stroke="currentColor" strokeWidth="9" />
    <g fill="#0F0505">
      <circle cx="128" cy="104" r="7" />
      <circle cx="172" cy="104" r="7" />
    </g>
  </svg>
);

export default function Loading() {
  return (
    <div className="dot-loader" role="status" aria-label="Loading">
      <Face />
      <Face />
      <Face />
    </div>
  );
}
