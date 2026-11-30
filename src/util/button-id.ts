export const BUTTON_ID_ATTR = 'data-tb-button';
export const BLOCK_ID_ATTR = 'data-tb-block';
export const TEXT_ID_PREFIX = 'text.';
export const BUTTON_ID_PATTERN = /^[\w\-.]+$/;
export const MAX_BUTTON_ID = 80;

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
