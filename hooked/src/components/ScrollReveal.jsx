import { useEffect } from 'react';

/*
  Scroll animations for every storefront page, in one place.

  Blocks of content rise gently into place as they scroll into view. Items in a grid or list
  (product cards, review tags, the custom-order rounds...) arrive one after another with a
  slight tilt, like things being set down on a table. Section headings get a running stitch
  sewn underneath them (see .section-head h2::after in index.css).

  Pages don't need to opt in: anything that appears inside <main>, including content that
  loads later, is picked up automatically. Nothing animates for people who have asked their
  device for reduced motion, and if this script never runs, nothing is hidden.
*/

// Layout containers whose children should arrive one by one instead of moving as one block
const GROUPS = [
  '.prod-grid', '.cats', '.review-list', '.custom-rounds', '.co-rounds', '.ab-chain', '.ab-values-grid',
  '.shipping-grid', '.cart-items', '.ab-faq-list', '.order-list', '.address-list', '.ab-photos',
  '.hero-grid', '.custom-grid', '.maker-grid', '.co-layout', '.product-layout', '.co-head-grid',
  '.cart-layout', '.ab-faq-grid', '.favs-head', '.ab-contact-inner',
].join(',');
const ITEM_CLASS_FOR = (el) => (el.parentElement?.matches('.prod-grid, .cats, .review-list, .ab-photos, .shipping-grid') ? 'rv rv-item' : 'rv');

export default function ScrollReveal({ routeKey }) {
  useEffect(() => {
    const main = document.getElementById('main');
    if (!main || typeof IntersectionObserver === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    document.documentElement.classList.add('rv-on');

    const io = new IntersectionObserver((entries) => {
      // stagger whatever arrives together, in reading order
      const arriving = entries.filter((e) => e.isIntersecting).map((e) => e.target)
        .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
      arriving.forEach((el, i) => {
        const delay = Math.min(i * 70, 490);
        el.style.setProperty('--rv-delay', `${delay}ms`);
        el.classList.add('is-arriving', 'is-in');
        io.unobserve(el);
        // after the glide, drop the slow transition so the element's own hover effects feel normal again
        setTimeout(() => el.classList.remove('is-arriving'), delay + 900);
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

    // Tracked per run (not on the element), so a re-run after a route change - or React running
    // effects twice in development - re-attaches the observer to anything not yet revealed.
    const seen = new WeakSet();
    const mark = (el, cls = 'rv') => {
      if (seen.has(el) || el.closest('[data-no-reveal]')) return;
      seen.add(el);
      if (el.classList.contains('is-in')) return;
      cls.split(' ').forEach((c) => el.classList.add(c));
      io.observe(el);
    };

    // Walk down from each section's .wrap: containers in GROUPS hand the animation to their children
    const visit = (el) => {
      if (el.matches(GROUPS)) {
        Array.from(el.children).forEach(visit);
      } else {
        mark(el, ITEM_CLASS_FOR(el));
      }
    };
    const scan = () => {
      main.querySelectorAll(':scope section > .wrap, :scope > section > .wrap, :scope .section > .wrap').forEach((wrap) => {
        Array.from(wrap.children).forEach(visit);
      });
    };

    let frame = 0;
    const mo = new MutationObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(scan);
    });
    scan();
    mo.observe(main, { childList: true, subtree: true });

    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      io.disconnect();
    };
  }, [routeKey]);

  return null;
}
