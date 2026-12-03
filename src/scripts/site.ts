import { services } from '../data/site';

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
  menuSummary?.setAttribute('aria-label', mobileMenu.open ? 'Close navigation' : 'Open navigation');
  const label = menuSummary?.querySelector('.menu-label');
  if (label) label.textContent = mobileMenu.open ? 'Close' : 'Menu';
});
desktopMedia.addEventListener('change', () => { if (desktopMedia.matches) closeMenu(); });
document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  if (target.closest('.mobile-navigation-panel a')) closeMenu();
  else if (mobileMenu?.open && !mobileMenu.contains(target)) closeMenu();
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

const sections = [...document.querySelectorAll<HTMLElement>('[data-section]')];
const navLinks = document.querySelectorAll<HTMLAnchorElement>('[data-nav-link]');
let activeSection = '';
let framePending = false;

const activateSection = (id: string) => {
  if (id === activeSection) return;
  activeSection = id;
  for (const link of navLinks) {
    if (link.hash === `#${id}`) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  }
};

const updateScroll = () => {
  framePending = false;
  header?.classList.toggle('is-scrolled', window.scrollY > 35);
  const readingLine = window.innerHeight * .47;
  let current = sections[0];
  for (const section of sections) {
    if (section.getBoundingClientRect().top <= readingLine) current = section;
    else break;
  }
  if (current) activateSection(current.id);
};
window.addEventListener('scroll', () => {
  if (!framePending) { framePending = true; requestAnimationFrame(updateScroll); }
}, { passive: true });
window.addEventListener('resize', updateScroll);
window.addEventListener('pageshow', updateScroll);
updateScroll();

const dialog = (id: string) => document.getElementById(id) as HTMLDialogElement;
const show = (id: string) => { closeMenu(); dialog(id).showModal(); };
document.querySelectorAll<HTMLElement>('[data-close-dialog]').forEach((button) => {
  button.addEventListener('click', () => button.closest('dialog')?.close());
});
document.querySelectorAll('dialog').forEach((element) => {
  element.addEventListener('click', (event) => {
    if (event.target !== element) return;
    const rect = element.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) element.close();
  });
});
document.querySelectorAll('[data-open-brief]').forEach((button) => button.addEventListener('click', () => show('brief-dialog')));
document.querySelector('[data-open-project]')?.addEventListener('click', () => show('project-dialog'));
document.querySelector('[data-project-brief]')?.addEventListener('click', () => { dialog('project-dialog').close(); show('brief-dialog'); });
document.querySelector('[data-service-brief]')?.addEventListener('click', () => { dialog('service-dialog').close(); show('brief-dialog'); });

document.querySelectorAll<HTMLElement>('[data-service]').forEach((button) => {
  button.addEventListener('click', () => {
    const selected = button.dataset.service;
    const items = document.querySelectorAll<HTMLElement>('.service-information');
    const title = document.getElementById('service-dialog-title');
    items.forEach((item, index) => { item.hidden = selected !== 'all' && index !== Number(selected); });
    if (title) title.textContent = selected === 'all' ? 'One coordinated team.' : services[Number(selected)]?.title ?? 'Our services';
    show('service-dialog');
  });
});

document.getElementById('brief-form')?.addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const contents = [
    'SWASTIK — PROJECT BRIEF', '',
    `Project type: ${data.get('type')}`, `Location: ${data.get('location')}`, '',
    'PROJECT VISION', String(data.get('vision') ?? ''), '',
    'Prepared locally. Share this brief with your architect or execution partner.',
  ].join('\n');
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url; link.download = 'swastik-project-brief.txt';
  document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  const message = document.getElementById('brief-message');
  if (message) message.textContent = 'Your brief has been downloaded. It’s ready to share.';
});
