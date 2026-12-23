import { showDialog, closeDialog } from './dialogs';

const header = document.querySelector<HTMLElement>('[data-header]');
const mobileMenu = document.querySelector<HTMLDetailsElement>('[data-mobile-menu]');
const menuSummary = mobileMenu?.querySelector<HTMLElement>('summary');
const desktopMedia = window.matchMedia('(min-width: 1051px)');

const closeMenu = (restoreFocus = false) => {
  if (!mobileMenu?.open) return;
  mobileMenu.open = false;
  document.body.classList.remove('menu-open');
  if (restoreFocus) menuSummary?.focus();
};

mobileMenu?.addEventListener('toggle', () => {
  document.body.classList.toggle('menu-open', mobileMenu.open);
  menuSummary?.setAttribute('aria-label', mobileMenu.open ? 'Close menu' : 'Menu');
  const label = menuSummary?.querySelector('.menu-label');
  if (label) label.textContent = mobileMenu.open ? 'Close' : 'Menu';
});
desktopMedia.addEventListener('change', () => { if (desktopMedia.matches) closeMenu(); });
document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest('.mobile-navigation-panel a')) closeMenu();
  else if (mobileMenu?.open && !mobileMenu.contains(target)) closeMenu(target === header);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') closeMenu(true);
  if (event.key !== 'Tab' || !mobileMenu?.open) return;
  const focusable = [menuSummary, ...mobileMenu.querySelectorAll<HTMLElement>('a[href]')].filter((item): item is HTMLElement => !!item);
  const first = focusable[0];
  const last = focusable.at(-1);
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault(); last?.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault(); first?.focus();
  }
});

let framePending = false;

const updateScroll = () => {
  framePending = false;
  header?.classList.toggle('is-scrolled', window.scrollY > 35);
};
window.addEventListener('scroll', () => {
  if (!framePending) { framePending = true; requestAnimationFrame(updateScroll); }
}, { passive: true });
window.addEventListener('pageshow', updateScroll);
updateScroll();

const dialog = (id: string) => document.getElementById(id) as HTMLDialogElement;
const show = (id: string, opener?: HTMLElement) => { closeMenu(); showDialog(id, opener); };
document.querySelectorAll<HTMLElement>('[data-open-brief]').forEach((button) => button.addEventListener('click', () => show('brief-dialog', button)));
const whatsappMessage = document.querySelector('[data-whatsapp-message]');
if (whatsappMessage) {
  document.querySelectorAll<HTMLButtonElement>('[data-whatsapp-preview]').forEach(button => {
    button.addEventListener('click', () => {
      whatsappMessage.textContent = button.dataset.whatsappPreview ?? '';
      show('whatsapp-preview', button);
    });
  });
}
const projectPhoto = document.querySelector<HTMLImageElement>('[data-project-photo]');
const projectSource = document.querySelector<HTMLSourceElement>('[data-project-source]');
const projectLabel = document.querySelector<HTMLElement>('[data-project-view]');
document.querySelectorAll<HTMLButtonElement>('[data-open-project]').forEach((button) => {
  button.addEventListener('click', () => {
    const { photoSrc, photoAvif, photoSrcset, photoWidth, photoHeight, photoAlt, photoTitle } = button.dataset;
    const width = Number(photoWidth), height = Number(photoHeight);
    if (!photoSrc || !width || !height || !projectPhoto || !projectSource || !projectLabel) return;
    dialog('project-dialog').style.setProperty('--project-image-ratio', String(width / height));
    projectPhoto.width = width;
    projectPhoto.height = height;
    projectPhoto.alt = photoAlt ?? '';
    if (photoAvif) projectSource.srcset = photoAvif;
    else projectSource.removeAttribute('srcset');
    if (photoSrcset) projectPhoto.srcset = photoSrcset;
    else projectPhoto.removeAttribute('srcset');
    projectPhoto.sizes = projectSource.sizes;
    projectPhoto.src = photoSrc;
    projectLabel.textContent = photoTitle ?? '';
    show('project-dialog', button);
  });
});
document.querySelector('[data-project-brief]')?.addEventListener('click', async () => {
  if (await closeDialog(dialog('project-dialog'))) show('brief-dialog');
});

const gallery = document.querySelector('[data-gallery]');
const track = gallery?.querySelector<HTMLElement>('.project-list');
const controls = gallery?.querySelector<HTMLElement>('[data-gallery-controls]');
const previous = gallery?.querySelector<HTMLButtonElement>('[data-gallery-previous]');
const next = gallery?.querySelector<HTMLButtonElement>('[data-gallery-next]');

if (track && controls && previous && next) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const sync = () => {
    const max = track.scrollWidth - track.clientWidth;
    controls.hidden = max <= 1;
    previous.disabled = track.scrollLeft <= 1;
    next.disabled = track.scrollLeft >= max - 1;
  };
  const advance = (direction: number) => {
    const [first, second] = track.children;
    if (!first || !second) return;
    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    track.scrollBy({ left: step * direction, behavior: motion.matches ? 'instant' : 'smooth' });
  };

  previous.addEventListener('click', () => advance(-1));
  next.addEventListener('click', () => advance(1));
  track.addEventListener('scroll', sync, { passive: true });
  new ResizeObserver(sync).observe(track);
  sync();
}
