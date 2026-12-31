// Loaded by scripts/lint-buttons.ts in plain Node: relative imports, no `window`.
import { CLOUD_FLOW_PATH } from './cloud-regions.ts';
import { isLicenseLink, isSignUpLink } from './sign-up-links.ts';
import { slugOf } from './slug-id.ts';
import { SOURCE_KEYS } from './tracking-fields.ts';

export const BUTTON_ID_ATTR = 'data-tb-button';
export const BLOCK_ID_ATTR = 'data-tb-block';
export const BUTTON_ID_PATTERN = /^[\w\-.]+$/;
export const MAX_BUTTON_ID = 80;
export const REGION_DIALOG_ATTR = 'data-cloud-dialog';
export const CLOUD_AUTH_ATTR = 'data-cloud-auth';
export const CONTACT_OPENER_ATTR = 'data-contact-modal-open';

const TEXT_ID_PREFIX = 'text.';
const GTM_CLASS = 'gtm_button';
const PLAN_BUTTON = { className: 'plan-card-cta', attr: 'data-plan-id' };
const HIDDEN_TEXT_CLASSES = ['ui-sr', 'sr-only', 'visually-hidden'];
const CONTACT_PATH = /^\/contact-us\/?$/;

export const BUTTON_SELECTOR = [
	'a[href]',
	`[${CLOUD_AUTH_ATTR}]`,
	`[${CONTACT_OPENER_ATTR}]`,
	`.${PLAN_BUTTON.className}[${PLAN_BUTTON.attr}]`,
].join(', ');
export const HIDDEN_TEXT_SELECTOR = [...HIDDEN_TEXT_CLASSES.map((name) => `.${name}`), '[aria-hidden="true"]'].join(
	', '
);

export type SourceKind =
	'cloud_signup_open' | 'cloud_signin_open' | 'cloud_signup' | 'cloud_signin' | 'license' | 'contact';

const ACTION: Record<SourceKind, string> = {
	cloud_signup_open: 'signup',
	cloud_signup: 'signup',
	cloud_signin_open: 'signin',
	cloud_signin: 'signin',
	license: 'license',
	contact: 'contact',
};

export interface ElementFacts {
	attr: (name: string) => string | null | undefined;
	hasClass: (name: string) => boolean;
}

interface ButtonFacts extends ElementFacts {
	link: Pick<URL, 'origin' | 'pathname'> | null;
}

export const isHiddenText = ({ attr, hasClass }: ElementFacts): boolean =>
	HIDDEN_TEXT_CLASSES.some(hasClass) || attr('aria-hidden') === 'true';

export function kindOf(
	{ attr, hasClass, link }: ButtonFacts,
	page: Pick<URL, 'origin' | 'pathname'>
): SourceKind | null {
	const auth = attr(CLOUD_AUTH_ATTR);
	if (auth != null) return auth === 'signin' ? 'cloud_signin_open' : 'cloud_signup_open';
	if (attr(CONTACT_OPENER_ATTR) != null) return 'contact';
	if (hasClass(PLAN_BUTTON.className) && attr(PLAN_BUTTON.attr) != null) return 'license';
	if (!link) return null;
	if (isSignUpLink(link)) {
		if (isLicenseLink(link)) return 'license';
		return link.pathname.startsWith(CLOUD_FLOW_PATH.signin) ? 'cloud_signin' : 'cloud_signup';
	}
	if (attr('href')?.startsWith('#') || CONTACT_PATH.test(page.pathname)) return null;
	return link.origin === page.origin && CONTACT_PATH.test(link.pathname) ? 'contact' : null;
}

// Inside the region dialog these report the button that opened it.
export const isCloudKind = (kind: SourceKind): boolean => kind.startsWith('cloud_');

const clean = (id: string) => id.replace(/[^\w\-.]+/g, '-').slice(0, MAX_BUTTON_ID);

export function buttonId(
	kind: SourceKind,
	{ attr, hasClass }: ElementFacts,
	blockId: string | undefined,
	readText: () => string
): { id: string; fixed: boolean } {
	const own = attr(BUTTON_ID_ATTR);
	if (own) return { id: clean(own), fixed: true };
	const id = attr('id');
	if (id && hasClass(GTM_CLASS)) return { id: clean(id), fixed: true };
	if (blockId) return { id: clean(`${blockId}-${ACTION[kind]}`), fixed: true };
	const label = readText().replace(/\s+/g, ' ').trim() || attr('aria-label') || '';
	return { id: clean(TEXT_ID_PREFIX + (slugOf(label) || 'link')), fixed: false };
}

export const formId = (blockId: string | undefined, id: string) => clean(`${blockId || slugOf(id) || 'page'}-form`);

const isSourceParam = (part: string) => SOURCE_KEYS.some((key) => part === key || part.startsWith(`${key}=`));

function splitHref(href: string) {
	const hashAt = href.indexOf('#');
	const path = hashAt < 0 ? href : href.slice(0, hashAt);
	const queryAt = path.indexOf('?');
	return {
		base: queryAt < 0 ? path : path.slice(0, queryAt),
		params: queryAt < 0 ? [] : path.slice(queryAt + 1).split('&'),
		hash: hashAt < 0 ? '' : href.slice(hashAt),
	};
}

export const hasSource = (href: string): boolean => splitHref(href).params.some(isSourceParam);

export function withoutSource(href: string, add = ''): string {
	const { base, params, hash } = splitHref(href);
	const kept = params.filter((part) => part && !isSourceParam(part));
	if (add) kept.push(add);
	return base + (kept.length > 0 ? `?${kept.join('&')}` : '') + hash;
}
