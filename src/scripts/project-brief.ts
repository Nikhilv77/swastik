import { briefFields } from '../data/enquiries';

const form = document.querySelector<HTMLFormElement>('#brief-form');
const submit = form?.querySelector<HTMLButtonElement>('button[type="submit"]');
const download = form?.querySelector<HTMLButtonElement>('[data-download-brief]');
const status = document.getElementById('brief-message');

function setFieldError(field: HTMLElement, message = '') {
  const error = field.closest('[data-brief-field]')?.querySelector<HTMLElement>('[data-field-error]');
  if (!error) return;

  error.textContent = message;
  error.hidden = !message;
  if (message) {
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', error.id);
  } else {
    field.removeAttribute('aria-invalid');
    field.removeAttribute('aria-describedby');
  }
}

function useInlineValidation(form: HTMLFormElement) {
  let focusQueued = false;

  form.addEventListener('invalid', event => {
    const field = event.target;
    if (!(field instanceof HTMLInputElement || field instanceof HTMLSelectElement || field instanceof HTMLTextAreaElement)) return;
    event.preventDefault();

    let message = field.validationMessage;
    if (field.validity.valueMissing) message = field.dataset.requiredMessage ?? message;
    if (field.validity.typeMismatch) message = 'Enter a valid email address.';
    setFieldError(field, message);

    if (focusQueued) return;
    focusQueued = true;
    queueMicrotask(() => {
      form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      focusQueued = false;
    });
  }, true);

  form.addEventListener('input', event => {
    const field = event.target;
    if (field instanceof HTMLElement && field.matches('[aria-invalid="true"]:valid')) setFieldError(field);
  });
  form.addEventListener('reset', () => {
    form.querySelectorAll<HTMLElement>('[aria-invalid="true"]').forEach(field => setFieldError(field));
  });
}

function report(message: string, error = false) {
  if (!status) return;
  status.textContent = message;
  status.dataset.state = error ? 'error' : 'success';
}

function saveBrief(form: HTMLFormElement) {
  if (!form.reportValidity()) return;
  const data = new FormData(form);
  const details = briefFields.flatMap(([field, label]) => {
    const value = data.get(field);
    return value ? [`${label}: ${value}`] : [];
  });
  const description = form.dataset.audience === 'architects' ? 'EXECUTION SCOPE' : 'PROJECT VISION';
  const contents = [
    'SWASTIK — PROJECT BRIEF', '', ...details, '', description, String(data.get('vision') ?? ''), '',
    'Prepared locally. Share this brief with your architect or execution partner.',
  ].join('\n');
  const url = URL.createObjectURL(new Blob([contents], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'swastik-project-brief.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  report('Your brief has been downloaded. It’s ready to share.');
}

if (form && submit) {
  if (form.dataset.audience !== 'home') useInlineValidation(form);
  submit.disabled = false;
  if (download) {
    download.disabled = false;
    download.addEventListener('click', () => saveBrief(form));
  }

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (form.dataset.audience === 'home') {
      saveBrief(form);
      return;
    }
    if (submit.disabled || !form.reportValidity()) return;

    submit.disabled = true;
    form.setAttribute('aria-busy', 'true');
    report('Sending your enquiry…');
    try {
      const response = await fetch('/api/enquiries/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), audience: form.dataset.audience }),
      });
      const result = await response.json();
      if (typeof result.message !== 'string') throw new Error('Unexpected enquiry response');
      report(result.message, !response.ok);
      if (response.ok) form.reset();
    } catch {
      report('We couldn’t submit the enquiry. Please try again or download your brief.', true);
    } finally {
      submit.disabled = false;
      form.removeAttribute('aria-busy');
    }
  });
}
