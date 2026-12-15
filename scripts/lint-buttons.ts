/**
 * Checks, in the built output, that every sign-up and contact button the site tracks has a fixed ID.
 * The rules are in CLAUDE.md under `lint:buttons`.
 *
 * Usage:
 *   pnpm lint:buttons            (after a build)
 *   pnpm lint:buttons --list     (also prints page,tb_button,kind,text as CSV)
 *   pnpm lint:buttons --root dir (check HTML saved somewhere else)
 */

import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parseDocument } from 'htmlparser2';
import { PROD_ORIGIN as ORIGIN } from '../src/consts.ts';
import {
	BLOCK_ID_ATTR,
	BUTTON_ID_ATTR,
	BUTTON_ID_PATTERN,
	REGION_DIALOG_ATTR,
	buttonId,
	formId,
	isCloudKind,
	isHiddenText,
	kindOf as kindFrom,
	withoutSource,
	type ElementFacts,
	type SourceKind,
} from '../src/util/button-id.ts';
import { SOURCE_KEYS } from '../src/util/tracking-fields.ts';

const rootArg = process.argv.indexOf('--root');
const ROOT = rootArg > 0 ? process.argv[rootArg + 1] : 'dist';
if (!ROOT) {
	console.error('Usage: pnpm lint:buttons [--list] [--root <folder with built HTML>]');
	process.exit(2);
}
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

const facts = (node: Node): ElementFacts => ({
	attr: (name) => node.attribs?.[name],
	hasClass: (name) => classes(node).includes(name),
});

function textOf(node: Node): string {
	if (node.type === 'text') return node.data ?? '';
	return (node.children ?? [])
		.filter((child) => !(isTag(child) && isHiddenText(facts(child))))
		.map(textOf)
		.join('');
}

function kindOf(el: Node, page: string): SourceKind | null {
	const href = el.name === 'a' ? el.attribs?.href : undefined;
	const link = href && URL.canParse(href, ORIGIN + page) ? new URL(href, ORIGIN + page) : null;
	return kindFrom({ ...facts(el), link }, { origin: ORIGIN, pathname: page });
}

const LOOKS_LIKE_BUTTON = /(^|[-_])(btn|button|cta)([-_]|$)/;

// A link sharing its line with words is part of a sentence; one styled as a button is still a button.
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

const inAuthoredContent = (el: Node, page: string) =>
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

const blockOf = (node: Node) =>
	closest(node, (el) => BLOCK_ID_ATTR in (el.attribs ?? {}))?.attribs?.[BLOCK_ID_ATTR] || undefined;

const hasTrackingField = (node: Node): boolean =>
	(node.name === 'input' && SOURCE_KEYS.some((key) => key === node.attribs?.name)) ||
	(node.children ?? []).some(hasTrackingField);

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
			const block = blockOf(node);
			const name = formId(block, node.attribs?.id ?? '');
			if (!block && !node.attribs?.id)
				formProblems.push(`${page}  a contact form with neither an id nor a named block`);
			else if (formNames.has(name)) formProblems.push(`${page}  two contact forms named ${name}`);
			formNames.add(name);
		}
		if (isTag(node)) {
			const kind = kindOf(node, page);
			const inRegionDialog = closest(node, (el) => el.name === 'dialog' && REGION_DIALOG_ATTR in (el.attribs ?? {}));
			// Inside the region dialog a link reports the button that opened the dialog, so it needs no ID.
			if (kind && !(inRegionDialog && isCloudKind(kind))) {
				const attrs = node.attribs ?? {};
				const text = textOf(node).replace(/\s+/g, ' ').trim();
				const named = buttonId(kind, facts(node), blockOf(node), text);
				const written = attrs[BUTTON_ID_ATTR] ?? '';
				const button: Button = {
					page,
					id: own(named.id),
					fixed: named.fixed,
					kind,
					text: own(text.slice(0, 60)),
					target: own(withoutSource(attrs.href ?? '')),
				};
				buttons.push(button);
				if (written && (!BUTTON_ID_PATTERN.test(written) || written !== named.id)) badIds.push(button);
				if (!named.fixed && !isTextLink(node) && !inAuthoredContent(node, page)) missing.push(button);
			}
		}
		for (const child of node.children ?? []) visit(child);
	};
	visit(parseDocument(html) as unknown as Node);
}

if (pages === 0 || buttons.length === 0) {
	console.error(`✗ Nothing to check in ${ROOT}: ${pages} pages with the tracking script, ${buttons.length} buttons.`);
	process.exit(1);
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
report('IDs the site would change: a character outside letters, digits, "_", "-" and ".", or too long', badIds);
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
