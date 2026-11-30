/**
 * Checks, in the built output, that every sign-up and contact button the site
 * tracks (src/util/click-source.ts) has a fixed ID. In order: `data-tb-button`
 * on the button, the id of a `gtm_button`, or the `data-tb-block` of the block
 * it sits in plus what it does (`hero-signup`, `hero-contact`). A button with
 * none of these would be named from its text, and the name would change with
 * the text.
 *
 * A link that is part of a sentence is not a button: it keeps its automatic
 * `text.…` name. So does any link inside the main content of a docs page or
 * a blog post.
 *
 * Only buttons in the built HTML are seen. A button a script writes into the
 * page later is not, so the block it lands in must carry `data-tb-block`.
 *
 * A contact form that carries the tracking fields names itself when it has no
 * source, from `data-tb-block` or its own id; the check requires one of them
 * and a different name for each such form on a page.
 *
 * Also fails when one page has the same ID on two different buttons (another
 * target or another text), and when an ID has a character the forms refuse.
 * One button drawn twice, for desktop and mobile, passes.
 *
 * Usage:
 *   pnpm lint:buttons            (after a build)
 *   pnpm lint:buttons --list     (also prints page,tb_button,kind,text as CSV)
 *   pnpm lint:buttons --root dir (check HTML saved somewhere else)
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseDocument } from 'htmlparser2';
import {
	BLOCK_ID_ATTR,
	BUTTON_ID_ATTR,
	BUTTON_ID_PATTERN,
	buttonId,
	formId,
	type SourceKind,
} from '../src/util/button-id.ts';
import { isSignUpLink } from '../src/util/sign-up-links.ts';

const rootArg = process.argv.indexOf('--root');
const ROOT = rootArg > 0 ? process.argv[rootArg + 1] : 'dist';
if (!ROOT) {
	console.error('Usage: pnpm lint:buttons [--list] [--root <folder with built HTML>]');
	process.exit(2);
}
const ORIGIN = 'https://thingsboard.io';
const CONTACT_PATH = /^\/contact-us\/?$/;
// Matches the built script name and the dev server's.
const UTM_SCRIPT = /UtmTracker\.astro[_?]/;
const INLINE_WRAPPERS = new Set(['strong', 'em', 'b', 'i', 'u', 'span', 'code', 'mark', 'small']);

interface Node {
	type: string;
	name?: string;
	data?: string;
	attribs?: Record<string, string>;
	children?: Node[];
	parent?: Node | null;
}

interface Button {
	page: string;
	id: string;
	fixed: boolean;
	kind: SourceKind;
	text: string;
	target: string;
}

const classes = (node: Node) => (node.attribs?.class ?? '').split(/\s+/).filter(Boolean);
const isTag = (node: Node | null | undefined): node is Node => node?.type === 'tag';

function closest(node: Node, test: (candidate: Node) => boolean): Node | null {
	for (let current: Node | null | undefined = node; current; current = current.parent) {
		if (isTag(current) && test(current)) return current;
	}
	return null;
}

const hiddenFromSight = (node: Node) =>
	classes(node).some((name) => ['ui-sr', 'sr-only', 'visually-hidden'].includes(name)) ||
	node.attribs?.['aria-hidden'] === 'true';

function textOf(node: Node): string {
	if (node.type === 'text') return node.data ?? '';
	return (node.children ?? [])
		.filter((child) => !(isTag(child) && hiddenFromSight(child)))
		.map(textOf)
		.join('');
}

function kindOf(el: Node, page: string): SourceKind | null {
	const attrs = el.attribs ?? {};
	if ('data-cloud-auth' in attrs)
		return attrs['data-cloud-auth'] === 'signin' ? 'cloud_signin_open' : 'cloud_signup_open';
	if ('data-contact-modal-open' in attrs || 'data-tb-contact' in attrs) return 'contact';
	if (classes(el).includes('plan-card-cta') && 'data-plan-id' in attrs) return 'license';
	if ((el.name !== 'a' && el.name !== 'area') || !attrs.href) return null;
	if (!URL.canParse(attrs.href, ORIGIN + page)) return null;
	const url = new URL(attrs.href, ORIGIN + page);
	if (isSignUpLink(url)) {
		if (url.hostname.startsWith('license.')) return 'license';
		return url.pathname.startsWith('/login') ? 'cloud_signin' : 'cloud_signup';
	}
	if (attrs.href.startsWith('#') || CONTACT_PATH.test(page)) return null;
	return url.origin === ORIGIN && CONTACT_PATH.test(url.pathname) ? 'contact' : null;
}

const LOOKS_LIKE_BUTTON = /(^|[-_])(btn|button|cta)([-_]|$)/;

// A link that shares its line with words: part of a sentence, not a button. A link styled as a button is
// a button wherever it sits.
function isTextLink(el: Node): boolean {
	if (el.name !== 'a' || classes(el).some((name) => LOOKS_LIKE_BUTTON.test(name))) return false;
	for (let current: Node = el; current.parent; current = current.parent) {
		const siblings = current.parent.children ?? [];
		if (siblings.some((node) => node !== current && node.type === 'text' && (node.data ?? '').trim() !== ''))
			return true;
		if (!isTag(current.parent) || !INLINE_WRAPPERS.has(current.parent.name ?? '')) return false;
	}
	return false;
}

// Authored content: docs pages and blog posts.
const inDocsContent = (el: Node, page: string) =>
	/^\/(docs|blog)\//.test(page) && closest(el, (node) => node.name === 'main') !== null;

// A copy, so a value cut from a page's HTML does not keep the whole page in memory.
const own = (value: string) => Buffer.from(value).toString();

function walkHtml(dir: string): string[] {
	const files: string[] = [];
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const fullPath = join(dir, entry.name);
		if (entry.isDirectory()) files.push(...walkHtml(fullPath));
		else if (entry.name === 'index.html') files.push(fullPath);
	}
	return files;
}

const hasTrackingField = (node: Node): boolean =>
	(node.name === 'input' && node.attribs?.name === 'tb_button') || (node.children ?? []).some(hasTrackingField);

const buttons: Button[] = [];
const missing: Button[] = [];
const badIds: Button[] = [];
const formProblems: string[] = [];
let pages = 0;

for (const file of walkHtml(ROOT)) {
	const html = readFileSync(file, 'utf8');
	// Only pages that load the tracking script: redirect stubs and the bare legal pages do not.
	if (!UTM_SCRIPT.test(html)) continue;
	pages++;
	const page = '/' + relative(ROOT, file).replace(/index\.html$/, '');

	const formNames = new Set<string>();
	const visit = (node: Node) => {
		if (isTag(node) && node.name === 'form' && hasTrackingField(node)) {
			const block = closest(node, (el) => !!el.attribs?.[BLOCK_ID_ATTR])?.attribs?.[BLOCK_ID_ATTR];
			const name = formId(block, node.attribs?.id ?? '');
			if (!block && !node.attribs?.id)
				formProblems.push(`${page}  a contact form with neither an id nor a named block`);
			else if (formNames.has(name)) formProblems.push(`${page}  two contact forms named ${name}`);
			formNames.add(name);
		}
		if (isTag(node)) {
			const kind = kindOf(node, page);
			const inRegionDialog = closest(node, (el) => el.name === 'dialog' && 'data-cloud-dialog' in (el.attribs ?? {}));
			// Inside the region dialog a link reports the button that opened the dialog, so it needs no ID.
			if (kind && !(inRegionDialog && kind.startsWith('cloud_'))) {
				const attrs = node.attribs ?? {};
				const text = (node.name === 'input' ? (attrs.value ?? '') : textOf(node)).replace(/\s+/g, ' ').trim();
				const named = buttonId(kind, {
					buttonId: attrs[BUTTON_ID_ATTR],
					gtmId: attrs.id && classes(node).includes('gtm_button') ? attrs.id : undefined,
					blockId: closest(node, (el) => !!el.attribs?.[BLOCK_ID_ATTR])?.attribs?.[BLOCK_ID_ATTR],
					text: text || attrs['aria-label'] || '',
				});
				const written = attrs[BUTTON_ID_ATTR] ?? '';
				const button: Button = {
					page,
					id: own(named.id),
					fixed: named.fixed,
					kind,
					text: own(text.slice(0, 60)),
					target: own((attrs.href ?? '').replace(/[?&]tb_(page|button)=[^&#]*/g, '')),
				};
				buttons.push(button);
				if (written && (!BUTTON_ID_PATTERN.test(written) || written !== named.id)) badIds.push(button);
				if (!named.fixed && !isTextLink(node) && !inDocsContent(node, page)) missing.push(button);
			}
		}
		for (const child of node.children ?? []) visit(child);
	};
	visit(parseDocument(html) as unknown as Node);
}

