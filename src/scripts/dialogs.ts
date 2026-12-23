const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
type DialogState = {
  animation: Animation | null;
  closing: Promise<boolean> | null;
  settleClose: ((closed: boolean) => void) | null;
  opener: HTMLElement | null;
};
const states = new WeakMap<HTMLDialogElement, DialogState>();
const stateFor = (element: HTMLDialogElement) => {
  let state = states.get(element);
  if (!state) {
    state = { animation: null, closing: null, settleClose: null, opener: null };
    states.set(element, state);
  }
  return state;
};

export function showDialog(id: string, opener?: HTMLElement) {
  const element = document.getElementById(id);
  if (!(element instanceof HTMLDialogElement)) return;
  const state = stateFor(element);
  state.animation?.cancel();
  state.settleClose?.(false);
  state.closing = null;
  state.settleClose = null;
  delete element.dataset.closing;
  if (element.open) return;
  // Safari does not focus pointer-clicked buttons. Remember the actual trigger
  // rather than relying only on the browser's previously focused element.
  state.opener = opener ?? (document.activeElement instanceof HTMLElement ? document.activeElement : null);
  element.showModal();
  if (motion.matches) return;
  const animation = element.animate([
    { opacity: 0, transform: 'translateY(14px) scale(.98)' },
    { opacity: 1, transform: 'translateY(0) scale(1)' },
  ], { duration: 260, easing: 'cubic-bezier(.2, .7, .25, 1)' });
  state.animation = animation;
  animation.onfinish = () => { state.animation = null; };
}

export function closeDialog(element: HTMLDialogElement): Promise<boolean> {
  if (!element.open) return Promise.resolve(true);
  const state = stateFor(element);
  if (state.closing) return state.closing;
  const current = getComputedStyle(element);
  const opacity = current.opacity;
  const transform = current.transform;
  state.animation?.cancel();
  if (motion.matches) { element.close(); return Promise.resolve(true); }
  element.dataset.closing = '';
  state.closing = new Promise(resolve => { state.settleClose = resolve; });
  state.animation = element.animate([
    { opacity, transform },
    { opacity: 0, transform: 'translateY(8px) scale(.985)' },
  ], { duration: 160, easing: 'ease-in', fill: 'forwards' });
  state.animation.onfinish = () => element.close();
  return state.closing;
}

document.querySelectorAll<HTMLDialogElement>('.dialog').forEach(element => {
  const outside = (event: MouseEvent) => {
    const rect = element.getBoundingClientRect();
    return event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
  };
  let pressedOutside = false;
  element.addEventListener('pointerdown', event => { pressedOutside = event.target === element && outside(event); });
  element.addEventListener('click', event => { if (pressedOutside && event.target === element && outside(event)) void closeDialog(element); });
  element.querySelector('[data-close-dialog]')?.addEventListener('click', () => { void closeDialog(element); });
  element.addEventListener('cancel', event => { event.preventDefault(); void closeDialog(element); });
  element.addEventListener('close', () => {
    const state = stateFor(element);
    state.animation?.cancel();
    state.animation = null;
    state.settleClose?.(true);
    state.closing = null;
    state.settleClose = null;
    delete element.dataset.closing;
    const opener = state.opener;
    state.opener = null;
    if (!document.querySelector('dialog[open]') && opener?.isConnected) opener.focus({ preventScroll: true });
  });
});
motion.addEventListener('change', () => {
  if (!motion.matches) return;
  document.querySelectorAll<HTMLDialogElement>('.dialog[open]').forEach(element => {
    const state = stateFor(element);
    if (state.closing) element.close();
    else { state.animation?.cancel(); state.animation = null; }
  });
});
