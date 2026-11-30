import {
	BLOCK_ID_ATTR,
	BUTTON_ID_ATTR,
	BUTTON_ID_PATTERN,
	MAX_BUTTON_ID,
	buttonId,
	formId,
	type SourceKind,
} from '@util/button-id';
import { hasMarketingConsent } from '@util/consent';
import { isSignUpLink } from '@util/sign-up-links';
import { SOURCE_KEYS } from '@util/tracking-fields';

export type ClickSource = Record<(typeof SOURCE_KEYS)[number], string>;

const CARRIES_SOURCE: SourceKind[] = ['cloud_signup', 'cloud_signin', 'license', 'contact'];

const CANDIDATES =
	'a[href], area[href], [data-cloud-auth], [data-contact-modal-open], [data-tb-contact], .plan-card-cta[data-plan-id]';
const REGION_DIALOG = 'dialog[data-cloud-dialog]';
const HIDDEN_TEXT = '.ui-sr, .sr-only, .visually-hidden, [aria-hidden="true"]';
const CONTACT_PATH = /^\/contact-us\/?$/;
const MAX_PAGE = 200;

let lastClicked: ClickSource | null = null;
let lastContact: ClickSource | null = null;

const arrivedWith = readArrival();

function checked(page: unknown, button: unknown): ClickSource | null {
	if (typeof page !== 'string' || typeof button !== 'string') return null;
	if (!/^\/[\w\-./%]*$/.test(page) || page.length > MAX_PAGE) return null;
	if (!BUTTON_ID_PATTERN.test(button) || button.length > MAX_BUTTON_ID) return null;
	return { tb_page: page, tb_button: button };
}

function readArrival(): ClickSource | null {
	const { pathname, search, hash } = window.location;
	const params = new URLSearchParams(search);
	if (!SOURCE_KEYS.some((key) => params.has(key))) {
		const kept = (window.history.state as { tbSource?: Partial<ClickSource> } | null)?.tbSource;
		return checked(kept?.tb_page, kept?.tb_button);
	}
	const source = checked(params.get('tb_page'), params.get('tb_button'));
	const state = { ...(window.history.state as object | null), tbSource: source ?? undefined };
	window.history.replaceState(state, '', withoutSource(pathname + search) + hash);
	return source;
}

function kindOf(el: HTMLElement): SourceKind | null {
	if (el.matches('[data-cloud-auth]'))
		return el.dataset.cloudAuth === 'signin' ? 'cloud_signin_open' : 'cloud_signup_open';
	if (el.matches('[data-contact-modal-open], [data-tb-contact]')) return 'contact';
	if (el.matches('.plan-card-cta[data-plan-id]')) return 'license';
	if (!(el instanceof HTMLAnchorElement || el instanceof HTMLAreaElement)) return null;
	if (isSignUpLink(el)) {
		if (el.hostname.startsWith('license.')) return 'license';
		return el.pathname.startsWith('/login') ? 'cloud_signin' : 'cloud_signup';
	}
	if (el.getAttribute('href')?.startsWith('#') || CONTACT_PATH.test(window.location.pathname)) return null;
	return el.origin === window.location.origin && CONTACT_PATH.test(el.pathname) ? 'contact' : null;
}

const blockOf = (el: Element) => el.closest(`[${BLOCK_ID_ATTR}]`)?.getAttribute(BLOCK_ID_ATTR) || undefined;

function textOf(el: HTMLElement): string {
	if (el instanceof HTMLInputElement) return el.value;
	const copy = el.cloneNode(true) as HTMLElement;
	copy.querySelectorAll(HIDDEN_TEXT).forEach((node) => node.remove());
	return copy.textContent?.trim() || el.getAttribute('aria-label') || '';
}

function sourceOf(el: HTMLElement, kind: SourceKind): ClickSource {
	const { id } = buttonId(kind, {
		buttonId: el.getAttribute(BUTTON_ID_ATTR) || undefined,
		gtmId: el.id && el.classList.contains('gtm_button') ? el.id : undefined,
		blockId: blockOf(el),
		text: textOf(el),
	});
	return { tb_page: window.location.pathname.slice(0, MAX_PAGE), tb_button: id };
}

const toQuery = (source: ClickSource) => new URLSearchParams(source).toString();
const HAS_SOURCE = /[?&]tb_(page|button)(=|&|#|$)/;

function withoutSource(href: string, add = ''): string {
	const hashAt = href.indexOf('#');
	const path = hashAt < 0 ? href : href.slice(0, hashAt);
	const hash = hashAt < 0 ? '' : href.slice(hashAt);
	const [base, query = ''] = path.split('?', 2);
	const kept = query.split('&').filter((part) => part && !/^tb_(page|button)(=|$)/.test(part));
	if (add) kept.push(add);
	return base + (kept.length > 0 ? `?${kept.join('&')}` : '') + hash;
}

const withSource = (href: string, source: ClickSource) => withoutSource(href, toQuery(source));

function onClick(event: Event) {
	if (event.type === 'auxclick' && (event as MouseEvent).button !== 1) return;
	const el = event.target instanceof Element ? event.target.closest<HTMLElement>(CANDIDATES) : null;
	const kind = el && kindOf(el);
	if (!el || !kind) return;

	const inDialog = kind.startsWith('cloud_') && el.closest(REGION_DIALOG) !== null;
	const source = inDialog && lastClicked ? lastClicked : sourceOf(el, kind);
	lastClicked = source;
	if (kind === 'contact') lastContact = source;

	const href = el.getAttribute('href');
	if (!hasMarketingConsent()) {
		if (href && HAS_SOURCE.test(href)) el.setAttribute('href', withoutSource(href));
		return;
	}

	if (event.type !== 'contextmenu') {
		window.dataLayer = window.dataLayer || [];
		window.dataLayer.push({ event: 'tb_cta_click', tb_kind: kind, ...source });
	}

	const ownSignUpLink = el instanceof HTMLAnchorElement && isSignUpLink(el);
	if (href !== null && (CARRIES_SOURCE.includes(kind) || ownSignUpLink)) {
		el.setAttribute('href', withSource(href, source));
	}
}

export function trackClickSources(): void {
	for (const type of ['click', 'auxclick', 'contextmenu']) document.addEventListener(type, onClick, true);
}

export function clickSourceQuery(): string {
	return lastClicked && hasMarketingConsent() ? toQuery(lastClicked) : '';
}

export function formClickSource(form: HTMLFormElement): ClickSource | null {
	if (!hasMarketingConsent()) return null;
	const source = form.closest('dialog') ? lastContact : arrivedWith;
	return source ?? { tb_page: window.location.pathname.slice(0, MAX_PAGE), tb_button: formId(blockOf(form), form.id) };
}
