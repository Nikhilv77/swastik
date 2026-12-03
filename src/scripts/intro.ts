const root = document.documentElement;
const intro = document.querySelector<HTMLElement>('[data-brand-intro]');

if (intro && root.dataset.intro === 'pending') {
  const previousFocus = document.activeElement;
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const backgrounds = [...document.body.children].filter((element): element is HTMLElement => element instanceof HTMLElement && element !== intro && element.tagName !== 'SCRIPT');
  const originalInert = backgrounds.map((element) => element.inert);
  let finished = false;
  let writingTimer = 0;
  let exitTimer = 0;

  const cleanup = () => {
    delete root.dataset.intro;
    backgrounds.forEach((element, index) => { element.inert = originalInert[index] ?? false; });
    window.clearTimeout(writingTimer);
    window.clearTimeout(exitTimer);
    document.removeEventListener('keydown', onKey);
    window.removeEventListener('swastik:intro-timeout', immediateFinish);
    window.removeEventListener('pageshow', onPageShow);
    motion.removeEventListener('change', onMotionChange);
    if (intro.contains(document.activeElement) && previousFocus instanceof HTMLElement && previousFocus !== document.body) previousFocus.focus({ preventScroll: true });
    intro.remove();
  };
  const finish = (immediate = false) => {
    if (finished) { if (immediate) cleanup(); return; }
    finished = true;
    window.clearTimeout(writingTimer);
    if (immediate || motion.matches) { cleanup(); return; }
    root.dataset.intro = 'leaving';
    exitTimer = window.setTimeout(cleanup, 470);
  };
  const immediateFinish = () => finish(true);
  const onMotionChange = () => { if (motion.matches) finish(true); };
  const onPageShow = (event: PageTransitionEvent) => { if (event.persisted) finish(true); };
  const onKey = (event: KeyboardEvent) => {
    if (event.key === 'Escape') { event.preventDefault(); finish(); }
  };

  window.addEventListener('swastik:intro-timeout', immediateFinish);
  window.addEventListener('pageshow', onPageShow);
  motion.addEventListener('change', onMotionChange);
  document.addEventListener('keydown', onKey);
  if (motion.matches) {
    finish(true);
  } else {
    backgrounds.forEach((element) => { element.inert = true; });
    intro.focus({ preventScroll: true });
    root.dataset.intro = 'writing';
    writingTimer = window.setTimeout(() => finish(), 2750);
  }
} else {
  intro?.remove();
}
