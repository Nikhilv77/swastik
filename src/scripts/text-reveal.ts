if ('IntersectionObserver' in window && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;

      const copy = entry.target as HTMLElement;
      copy.dataset.textReveal = 'visible';
      observer.unobserve(copy);
    }
  }, { rootMargin: '0px 0px -6% 0px' });

  document.querySelectorAll<HTMLElement>('[data-section] > :is(.section-copy, .values-list)').forEach((copy) => {
    copy.dataset.textReveal = 'waiting';
    observer.observe(copy);
  });
}
