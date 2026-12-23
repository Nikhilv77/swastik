import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import SplitType from 'split-type';
import type Swiper from 'swiper';
import { bindScrollLock } from './smooth-scroll-lock';
import 'swiper/css';
import 'swiper/css/effect-fade';

gsap.registerPlugin(ScrollTrigger);

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(pointer: fine)').matches;
const isMobile = () => window.innerWidth <= 760;
let heroEntrancePlayed = false;

/* --------------------------------------------------------------------------
   1. Selected Projects Showcase (Subtle Automatic Swiper EffectFade)
   -------------------------------------------------------------------------- */
const swiperEl = document.querySelector<HTMLElement>('[data-projects-swiper]');

const showcase = document.querySelector<HTMLElement>('.rd-showcase');
let swiper: Swiper | undefined;
if (swiperEl && showcase) {
  const preload = new IntersectionObserver(async entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    preload.disconnect();
    const { createShowcase } = await import('./home-showcase');
    swiper = createShowcase(swiperEl);
    syncSlideshow();
  }, { rootMargin: '650px 0px' });
  preload.observe(showcase);
}

/* --------------------------------------------------------------------------
   2. Natural Twilight Sky & Background Shooting Star Pathway (Behind Villa)
   -------------------------------------------------------------------------- */
function initNaturalStarSky() {
  const canvas = document.querySelector<HTMLCanvasElement>('[data-hero-canvas]');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let width = 0;
  let height = 0;
  let rafId = 0;
  let visible = true;

  type AmbientStar = {
    x: number;
    y: number;
    radius: number;
    baseAlpha: number;
    twinkleSpeed: number;
    phase: number;
    tint: string;
  };

  type NaturalMeteor = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    gravity: number;
    life: number;
    maxLife: number;
    trail: Array<{ x: number; y: number }>;
  };

  const skyTints = ['255, 250, 240', '224, 234, 248', '246, 224, 198'];
  const ambientStars: AmbientStar[] = [];
  let meteor: NaturalMeteor | null = null;
  let nextMeteorIn = 1.4;

  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.max(1, Math.floor(width * dpr));
    canvas.height = Math.max(1, Math.floor(height * dpr));
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };

  const seedStars = () => {
    ambientStars.length = 0;
    const count = Math.min(48, Math.max(24, Math.round(width / 30)));
    for (let i = 0; i < count; i++) {
      const yFrac = Math.pow(Math.random(), 1.15) * 0.36;
      ambientStars.push({
        x: Math.random() * width,
        y: height * (0.03 + yFrac),
        radius: 0.4 + Math.random() * 0.72,
        baseAlpha: 0.14 + Math.random() * 0.28,
        twinkleSpeed: 0.4 + Math.random() * 1.1,
        phase: Math.random() * Math.PI * 2,
        tint: skyTints[i % skyTints.length]!,
      });
    }
  };

  const spawnNaturalMeteor = () => {
    const mobile = window.innerWidth <= 760;
    const fromRight = Math.random() > 0.35;
    const speed = (mobile ? 260 : 390) + Math.random() * 120;
    const angle = fromRight
      ? Math.PI * (0.8 + Math.random() * 0.06)
      : Math.PI * (0.14 + Math.random() * 0.06);

    meteor = {
      x: width * (fromRight ? 0.55 + Math.random() * 0.35 : 0.1 + Math.random() * 0.35),
      y: height * (0.04 + Math.random() * 0.14),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      gravity: mobile ? 20 : 32,
      life: 0,
      maxLife: 1.05 + Math.random() * 0.35,
      trail: [],
    };
  };

  let lastTime = performance.now();
  let elapsed = 0;

  const render = (now: number) => {
    if (!visible) return;
    if (now - lastTime < 1000 / 30 - 1) {
      rafId = requestAnimationFrame(render);
      return;
    }
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
    lastTime = now;
    elapsed += dt;
    ctx.clearRect(0, 0, width, height);

    for (const s of ambientStars) {
      const twinkle = 0.55 + 0.45 * Math.sin(elapsed * s.twinkleSpeed + s.phase);
      const alpha = s.baseAlpha * twinkle;
      ctx.fillStyle = `rgba(${s.tint}, ${alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!meteor) {
      nextMeteorIn -= dt;
      if (nextMeteorIn <= 0) {
        spawnNaturalMeteor();
        nextMeteorIn = 3.5 + Math.random() * 3.4;
      }
    } else {
      meteor.life += dt;
      if (meteor.life >= meteor.maxLife) {
        meteor = null;
      } else {
        meteor.vy += meteor.gravity * dt;
        meteor.x += meteor.vx * dt;
        meteor.y += meteor.vy * dt;
        meteor.trail.push({ x: meteor.x, y: meteor.y });
        if (meteor.trail.length > 26) meteor.trail.shift();

        const p = meteor.life / meteor.maxLife;
        const intensity = p < 0.24 ? p / 0.24 : Math.pow(1 - (p - 0.24) / 0.76, 1.4);

        if (meteor.trail.length >= 2) {
          const tailStart = meteor.trail[0]!;
          const head = meteor.trail[meteor.trail.length - 1]!;
          const grad = ctx.createLinearGradient(tailStart.x, tailStart.y, head.x, head.y);
          grad.addColorStop(0, 'rgba(239, 179, 152, 0)');
          grad.addColorStop(0.6, `rgba(244, 219, 189, ${0.24 * intensity})`);
          grad.addColorStop(1, `rgba(255, 250, 240, ${0.86 * intensity})`);

          ctx.strokeStyle = grad;
          ctx.lineWidth = 1.2 * (0.65 + 0.35 * intensity);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tailStart.x, tailStart.y);
          for (let i = 1; i < meteor.trail.length; i++) {
            const pt = meteor.trail[i]!;
            ctx.lineTo(pt.x, pt.y);
          }
          ctx.stroke();

          const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 5);
          glow.addColorStop(0, `rgba(255, 252, 245, ${0.9 * intensity})`);
          glow.addColorStop(0.45, `rgba(239, 179, 152, ${0.3 * intensity})`);
          glow.addColorStop(1, 'rgba(239, 179, 152, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.arc(head.x, head.y, 5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    rafId = requestAnimationFrame(render);
  };

  resize();
  seedStars();
  const ro = new ResizeObserver(() => {
    resize();
    seedStars();
  });
  ro.observe(canvas);

  const io = new IntersectionObserver((entries) => {
    visible = entries[0]?.isIntersecting ?? false;
    cancelAnimationFrame(rafId);
    if (visible) {
      lastTime = performance.now();
      rafId = requestAnimationFrame(render);
    }
  });
  io.observe(canvas);
  rafId = requestAnimationFrame(render);
  return () => {
    cancelAnimationFrame(rafId);
    ro.disconnect();
    io.disconnect();
    ctx.clearRect(0, 0, width, height);
  };
}

/* --------------------------------------------------------------------------
   3. GSAP + Lenis + SplitType Natural Choreography
   -------------------------------------------------------------------------- */
function initMultiLibraryMotion(context: gsap.Context) {
  const events = new AbortController();
  const eventOptions = { signal: events.signal };
  let introObserver: MutationObserver | undefined;

  const lenis = new Lenis({
    duration: 1.25,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  const unbindScrollLock = bindScrollLock(lenis);

  lenis.on('scroll', ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const targetId = anchor.getAttribute('href');
      if (!targetId || targetId === '#') return;
      const target = document.querySelector<HTMLElement>(targetId);
      if (!target) return;
      event.preventDefault();
      const headerHeight = document.querySelector('.site-header')?.getBoundingClientRect().height ?? 0;
      lenis.scrollTo(target, { offset: -headerHeight });
    }, eventOptions);
  });

  const heroTitle = document.querySelector<HTMLElement>('#hero-title[data-split-heading]');
  const heroSplit = heroTitle ? new SplitType(heroTitle, { types: 'words' }) : null;

  const sectionSplits = new Map<Element, SplitType>();
  document.querySelectorAll<HTMLElement>('h2[data-split-heading]').forEach((heading) => {
    sectionSplits.set(heading, new SplitType(heading, { types: 'words' }));
  });

  // Hero entrance choreography
  const playHeroEntrance = () => {
    if (heroEntrancePlayed) return;
    heroEntrancePlayed = true;
    // Never hide already visible hero content after a slow module download.
    if (!document.documentElement.dataset.intro && performance.now() > 800) return;
    const heroTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    const heroImg = document.querySelector('.rd-hero-stage img');
    if (heroImg) {
      heroTl.fromTo(
        heroImg,
        { scale: 1.07, yPercent: 2.5, opacity: 0.85 },
        { scale: 1, yPercent: 0, opacity: 1, duration: 1.1, ease: 'power2.out' },
        0,
      );
    }

    heroTl.from(
      '.rd-hero-kicker',
      { y: 12, opacity: 0, duration: 0.7, clearProps: 'transform,opacity' },
      0.06,
    );

    if (heroSplit?.words?.length) {
      heroTl.from(
        heroSplit.words,
        {
          y: 28,
          opacity: 0,
          duration: 0.9,
          stagger: 0.04,
          ease: 'power4.out',
          clearProps: 'transform,opacity',
        },
        0.14,
      );
    }

    heroTl.from(
      '.rd-hero-cta',
      { y: 18, opacity: 0, duration: 0.8, clearProps: 'transform,opacity' },
      0.42,
    );
  };

  if (document.documentElement.dataset.intro) {
    introObserver = new MutationObserver(() => {
      if (!document.documentElement.dataset.intro || document.documentElement.dataset.intro === 'leaving') {
        introObserver?.disconnect();
        context.add(playHeroEntrance);
      }
    });
    introObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-intro'] });
  } else {
    playHeroEntrance();
  }

  // Smooth scroll-scrubbed depth & parallax without exposing bounds
  gsap.to('.rd-hero-stage img', {
    yPercent: isMobile() ? 0 : 7,
    scale: isMobile() ? 1.06 : 1.04,
    ease: 'none',
    scrollTrigger: {
      trigger: '.rd-hero',
      start: 'top top',
      end: 'bottom top',
      scrub: true,
    },
  });

  gsap.to('.rd-hero-content', {
    y: isMobile() ? -14 : -26,
    opacity: 0.25,
    ease: 'none',
    scrollTrigger: {
      trigger: '.rd-hero',
      start: isMobile() ? '40% top' : '25% top',
      end: 'bottom top',
      scrub: true,
    },
  });

  document.querySelectorAll<HTMLElement>('.rd-backdrop').forEach((layer) => {
    const section = layer.closest('.rd-band');
    if (!section) return;
    gsap.fromTo(
      layer,
      { scale: 1.04 },
      {
        scale: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top bottom',
          end: 'center center',
          scrub: true,
        },
      },
    );
  });

  // Why Swastik
  gsap.fromTo(
    '.rd-why-backdrop img',
    { yPercent: -4 },
    {
      yPercent: 4,
      ease: 'none',
      scrollTrigger: { trigger: '.rd-why', start: 'top bottom', end: 'bottom top', scrub: true },
    },
  );

  const whyHeading = document.querySelector('#why-title');
  const whyWords = (whyHeading && sectionSplits.get(whyHeading)?.words) || [];
  gsap.from(['.rd-why-copy .rd-eyebrow', ...whyWords, '.rd-value-item'], {
    y: 26,
    opacity: 0,
    duration: 0.78,
    stagger: 0.065,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '.rd-why', start: 'top 82%', once: true },
  });

  document.querySelectorAll<HTMLElement>('.rd-value-item').forEach((item) => {
    item.addEventListener('pointerenter', () => {
      context.add(() => gsap.to(item, { y: -4, duration: 0.3, ease: 'power2.out' }));
    }, eventOptions);
    item.addEventListener('pointerleave', () => {
      context.add(() => gsap.to(item, { y: 0, duration: 0.4, ease: 'power2.out' }));
    }, eventOptions);
  });

  // Our Services
  gsap.fromTo(
    '.rd-services-backdrop img',
    { yPercent: -4 },
    {
      yPercent: 4,
      ease: 'none',
      scrollTrigger: { trigger: '.rd-services', start: 'top bottom', end: 'bottom top', scrub: true },
    },
  );

  const servicesHeading = document.querySelector('#services-title');
  const servicesWords = (servicesHeading && sectionSplits.get(servicesHeading)?.words) || [];
  gsap.from(['.rd-services-copy .rd-eyebrow', ...servicesWords, '.rd-services-copy .rd-lead', '.rd-services-copy .rd-arrow-link'], {
    y: 24,
    opacity: 0,
    duration: 0.78,
    stagger: 0.06,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '.rd-services', start: 'top 80%', once: true },
  });

  gsap.from('.rd-service-card', {
    x: 24,
    opacity: 0,
    duration: 0.65,
    stagger: 0.085,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '.rd-service-cards', start: 'top 85%', once: true },
  });

  // Our Process (One continuous silky sweep from Dot 01 to Dot 04)
  gsap.fromTo(
    '.rd-process-backdrop img',
    { yPercent: -4 },
    {
      yPercent: 4,
      ease: 'none',
      scrollTrigger: { trigger: '.rd-process', start: 'top bottom', end: 'bottom top', scrub: true },
    },
  );

  const processHeading = document.querySelector('#process-title');
  const processWords = (processHeading && sectionSplits.get(processHeading)?.words) || [];
  const processTl = gsap.timeline({
    scrollTrigger: { trigger: '.rd-process', start: 'top 78%', once: true },
  });

  processTl.from(['.rd-process-copy .rd-eyebrow', ...processWords, '.rd-process-copy .rd-lead'], {
    y: 22,
    opacity: 0,
    duration: 0.72,
    stagger: 0.055,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
  });

  if (!isMobile()) {
    processTl.from(
      '.rd-timeline-fill',
      {
        scaleX: 0,
        duration: 1.25,
        ease: 'power2.out',
      },
      '-=0.35',
    );
  }

  processTl.from(
    '.rd-timeline-dot',
    {
      scale: 0,
      opacity: 0,
      duration: 0.4,
      stagger: 0.25,
      ease: 'power2.out',
      clearProps: 'transform,opacity',
    },
    '<',
  );

  processTl.from(
    '.rd-timeline-body',
    {
      y: 14,
      opacity: 0,
      duration: 0.55,
      stagger: 0.18,
      ease: 'power3.out',
      clearProps: 'transform,opacity',
    },
    '<0.08',
  );

  // Unified Selected Projects & Closing Floor Showcase
  gsap.fromTo(
    '.rd-projects-slide img',
    { scale: 1.04 },
    {
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: '.rd-showcase', start: 'top bottom', end: 'bottom top', scrub: true },
    },
  );

  const projectsHeading = document.querySelector('#projects-title');
  const projectsWords = (projectsHeading && sectionSplits.get(projectsHeading)?.words) || [];
  gsap.from(['.rd-projects-copy .rd-eyebrow', ...projectsWords, '.rd-projects-copy .rd-arrow-link'], {
    y: 24,
    opacity: 0,
    duration: 0.75,
    stagger: 0.07,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '.rd-projects-inner', start: 'top 82%', once: true },
  });

  const closingHeading = document.querySelector('#contact-title');
  const closingWords = (closingHeading && sectionSplits.get(closingHeading)?.words) || [];
  gsap.from([...closingWords, '.rd-closing-content .rd-lead', '.rd-closing-cta'], {
    y: 24,
    opacity: 0,
    duration: 0.82,
    stagger: 0.065,
    ease: 'power3.out',
    clearProps: 'transform,opacity',
    scrollTrigger: { trigger: '.rd-closing-zone', start: 'top 88%', once: true },
  });

  if (finePointer) {
    document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((btn) => {
      btn.addEventListener('pointermove', (event) => {
        const rect = btn.getBoundingClientRect();
        const relX = (event.clientX - rect.left - rect.width / 2) * 0.14;
        const relY = (event.clientY - rect.top - rect.height / 2) * 0.2;
        context.add(() => gsap.to(btn, { x: relX, y: relY, duration: 0.3, ease: 'power2.out' }));
      }, eventOptions);
      btn.addEventListener('pointerleave', () => {
        context.add(() => gsap.to(btn, { x: 0, y: 0, duration: 0.55, ease: 'elastic.out(1, 0.45)' }));
      }, eventOptions);
    });
  }
  return () => {
    events.abort();
    introObserver?.disconnect();
    gsap.ticker.remove(tick);
    unbindScrollLock();
    lenis.destroy();
    heroSplit?.revert();
    sectionSplits.forEach(split => split.revert());
  };
}

const toggle = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
let paused = false;
let stopMotion: (() => void) | undefined;
let showcaseVisible = false;
let hoveringShowcase = false;
let focusingShowcase = false;

function syncSlideshow() {
  if (!swiper) return;
  const stopped = paused || motionPreference.matches || document.hidden || !showcaseVisible || hoveringShowcase || focusingShowcase;
  if (stopped) {
    swiper.autoplay.stop();
    // Finish an in-flight fade immediately when motion is disabled.
    swiper.setTransition(0);
    swiper.slideTo(swiper.activeIndex, 0, false);
    swiper.transitionEnd(false);
  } else {
    swiper.params.speed = 1400;
    swiper.autoplay.start();
  }
}

function syncMotion() {
  stopMotion?.();
  stopMotion = undefined;
  const stopped = paused || motionPreference.matches || document.hidden;
  document.documentElement.toggleAttribute('data-motion-paused', paused);
  if (!stopped) {
    const stopSky = initNaturalStarSky();
    const context = gsap.context(() => {});
    let cleanup: (() => void) | undefined;
    context.add(() => { cleanup = initMultiLibraryMotion(context); });
    stopMotion = () => {
      context.revert();
      cleanup?.();
      stopSky?.();
    };
  }
  if (toggle) {
    toggle.hidden = false;
    toggle.disabled = motionPreference.matches;
    toggle.setAttribute('aria-pressed', String(paused || motionPreference.matches));
    toggle.textContent = motionPreference.matches ? 'Reduced motion' : paused ? 'Resume motion' : 'Pause motion';
  }
  syncSlideshow();
}

if (showcase) {
  new IntersectionObserver(entries => {
    showcaseVisible = entries.some(entry => entry.isIntersecting);
    syncSlideshow();
  }).observe(showcase);
}

toggle?.addEventListener('click', () => {
  paused = !paused;
  syncMotion();
});
motionPreference.addEventListener('change', syncMotion);
// Pause in background tabs, and on pointer/keyboard engagement with the showcase.
// The decorative Swiper itself deliberately does not intercept pointer events.
document.addEventListener('visibilitychange', syncMotion);
showcase?.addEventListener('mouseenter', () => { hoveringShowcase = true; syncSlideshow(); });
showcase?.addEventListener('mouseleave', () => { hoveringShowcase = false; syncSlideshow(); });
showcase?.addEventListener('focusin', () => { focusingShowcase = true; syncSlideshow(); });
showcase?.addEventListener('focusout', event => {
  focusingShowcase = event.relatedTarget instanceof Node && Boolean(showcase?.contains(event.relatedTarget));
  syncSlideshow();
});
syncMotion();
