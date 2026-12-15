import {
	BLOCK_ID_ATTR,
	BUTTON_ID_ATTR,
	BUTTON_ID_PATTERN,
	BUTTON_SELECTOR,
	HIDDEN_TEXT_SELECTOR,
	MAX_BUTTON_ID,
	REGION_DIALOG_ATTR,
	buttonId,
	formId,
	kindOf as kindFrom,
	type SourceKind,
} from '@util/button-id';
import { hasMarketingConsent } from '@util/consent';
import { isSignUpLink } from '@util/sign-up-links';
import { SOURCE_KEYS } from '@util/tracking-fields';

export type ClickSource = Record<(typeof SOURCE_KEYS)[number], string>;

const CARRIES_SOURCE: SourceKind[] = ['cloud_signup', 'cloud_signin', 'license', 'contact'];

const REGION_DIALOG = `dialog[${REGION_DIALOG_ATTR}]`;
const MAX_PAGE = 200;

let lastClicked: ClickSource | null = null;
let lastContact: ClickSource | null = null;

const arrivedWith = readArrival();

function checked(page: unknown, button: unknown): ClickSource | null {
	if (typeof page !== 'string' || typeof button !== 'string') return null;
	if (!/^\/(?!\/)[\w\-./%]*$/.test(page) || page.length > MAX_PAGE) return null;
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

const kindOf = (el: HTMLElement): SourceKind | null =>
	kindFrom(
		{
			attr: (name) => el.getAttribute(name),
			hasClass: (name) => el.classList.contains(name),
			link: el instanceof HTMLAnchorElement || el instanceof HTMLAreaElement ? el : null,
		},
		window.location
	);

const currentPage = () => window.location.pathname.replace(/^\/+/, '/').slice(0, MAX_PAGE);

const blockOf = (el: Element) => el.closest(`[${BLOCK_ID_ATTR}]`)?.getAttribute(BLOCK_ID_ATTR) || undefined;

function textOf(el: HTMLElement): string {
	if (el instanceof HTMLInputElement) return el.value;
	const copy = el.cloneNode(true) as HTMLElement;
	copy.querySelectorAll(HIDDEN_TEXT_SELECTOR).forEach((node) => node.remove());
	return copy.textContent?.trim() || el.getAttribute('aria-label') || '';
}

function sourceOf(el: HTMLElement, kind: SourceKind): ClickSource {
	const { id } = buttonId(kind, {
		buttonId: el.getAttribute(BUTTON_ID_ATTR) || undefined,
		gtmId: el.id && el.classList.contains('gtm_button') ? el.id : undefined,
		blockId: blockOf(el),
		text: textOf(el),
	});
	return { tb_page: currentPage(), tb_button: id };
}

const toQuery = (source: ClickSource) => new URLSearchParams(source).toString();
const HAS_SOURCE = /[?&]tb_(page|button)(=|&|#|$)/;

function withoutSource(href: string, add = ''): string {
	const hashAt = href.indexOf('#');
	const path = hashAt < 0 ? href : href.slice(0, hashAt);
	const hash = hashAt < 0 ? '' : href.slice(hashAt);
	const queryAt = path.indexOf('?');
	const base = queryAt < 0 ? path : path.slice(0, queryAt);
	const query = queryAt < 0 ? '' : path.slice(queryAt + 1);
	const kept = query.split('&').filter((part) => part && !/^tb_(page|button)(=|$)/.test(part));
	if (add) kept.push(add);
	return base + (kept.length > 0 ? `?${kept.join('&')}` : '') + hash;
}

const withSource = (href: string, source: ClickSource) => withoutSource(href, toQuery(source));

function onClick(event: Event) {
	if (event.type === 'auxclick' && (event as MouseEvent).button !== 1) return;
	const el = event.target instanceof Element ? event.target.closest<HTMLElement>(BUTTON_SELECTOR) : null;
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
	return source ?? { tb_page: currentPage(), tb_button: formId(blockOf(form), form.id) };
}
