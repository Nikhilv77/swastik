import '../styles/photo-reveal.css';

if ('IntersectionObserver' in window && matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const visibleFraction = 0.15;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const image = entry.target as HTMLImageElement;
      // Reset only after a full exit so reversing direction near the edge doesn't flicker.
      if (!entry.isIntersecting || !entry.boundingClientRect.height) {
        image.classList.remove('photo-enter');
        image.classList.add('photo-wait');
      } else if (entry.intersectionRatio >= visibleFraction) {
        image.classList.remove('photo-wait');
        image.classList.add('photo-enter');
      }
    }
  }, { threshold: [0, visibleFraction] });

  document.querySelectorAll<HTMLImageElement>('main img').forEach(image => {
    // These layers already follow scroll position or slide changes via GSAP.
    if (image.closest('.rd-hero-stage, .rd-backdrop, .rd-projects-slide, .challenge-track, [data-phase-plate], dialog')) return;
    const ready = () => image.classList.add('photo-loaded');
    if (image.complete) ready();
    else image.addEventListener('load', ready, { once: true });
    observer.observe(image);
  });
}
