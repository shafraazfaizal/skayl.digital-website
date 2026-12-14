/**
 * Bricolage Grotesque's full stop, measured from the font itself so the
 * sleeping Dot sits exactly where the real "." is drawn and matches its size.
 * Values are in em: [weight, optical size, ink left, ink width, ink height,
 * ink bottom (relative to the baseline; negative = just below it)].
 * The headline weight and size pick a point in this table (interpolated).
 */
const ROWS: [number, number, number, number, number, number][] = [
  [400, 28, 0.0225, 0.1285, 0.1155, -0.0115], [400, 40, 0.021, 0.128, 0.115, -0.0115],
  [400, 60, 0.0195, 0.126, 0.1135, -0.0115], [400, 96, 0.016, 0.1235, 0.1115, -0.0115],
  [500, 28, 0.022, 0.1485, 0.132, -0.012], [500, 40, 0.021, 0.148, 0.1315, -0.012],
  [500, 60, 0.02, 0.1465, 0.1305, -0.012], [500, 96, 0.017, 0.144, 0.129, -0.012],
  [600, 28, 0.022, 0.168, 0.1485, -0.0125], [600, 40, 0.021, 0.168, 0.1475, -0.012],
  [600, 60, 0.0205, 0.1665, 0.147, -0.012], [600, 96, 0.018, 0.1645, 0.146, -0.012],
  [700, 28, 0.0215, 0.188, 0.1645, -0.0125], [700, 40, 0.021, 0.1875, 0.165, -0.013],
  [700, 60, 0.0205, 0.187, 0.164, -0.0125], [700, 96, 0.019, 0.1855, 0.1635, -0.0125],
  [800, 28, 0.0215, 0.2075, 0.181, -0.013], [800, 40, 0.021, 0.208, 0.181, -0.013],
  [800, 60, 0.021, 0.207, 0.181, -0.013], [800, 96, 0.02, 0.206, 0.181, -0.013],
];
const WEIGHTS = [400, 500, 600, 700, 800];
const SIZES = [28, 40, 60, 96];

const row = (w: number, o: number) => ROWS.find((r) => r[0] === w && r[1] === o)!;
const bracket = (list: number[], v: number) => {
  const x = Math.min(list[list.length - 1], Math.max(list[0], v));
  let i = 0;
  while (i < list.length - 2 && x > list[i + 1]) i++;
  const a = list[i];
  const b = list[i + 1];
  return [a, b, (x - a) / (b - a)] as const;
};

/** Ink box of the full stop (in em) for a weight and a font size in px. */
export function fullStopInk(weight: number, fontPx: number) {
  const [w0, w1, tw] = bracket(WEIGHTS, weight);
  const [o0, o1, to] = bracket(SIZES, Math.min(96, Math.max(12, fontPx))); // optical size follows px size
  const mix = (k: number) => {
    const a = row(w0, o0)[k] * (1 - to) + row(w0, o1)[k] * to;
    const b = row(w1, o0)[k] * (1 - to) + row(w1, o1)[k] * to;
    return a * (1 - tw) + b * tw;
  };
  return { left: mix(2), width: mix(3), height: mix(4), bottom: mix(5) };
}
