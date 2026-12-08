/**
 * Hero headline: Google Sans light, with a bold crimson second line.
 * Rendered visible from the first paint (no fade-in): it is the page's Largest Contentful Paint.
 */
export function HeroCopy() {
  return (
    <>
      <h1 className="font-sans text-[2.6rem] leading-[1.06] tracking-[-0.035em] text-ink sm:text-[3.5rem] xl:text-[3.9rem]">
        <span className="block font-light">Your story,</span>
        <span className="block font-semibold text-crimson">set in the Harvard&nbsp;style.</span>
      </h1>
      <p className="mx-auto mt-6 max-w-lg text-base leading-relaxed text-ink-soft sm:text-lg lg:mx-0">
        Five templates modeled on Harvard career-office examples. Type your details once, watch the page set itself, and download a PDF
        or Word file.
      </p>
    </>
  );
}
