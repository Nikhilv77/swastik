import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { bindScrollLock } from './smooth-scroll-lock';

gsap.registerPlugin(ScrollTrigger);

const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
let prefersReducedMotion = motionPreference.matches;

const stageRows = Array.from(document.querySelectorAll<HTMLElement>('[data-stage-row]'));
const phaseSwitches = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-phase-switch]'));
const phasePlates = Array.from(document.querySelectorAll<HTMLElement>('[data-phase-plate]'));
const phaseNoteEl = document.querySelector<HTMLElement>('[data-active-phase-note]');
const stagesSpineEl = document.querySelector<HTMLElement>('[data-stages-spine]');

let lenisInstance: Lenis | null = null;
let unbindScrollLock: (() => void) | undefined;
let currentPhaseIndex = 0;
let recordsReveal: gsap.core.Tween | undefined;
const records = Array.from(document.querySelectorAll<HTMLElement>('[data-record-row]'));
const tickSmoothScroll = (time: number) => lenisInstance?.raf(time * 1000);

function getHeaderOffset(): number {
  const header = document.querySelector<HTMLElement>('header');
  const height = header ? header.getBoundingClientRect().height : 72;
  return -(height + 24);
}

function initSmoothScroll() {
  if (prefersReducedMotion || lenisInstance) return;

  lenisInstance = new Lenis({
    lerp: 0.09,
    smoothWheel: true,
    wheelMultiplier: 0.95,
  });
  unbindScrollLock = bindScrollLock(lenisInstance);

  lenisInstance.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(tickSmoothScroll);
  gsap.ticker.lagSmoothing(0);
}

function scrollToTarget(target: HTMLElement) {
  if (lenisInstance && !prefersReducedMotion) {
    lenisInstance.scrollTo(target, { offset: getHeaderOffset(), duration: 0.9 });
    return;
  }
  const top = target.getBoundingClientRect().top + window.scrollY + getHeaderOffset();
  window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
}

function updateActivePlate(nextPhaseIndex: number) {
  phasePlates.forEach((plate, idx) => {
    const active = idx === nextPhaseIndex;
    plate.classList.toggle('is-active', active);
    if (active) {
      plate.removeAttribute('aria-hidden');
    } else {
      plate.setAttribute('aria-hidden', 'true');
    }

    if (prefersReducedMotion) {
      gsap.set(plate, { opacity: active ? 1 : 0 });
      return;
    }

    gsap.to(plate, {
      opacity: active ? 1 : 0,
      duration: 0.45,
      ease: 'power2.out',
      overwrite: 'auto',
    });

    if (active) {
      const img = plate.querySelector('img');
      if (img) {
        gsap.fromTo(
          img,
          { scale: 1.035 },
          { scale: 1, duration: 0.75, ease: 'power2.out', overwrite: 'auto' },
        );
      }
    }
  });
}

function setActiveStage(row: HTMLElement) {
  const nextPhaseIndex = Number(row.dataset.phaseIndex ?? 0);

  stageRows.forEach((candidate) => {
    candidate.classList.toggle('is-active', candidate === row);
  });

  if (nextPhaseIndex !== currentPhaseIndex) {
    currentPhaseIndex = nextPhaseIndex;
    updateActivePlate(nextPhaseIndex);

    phaseSwitches.forEach((btn, idx) => {
      const selected = idx === nextPhaseIndex;
      btn.classList.toggle('is-active', selected);
      if (selected) btn.setAttribute('aria-current', 'step');
      else btn.removeAttribute('aria-current');
    });

    const nextNote = row.dataset.phaseNote ?? '';
    if (phaseNoteEl && phaseNoteEl.textContent?.trim() !== nextNote) {
      phaseNoteEl.textContent = nextNote;
      if (!prefersReducedMotion) {
        gsap.fromTo(
          phaseNoteEl,
          { opacity: 0.35, y: 4 },
          { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out', overwrite: 'auto' },
        );
      }
    }
  }
}

function initProcessInteractions() {
  const firstStage = stageRows[0];
  if (!firstStage) return;

  setActiveStage(firstStage);

  stageRows.forEach((row) => {
    ScrollTrigger.create({
      trigger: row,
      start: 'top 56%',
      end: 'bottom 44%',
      onEnter: () => setActiveStage(row),
      onEnterBack: () => setActiveStage(row),
    });

    row.addEventListener('click', () => setActiveStage(row));
    row.addEventListener('focusin', () => setActiveStage(row));
  });

  const listWrap = document.querySelector<HTMLElement>('.stages-list-wrap');
  if (listWrap && stagesSpineEl) {
    ScrollTrigger.create({
      trigger: listWrap,
      start: 'top 55%',
      end: 'bottom 55%',
      scrub: true,
      onUpdate: (self) => {
        const clamped = Math.max(0.1, Math.min(1, self.progress));
        stagesSpineEl.style.transform = `scaleY(${clamped})`;
      },
    });
  }

  if (!prefersReducedMotion) {
    if (records.length) {
      recordsReveal = gsap.fromTo(
        records,
        { opacity: 0.45, y: 12 },
        {
          opacity: 1,
          y: 0,
          duration: 0.55,
          stagger: 0.1,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '#records',
            start: 'top 82%',
            once: true,
          },
        },
      );
    }
  }

  phaseSwitches.forEach((btn) => {
    btn.addEventListener('click', () => {
      const phaseIndex = Number(btn.dataset.phaseSwitch ?? 0);
      const targetRow = stageRows.find((row) => Number(row.dataset.phaseIndex) === phaseIndex);
      if (targetRow) {
        setActiveStage(targetRow);
        scrollToTarget(targetRow);
      }
    });
  });

  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((anchor) => {
    anchor.addEventListener('click', (event) => {
      const hash = anchor.getAttribute('href');
      if (!hash || hash.length < 2) return;
      const target = document.querySelector<HTMLElement>(hash);
      if (!target) return;

      event.preventDefault();
      scrollToTarget(target);
    });
  });
}

initSmoothScroll();
initProcessInteractions();

motionPreference.addEventListener('change', () => {
  prefersReducedMotion = motionPreference.matches;
  if (!prefersReducedMotion) {
    initSmoothScroll();
    return;
  }
  gsap.ticker.remove(tickSmoothScroll);
  unbindScrollLock?.();
  unbindScrollLock = undefined;
  lenisInstance?.destroy();
  lenisInstance = null;
  recordsReveal?.scrollTrigger?.kill();
  recordsReveal?.kill();
  const images = phasePlates.flatMap(plate => Array.from(plate.querySelectorAll('img')));
  const targets = [...phasePlates, ...images, ...records, ...(phaseNoteEl ? [phaseNoteEl] : [])];
  gsap.killTweensOf(targets);
  gsap.set([...images, ...records, ...(phaseNoteEl ? [phaseNoteEl] : [])], { clearProps: 'transform,opacity' });
  updateActivePlate(currentPhaseIndex);
});

window.addEventListener(
  'resize',
  () => {
    ScrollTrigger.refresh();
  },
  { passive: true },
);
