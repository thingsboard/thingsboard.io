import { afterPaint } from '@util/after-paint';
import {
	BLOCK_ID_ATTR,
	BUTTON_ID_PATTERN,
	BUTTON_SELECTOR,
	HIDDEN_TEXT_SELECTOR,
	MAX_BUTTON_ID,
	REGION_DIALOG_ATTR,
	buttonId,
	formId,
	hasSource,
	isCloudKind,
	kindOf as kindFrom,
	withoutSource,
	type ElementFacts,
	type SourceKind,
} from '@util/button-id';
import { hasAnalyticsConsent, hasClickSourceConsent, onConsentChange } from '@util/consent';
import { isSignUpLink } from '@util/sign-up-links';
import { SOURCE_KEYS } from '@util/tracking-fields';

type ClickSource = Record<(typeof SOURCE_KEYS)[number], string>;

const CARRIES_SOURCE: SourceKind[] = ['cloud_signup', 'cloud_signin', 'license', 'contact'];

const REGION_DIALOG = `dialog[${REGION_DIALOG_ATTR}]`;
const MAX_PAGE = 200;
const PAGE_PATTERN = /^(\/[\w\-.]+)*\/?$/;
const isPage = (page: string) => page !== '' && page.length <= MAX_PAGE && PAGE_PATTERN.test(page);

let lastClicked: ClickSource | null = null;
let lastContact: ClickSource | null = null;

const arrivedWith = readArrival();

function checked(page: unknown, button: unknown): ClickSource | null {
	if (typeof page !== 'string' || typeof button !== 'string') return null;
	if (!isPage(page)) return null;
	if (!BUTTON_ID_PATTERN.test(button) || button.length > MAX_BUTTON_ID) return null;
	return { tb_page: page, tb_button: button };
}

function keepArrival(source: ClickSource | null, address?: string): void {
	const tbSource = (hasClickSourceConsent() && source) || undefined;
	window.history.replaceState({ ...(window.history.state as object | null), tbSource }, '', address);
}

function readArrival(): ClickSource | null {
	const { origin, pathname, search, hash } = window.location;
	const params = new URLSearchParams(search);
	if (SOURCE_KEYS.some((key) => params.has(key))) {
		const source = checked(params.get('tb_page'), params.get('tb_button'));
		keepArrival(source, origin + withoutSource(pathname + search) + hash);
		return source;
	}
	const kept = (window.history.state as { tbSource?: Partial<ClickSource> } | null)?.tbSource;
	if (!kept) return null;
	if (!hasClickSourceConsent()) {
		keepArrival(null);
		return null;
	}
	return checked(kept.tb_page, kept.tb_button);
}

const facts = (el: HTMLElement): ElementFacts => ({
	attr: (name) => el.getAttribute(name),
	hasClass: (name) => el.classList.contains(name),
});

const kindOf = (el: HTMLElement): SourceKind | null =>
	kindFrom({ ...facts(el), link: el instanceof HTMLAnchorElement ? el : null }, window.location);

function currentPage(): string {
	const page = window.location.pathname.replace(/\/{2,}/g, '/');
	return isPage(page) ? page : '/';
}

const blockOf = (el: Element) => el.closest(`[${BLOCK_ID_ATTR}]`)?.getAttribute(BLOCK_ID_ATTR) || undefined;

function textOf(el: HTMLElement): string {
	const copy = el.cloneNode(true) as HTMLElement;
	copy.querySelectorAll(HIDDEN_TEXT_SELECTOR).forEach((node) => node.remove());
	return copy.textContent ?? '';
}

const sourceOf = (el: HTMLElement, kind: SourceKind): ClickSource => ({
	tb_page: currentPage(),
	tb_button: buttonId(kind, facts(el), blockOf(el), () => textOf(el)).id,
});

const toQuery = (source: ClickSource) => new URLSearchParams(source).toString();
const withSource = (href: string, source: ClickSource) => withoutSource(href, toQuery(source));

function onClick(event: Event) {
	if (event.type === 'auxclick' && (event as MouseEvent).button !== 1) return;
	const el = event.target instanceof Element ? event.target.closest<HTMLElement>(BUTTON_SELECTOR) : null;
	const kind = el && kindOf(el);
	if (!el || !kind) return;
	const href = el.getAttribute('href');
	if (event.type !== 'click' && href === null) return;

	const inDialog = isCloudKind(kind) && el.closest(REGION_DIALOG) !== null;
	const source = inDialog && lastClicked ? lastClicked : sourceOf(el, kind);
	lastClicked = source;
	if (kind === 'contact') lastContact = source;

	if (event.type !== 'contextmenu' && hasAnalyticsConsent()) {
		const push = () => {
			window.dataLayer = window.dataLayer || [];
			window.dataLayer.push({ event: 'tb_cta_click', tb_kind: kind, ...source });
		};
		// A link may leave the page before the next frame; a popup button does not.
		if (href === null) afterPaint(push);
		else push();
	}

	if (href === null) return;
	if (!hasClickSourceConsent()) {
		if (hasSource(href)) el.setAttribute('href', withoutSource(href));
		return;
	}

	const ownSignUpLink = el instanceof HTMLAnchorElement && isSignUpLink(el);
	if (CARRIES_SOURCE.includes(kind) || ownSignUpLink) {
		el.setAttribute('href', withSource(href, source));
	}
}

export function trackClickSources(): void {
	for (const type of ['click', 'auxclick', 'contextmenu']) document.addEventListener(type, onClick, true);
	onConsentChange(() => {
		if (arrivedWith) keepArrival(arrivedWith);
	});
}

export function clickSourceQuery(): string {
	return lastClicked && hasClickSourceConsent() ? toQuery(lastClicked) : '';
}

export function formClickSource(form: HTMLFormElement): ClickSource | null {
	if (!hasClickSourceConsent()) return null;
	const source = form.closest('dialog') ? lastContact : arrivedWith;
	return source ?? { tb_page: currentPage(), tb_button: formId(blockOf(form), form.id) };
}
