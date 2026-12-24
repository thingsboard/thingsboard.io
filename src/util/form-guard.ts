// Client-side protection for the Formspree contact forms: field validation with inline hints, an XSS
// pre-check, a honeypot, a render-to-submit timing check and a lock against repeat submits.

import { onPageRestore } from '@root/scripts/page-restore';
import { fillTrackingFields } from '@util/attribution';
import { onConsentChange } from '@util/consent';

// Catches obvious XSS before Cloudflare's WAF answers the post with a dead-end "you have been blocked" page.
// Conservative, so angle brackets in a code snippet pass; svg payloads with inline handlers hit on*=.
const XSS_PATTERN =
	/<\s*\/?\s*(?:script|iframe|object|embed)\b|javascript\s*:|on(?:click|error|load|focus|blur|mouseover|mouseout|change|submit|input|toggle|animationend)\s*=/i;

const EMAIL_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,63}$/;

// Seconds between render (or modal open) and submit below which the post counts as a bot.
const MIN_FILL_SECONDS = 3;

const FAKE_THANKS_HTML = '<p>Thank you! Your message has been received.</p>';

const SENDING_LABEL = 'Sending…';

// The fallback for a stopped send that the browser does not report.
const SENDING_TIMEOUT_MS = 30_000;

type FieldElement = HTMLInputElement | HTMLTextAreaElement;

export interface GuardedField {
	name: string;
	label: string;
	type: 'text' | 'email' | 'textarea';
}

export interface ValidateOptions {
	// Give the hint an id, role="alert" and link it from the field via aria-describedby.
	announce?: boolean;
	focusFirstInvalid?: boolean;
}

const nowSeconds = () => Math.floor(Date.now() / 1000);

function clearFieldError(el: HTMLElement): void {
	el.classList.remove('invalid-input');
	el.setAttribute('aria-invalid', 'false');
	el.removeAttribute('aria-describedby');
	const hint = el.closest('label')?.nextElementSibling;
	if (hint?.classList.contains('error-message-hint')) hint.remove();
}

// The hint goes right after the field's wrapping <label>.
function setFieldError(el: HTMLElement, message: string, announce: boolean): void {
	clearFieldError(el);
	el.classList.add('invalid-input');
	el.setAttribute('aria-invalid', 'true');
	const hint = document.createElement('p');
	hint.className = 'error-message-hint';
	hint.textContent = message;
	if (announce) {
		const id = `error-hint-${el.id || el.getAttribute('name') || 'field'}`;
		el.setAttribute('aria-describedby', id);
		hint.id = id;
		hint.setAttribute('role', 'alert');
	}
	el.closest('label')?.insertAdjacentElement('afterend', hint);
}

function fieldError(value: string, { label, type }: GuardedField): string | null {
	if (value === '') return `${label} is required.`;
	if (type === 'email' && !EMAIL_PATTERN.test(value)) return `Please enter a valid ${label.toLowerCase()}.`;
	if (XSS_PATTERN.test(value)) return `Please remove HTML or script tags from ${label.toLowerCase()}.`;
	return null;
}

// Clears the previous hints, then marks every invalid field. Fields missing from the form are skipped.
function validateFields(
	form: HTMLFormElement,
	fields: readonly GuardedField[],
	{ announce = true, focusFirstInvalid = true }: ValidateOptions = {}
): boolean {
	const elements = fields.map((field) => ({ field, el: form.elements.namedItem(field.name) as FieldElement | null }));
	elements.forEach(({ el }) => el && clearFieldError(el));

	let valid = true;
	elements.forEach(({ field, el }) => {
		if (!el) return;
		const message = fieldError(el.value.trim(), field);
		if (message) {
			setFieldError(el, message, announce);
			valid = false;
		}
	});

	if (!valid && focusFirstInvalid) form.querySelector<HTMLElement>('.invalid-input')?.focus();
	return valid;
}

const honeypots = new WeakMap<HTMLFormElement, HTMLInputElement>();

// Gives the honeypot of `FormGuardFields.astro` a random name each load, so bots can't learn it.
export function armHoneypot(form: HTMLFormElement): void {
	const input = form.querySelector<HTMLInputElement>('.form-hp input');
	const label = form.querySelector<HTMLLabelElement>('.form-hp label');
	if (!input || !label) return;
	const name = 'hp_' + Math.random().toString(36).substring(2, 10);
	input.name = name;
	input.id = name;
	label.htmlFor = name;
	honeypots.set(form, input);
}

// Drops the honeypot from the post once the submit is let through.
function disarmHoneypot(form: HTMLFormElement): void {
	honeypots.get(form)?.removeAttribute('name');
}

