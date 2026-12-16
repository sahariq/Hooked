import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

/** New page: start at the top. A link with #section (e.g. /about#shipping): scroll to that section. */
export default function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
      return undefined;
    }
    // wait a moment for the page to render before looking for the section
    const t = setTimeout(() => {
      document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
    return () => clearTimeout(t);
  }, [pathname, hash]);
  return null;
}