const targetsById = new Map<string, Set<string>>();
for (const button of buttons) {
	if (!button.fixed) continue;
	const key = `${button.page}\n${button.id}`;
	if (!targetsById.has(key)) targetsById.set(key, new Set());
	targetsById.get(key)!.add(`${button.kind} ${button.target} "${button.text}"`);
}
const clashes = [...targetsById].filter(([, targets]) => targets.size > 1);

function report(title: string, rows: Button[]) {
	if (rows.length === 0) return;
	const groups = new Map<string, { button: Button; pages: string[] }>();
	for (const button of rows) {
		const key = `${button.id} ${button.kind} ${button.text}`;
		if (!groups.has(key)) groups.set(key, { button, pages: [] });
		groups.get(key)!.pages.push(button.page);
	}
	console.error(
		`\n✗ ${title}: ${rows.length} on ${new Set(rows.map((row) => row.page)).size} page(s), ${groups.size} distinct`
	);
	for (const { button, pages: where } of [...groups.values()].sort((a, b) => b.pages.length - a.pages.length)) {
		const sample = where.length > 2 ? `${where[0]} and ${where.length - 1} more` : where.join(' ');
		console.error(`  ${button.kind}  "${button.text}"  ${button.fixed ? button.id : '(no ID)'}  ${sample}`);
	}
}

if (process.argv.includes('--list')) {
	const cell = (value: string) => (/[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);
	console.log('page,tb_button,kind,text');
	const seen = new Set<string>();
	for (const button of buttons) {
		const row = [button.page, button.id, button.kind, button.text].map(cell).join(',');
		if (!seen.has(row)) console.log(row);
		seen.add(row);
	}
}

report('Buttons without a fixed ID', missing);
report('IDs with a character outside letters, digits, "_", "-" and "."', badIds);
if (clashes.length > 0) {
	console.error(`\n✗ One ID on different buttons of a page: ${clashes.length}`);
	for (const [key, targets] of clashes)
		console.error(`  ${key.replace('\n', '  ')}\n    ${[...targets].join('\n    ')}`);
}

if (formProblems.length > 0) {
	console.error(`\n✗ Contact forms without a name of their own: ${formProblems.length}`);
	for (const problem of formProblems) console.error(`  ${problem}`);
}

if (missing.length + badIds.length + clashes.length + formProblems.length > 0) process.exit(1);

const fixed = new Set(buttons.filter((button) => button.fixed).map((button) => button.id)).size;
const textLinks = buttons.filter((button) => !button.fixed).length;
console.error(
	`✓ ${pages} pages: every tracked button has a fixed ID (${fixed} IDs); ${textLinks} text links keep a text name.`
);
