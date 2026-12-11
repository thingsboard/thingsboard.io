import { isSignUpLink } from './sign-up-links.ts';

export const BUTTON_ID_ATTR = 'data-tb-button';
export const BLOCK_ID_ATTR = 'data-tb-block';
export const TEXT_ID_PREFIX = 'text.';
export const BUTTON_ID_PATTERN = /^[\w\-.]+$/;
export const MAX_BUTTON_ID = 80;
export const REGION_DIALOG_ATTR = 'data-cloud-dialog';

const CLOUD_AUTH_ATTR = 'data-cloud-auth';
const CONTACT_OPENER_ATTRS = ['data-contact-modal-open', 'data-tb-contact'];
const PLAN_BUTTON = { className: 'plan-card-cta', attr: 'data-plan-id' };
const HIDDEN_TEXT_CLASSES = ['ui-sr', 'sr-only', 'visually-hidden'];
const CONTACT_PATH = /^\/contact-us\/?$/;

export const BUTTON_SELECTOR = [
	'a[href]',
	'area[href]',
	`[${CLOUD_AUTH_ATTR}]`,
	...CONTACT_OPENER_ATTRS.map((name) => `[${name}]`),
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

export interface ButtonFacts extends ElementFacts {
	link: Pick<URL, 'origin' | 'hostname' | 'pathname'> | null;
}

export const isHiddenText = ({ attr, hasClass }: ElementFacts): boolean =>
	HIDDEN_TEXT_CLASSES.some(hasClass) || attr('aria-hidden') === 'true';

export function kindOf(
	{ attr, hasClass, link }: ButtonFacts,
	page: Pick<URL, 'origin' | 'pathname'>
): SourceKind | null {
	const auth = attr(CLOUD_AUTH_ATTR);
	if (auth != null) return auth === 'signin' ? 'cloud_signin_open' : 'cloud_signup_open';
	if (CONTACT_OPENER_ATTRS.some((name) => attr(name) != null)) return 'contact';
	if (hasClass(PLAN_BUTTON.className) && attr(PLAN_BUTTON.attr) != null) return 'license';
	if (!link) return null;
	if (isSignUpLink(link)) {
		if (link.hostname.startsWith('license.')) return 'license';
		return link.pathname.startsWith('/login') ? 'cloud_signin' : 'cloud_signup';
	}
	if (attr('href')?.startsWith('#') || CONTACT_PATH.test(page.pathname)) return null;
	return link.origin === page.origin && CONTACT_PATH.test(link.pathname) ? 'contact' : null;
}

export const slug = (text: string): string =>
	text
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '');

const clean = (id: string) => id.replace(/[^\w\-.]+/g, '-').slice(0, MAX_BUTTON_ID);

export interface ButtonMarks {
	buttonId?: string;
	gtmId?: string;
	blockId?: string;
	text: string;
}

export function buttonId(
	kind: SourceKind,
	{ buttonId: own, gtmId, blockId, text }: ButtonMarks
): { id: string; fixed: boolean } {
	if (own) return { id: clean(own), fixed: true };
	if (gtmId) return { id: clean(gtmId), fixed: true };
	if (blockId) return { id: clean(`${blockId}-${ACTION[kind]}`), fixed: true };
	return { id: clean(TEXT_ID_PREFIX + (slug(text) || 'link')), fixed: false };
}

export const formId = (blockId: string | undefined, id: string) => clean(`${blockId || slug(id) || 'page'}-form`);
