import { useEffect, useRef } from 'react';

/*
  "Colour flood": as a section scrolls into view, its background grows out of a circle at the
  bottom until it fills the whole section. Sets --flood (0 -> 1) on the element; the CSS turns
  that into a clip-path. Shown fully, with no movement, for reduced motion.
*/
export default function useFlood() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      el.style.setProperty('--flood', '1');
      return undefined;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // starts as the section's top enters the bottom of the screen, full by the time it's 25% from the top
      const p = Math.min(1, Math.max(0, (vh - r.top) / (vh * 0.75)));
      el.style.setProperty('--flood', p.toFixed(3));
      el.classList.toggle('is-flooded', p > 0.72);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return ref;
}