// Starts the timing check: call at render, and again when a modal holding the form opens.
export function stampRenderedAt(form: HTMLFormElement): void {
	const input = form.querySelector<HTMLInputElement>('.form-rendered-at');
	if (input) input.value = String(nowSeconds());
}

// True when the armed honeypot is filled or the form was submitted under MIN_FILL_SECONDS after its stamp.
function isLikelyBot(form: HTMLFormElement): boolean {
	if (honeypots.get(form)?.value.trim()) return true;
	const renderedAt = form.querySelector<HTMLInputElement>('.form-rendered-at')?.value;
	return !!renderedAt && nowSeconds() - parseInt(renderedAt, 10) < MIN_FILL_SECONDS;
}

// What a bot sees instead of an error, so it has nothing to retry against.
function showFakeThanks(form: HTMLFormElement): void {
	form.innerHTML = FAKE_THANKS_HTML;
}

// Returns the function that locks the submit button, which gives false when a send is already on its way.
function bindSendingState(form: HTMLFormElement): () => boolean {
	const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]');
	const label = submit ? [...submit.childNodes] : [];
	const style = submit?.style.cssText ?? '';
	const status = document.createElement('span');
	status.className = 'ui-sr';
	status.setAttribute('role', 'status');
	form.append(status);
	// Firefox keeps a button disabled across a reload.
	if (submit) submit.disabled = false;
	let sending = false;
	let posting = false;
	let hadFocus = false;
	let newTab = false;
	let timeout = 0;

	submit?.addEventListener('click', (e) => {
		newTab = e.ctrlKey || e.metaKey || e.shiftKey;
	});

	const start = () => {
		if (sending) return false;
		// The answer opens in another tab or window, so nothing here would lift the lock.
		if (newTab) return true;
		sending = true;
		posting = false;
		status.textContent = SENDING_LABEL;
		if (submit) {
			hadFocus = document.activeElement === submit;
			const { width } = submit.getBoundingClientRect();
			// Full opacity: dimmed, the label is too faint to read.
			Object.assign(submit.style, { minWidth: `min(${width}px, 100%)`, opacity: '1', pointerEvents: 'none' });
			submit.replaceChildren(SENDING_LABEL);
			submit.disabled = true;
		}
		timeout = window.setTimeout(stop, SENDING_TIMEOUT_MS);
		return true;
	};

	const stop = () => {
		if (!sending) return;
		sending = false;
		clearTimeout(timeout);
		status.textContent = '';
		if (submit) {
			submit.style.cssText = style;
			submit.replaceChildren(...label);
			submit.disabled = false;
			if (hadFocus && document.activeElement === document.body) submit.focus({ preventScroll: true });
		}
	};

	onPageRestore(stop);

	// Missing in older browsers, where only the timeout unlocks a stopped send.
	const { navigation } = window;
	let unlock = 0;
	navigation?.addEventListener('navigateerror', () => {
		// Before the form's own post starts, the error is about an older navigation that the post replaces.
		if (posting) unlock = window.setTimeout(stop);
	});
	navigation?.addEventListener('navigate', (e) => {
		// A hash link or `replaceState` also reports an error, just before this event, but the post goes on.
		if (e.destination.sameDocument) clearTimeout(unlock);
		else posting = sending;
	});

	return start;
}

// Validates on submit, then posts unless it looks like a bot, which gets the fake "Thank you" instead.
// A field's hint goes away as soon as the visitor types in it again.
export function guardSubmit(form: HTMLFormElement, fields: readonly GuardedField[], options?: ValidateOptions): void {
	const startSending = bindSendingState(form);

	fields.forEach(({ name }) => {
		const el = form.elements.namedItem(name) as FieldElement | null;
		el?.addEventListener('input', () => {
			if (el.classList.contains('invalid-input')) clearFieldError(el);
		});
	});

	form.addEventListener('submit', (e) => {
		if (!validateFields(form, fields, options)) {
			e.preventDefault();
			return;
		}
		if (isLikelyBot(form)) {
			e.preventDefault();
			showFakeThanks(form);
			return;
		}
		if (!startSending()) {
			e.preventDefault();
			return;
		}
		disarmHoneypot(form);
	});
}

// Fills the utm_*, client_id and fpr inputs now, on every consent change and once more at submit: the GA cookie
// behind client_id appears only after the tags load, later than the first two. Returns the first fill for the
// dataLayer event.
export function bindTrackingFields(form: HTMLFormElement): Record<string, string> {
	const fill = () => fillTrackingFields(form);
	onConsentChange(fill);
	form.addEventListener('submit', fill);
	return fill();
}
