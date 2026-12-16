import { useEffect, useRef } from 'react';

/*
  A heading whose lines lift up into place one after another (inspired by careers.ccript.com).

    <Lift as="h1" lines={['Something made', 'just for you.']} />

  - The last line is drawn in deep pink when there's more than one (accent={false} to turn off).
  - trigger="load" (default) plays straight away; trigger="inview" waits until it scrolls into view.
  - Screen readers get the whole sentence once, via aria-label.
  - With reduced motion, the heading is simply there.
*/
export default function Lift({ as: Tag = 'h2', lines, accent = true, trigger = 'load', delay = 0, className = '', ...props }) {
  const ref = useRef(null);
  const list = Array.isArray(lines) ? lines : [lines];

  useEffect(() => {
    const el = ref.current;
    if (!el || trigger !== 'inview' || typeof IntersectionObserver === 'undefined') return undefined;
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { el.classList.add('is-in'); io.disconnect(); }
    }, { rootMargin: '0px 0px -10% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, [trigger]);

  return (
    <Tag
      ref={ref}
      className={`lift${trigger === 'inview' ? ' lift-inview' : ''} ${className}`}
      aria-label={list.join(' ')}
      style={{ '--lift-delay': `${delay}ms` }}
      {...props}
    >
      {list.map((line, i) => (
        <span key={i} aria-hidden="true" className={`lift-line${accent && list.length > 1 && i === list.length - 1 ? ' is-accent' : ''}`}>
          <span style={{ animationDelay: `calc(var(--lift-delay) + ${150 + i * 220}ms)` }}>{line}</span>
        </span>
      ))}
    </Tag>
  );
}
