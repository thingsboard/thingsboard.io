import { hasMarketingConsent } from '@util/consent';
import { isSignUpLink } from '@util/sign-up-links';
import { SOURCE_KEYS } from '@util/tracking-fields';

export type ClickSource = Record<(typeof SOURCE_KEYS)[number], string>;

type SourceKind = 'cloud_signup_open' | 'cloud_signin_open' | 'cloud_signup' | 'cloud_signin' | 'license' | 'contact';

const CARRIES_SOURCE: SourceKind[] = ['cloud_signup', 'cloud_signin', 'license', 'contact'];

const CANDIDATES = 'a[href], area[href], [data-cloud-auth], [data-contact-modal-open], .plan-card-cta[data-plan-id]';
const REGION_DIALOG = 'dialog[data-cloud-dialog]';
const HIDDEN_TEXT = '.ui-sr, .sr-only, .visually-hidden, [aria-hidden="true"]';
const CONTACT_PATH = /^\/contact-us\/?$/;
const MAX_PAGE = 200;
const MAX_BUTTON = 80;

let lastClicked: ClickSource | null = null;
let lastContact: ClickSource | null = null;

const arrivedWith = readArrival();

function checked(page: unknown, button: unknown): ClickSource | null {
	if (typeof page !== 'string' || typeof button !== 'string') return null;
	if (!/^\/[\w\-./%]*$/.test(page) || page.length > MAX_PAGE) return null;
	if (!/^[\w\-.]+$/.test(button) || button.length > MAX_BUTTON) return null;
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

const slug = (text: string) =>
	text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

function kindOf(el: HTMLElement): SourceKind | null {
	if (el.matches('[data-cloud-auth]'))
		return el.dataset.cloudAuth === 'signin' ? 'cloud_signin_open' : 'cloud_signup_open';
	if (el.matches('[data-contact-modal-open]')) return 'contact';
	if (el.matches('.plan-card-cta[data-plan-id]')) return 'license';
	if (!(el instanceof HTMLAnchorElement || el instanceof HTMLAreaElement)) return null;
	if (isSignUpLink(el)) {
		if (el.hostname.startsWith('license.')) return 'license';
		return el.pathname.startsWith('/login') ? 'cloud_signin' : 'cloud_signup';
	}
	if (el.getAttribute('href')?.startsWith('#') || CONTACT_PATH.test(window.location.pathname)) return null;
	return el.origin === window.location.origin && CONTACT_PATH.test(el.pathname) ? 'contact' : null;
}

function blockOf(el: Element): string {
	const named = el.closest<HTMLElement>('[data-tb-block]');
	if (named?.dataset.tbBlock) return named.dataset.tbBlock;
	if (el.closest('[data-sm-sheet], .sm__panel')) return 'menu';
	if (el.closest('header')) return 'header';
	if (el.closest('footer')) return 'footer';
	const section = el.closest('section, aside, dialog');
	const name = section && (section.id || section.classList[0]);
	return name ? slug(name) : 'content';
}

function labelOf(el: HTMLElement): string {
	if (el.dataset.tbButton) return el.dataset.tbButton;
	if (el.id && el.classList.contains('gtm_button')) return el.id;
	if (el instanceof HTMLInputElement) return slug(el.value) || 'link';
	const copy = el.cloneNode(true) as HTMLElement;
	copy.querySelectorAll(HIDDEN_TEXT).forEach((node) => node.remove());
	return slug(copy.textContent ?? '') || slug(el.getAttribute('aria-label') ?? '') || 'link';
}

const buttonName = (block: string, label: string) =>
	`${block}.${label}`.replace(/[^\w\-.]+/g, '-').slice(0, MAX_BUTTON);

function sourceOf(el: HTMLElement): ClickSource {
	return { tb_page: window.location.pathname.slice(0, MAX_PAGE), tb_button: buttonName(blockOf(el), labelOf(el)) };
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
	const source = inDialog && lastClicked ? lastClicked : sourceOf(el);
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
	return (
		source ?? { tb_page: window.location.pathname.slice(0, MAX_PAGE), tb_button: buttonName(blockOf(form), 'form') }
	);
}
