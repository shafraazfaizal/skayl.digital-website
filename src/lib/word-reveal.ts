/**
 * The SKAYL headline reveal. Each word rises from beneath its line's mask:
 * a quick, confident lift and a long, soft settle (expo-out), one word after
 * another in reading order, flowing straight on from one line to the next.
 * Matched frame-by-frame to the reference; one place to tune it site-wide.
 */
export const WORD_REVEAL = {
  duration: 1,
  ease: "expo.out",
  stagger: 0.06,
  /** how far below its resting place a word starts, in em (fully hidden) */
  from: 1.3,
  /**
   * Once a word has landed its transform is removed, so the text drops back
   * to normal rendering. A word left on its own GPU layer renders thinner in
   * Chrome/Safari, which is what made the headlines look less bold.
   */
  clearProps: "transform",
};

/** Start offset for a word: just under its line mask, whatever its font size. */
export const wordStartY = (_: number, target: Element) =>
  WORD_REVEAL.from * parseFloat(getComputedStyle(target).fontSize || "16");
