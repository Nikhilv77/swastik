import type Lenis from 'lenis';

// CSS overflow locks native scrolling, but an in-flight Lenis animation also
// needs to stop. Observe the actual open state, including native Escape closes.
export function bindScrollLock(lenis: Lenis) {
  let locked = false;
  const sync = () => {
    const next = Boolean(document.querySelector('dialog[open], [data-mobile-menu][open]'));
    if (next === locked) return;
    locked = next;
    if (locked) lenis.stop();
    else lenis.start();
  };
  const observer = new MutationObserver(sync);
  document.querySelectorAll('dialog, [data-mobile-menu]').forEach(element => {
    observer.observe(element, { attributes: true, attributeFilter: ['open'] });
  });
  sync();
  return () => observer.disconnect();
}
