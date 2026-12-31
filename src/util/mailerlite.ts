// Submits a MailerLite webform without their script, as the same GET + `ajax=1` request their
// webforms.min.js makes: their bot protection refuses a background POST to the same endpoint.
// The form's own `action` / `method="post"` stays as the no-JS fallback.

import { addStatusLine, SENDING_LABEL } from '@util/form-status';

const FALLBACK_ERROR = 'Something went wrong. Please try again.';

interface MailerLiteResponse {
	success?: boolean;
	errors?: { fatal?: string };
}

/**
 * Sends `form` on submit and swaps it for `success` once MailerLite accepts it. A rejection is
 * shown in `error`, by default the `[data-ml-error]` element in or next to the form, and the form stays.
 */
export function bindMailerLiteForm(
	form: HTMLFormElement,
	success: HTMLElement,
	error = form.parentElement?.querySelector<HTMLElement>('[data-ml-error]')
) {
	const submitBtn = form.querySelector<HTMLButtonElement>('[type="submit"]');
	const status = addStatusLine(form);
	let sending = false;

	const setBusy = (busy: boolean) => {
		sending = busy;
		status.textContent = busy ? SENDING_LABEL : '';
		if (!submitBtn) return;
		// Not `disabled`: the button keeps the keyboard focus.
		submitBtn.setAttribute('aria-disabled', String(busy));
		submitBtn.setAttribute('aria-busy', String(busy));
		submitBtn.classList.toggle('is-loading', busy);
	};

	// On `window`, ahead of Tag Manager, which counts clicks as they come down through the document.
	const stopRepeat = (e: MouseEvent) => {
		if (!sending || !submitBtn?.contains(e.target as Node)) return;
		e.preventDefault();
		e.stopImmediatePropagation();
	};
	window.addEventListener('click', stopRepeat, { capture: true });

	form.addEventListener('submit', async (e) => {
		e.preventDefault();
		if (sending) return;
		// Emptied as well: a hidden line that a field's description points at is still read out.
		if (error) {
			error.hidden = true;
			error.textContent = '';
		}
		setBusy(true);

		const params = new URLSearchParams();
		new FormData(form).forEach((value, key) => params.append(key, String(value)));
		params.set('ajax', '1');

		let message = FALLBACK_ERROR;
		try {
			const res = await fetch(`${form.action}?${params}`, { credentials: 'omit' });
			const data: MailerLiteResponse = await res.json();
			if (data.success) {
				form.reset();
				// Some forms are laid out with `display` rules that outrank the `hidden` attribute.
				form.style.setProperty('display', 'none', 'important');
				success.hidden = false;
				success.style.setProperty('display', 'block', 'important');
				success.focus();
				return;
			}
			message = data.errors?.fatal ?? message;
		} catch {
			// Network or parse failure: keep the generic message.
		} finally {
			setBusy(false);
		}

		if (error) {
			error.textContent = message;
			error.hidden = false;
		}
	});
}
