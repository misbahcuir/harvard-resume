/**
 * Scroll reveal for page sections: a short, small rise that starts before the block reaches the
 * screen (160 px early). Opacity is never animated, so content is always visible, even if the
 * browser throttles animation frames (background tabs, battery saver, automated testers).
 */
export const ease = [0.22, 1, 0.36, 1] as const;

export const reveal = (delay = 0) => ({
  initial: { y: 12 },
  whileInView: { y: 0 },
  viewport: { once: true, amount: 0, margin: "0px 0px 160px 0px" },
  transition: { delay: Math.min(delay, 0.1), duration: 0.2, ease },
});
