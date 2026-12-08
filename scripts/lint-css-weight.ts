/**
 * Checks the CSS each built page carries inline. Run after a build: `pnpm lint:css`.
 *
 * Budgets: the most inline CSS a page of each kind may carry, about 12% above the size when it was set.
 * Raise one on purpose, in the change that needs it.
 *
 * Section styles: a selector of one section must not be in the CSS of pages outside it. Astro ships a
 * component's styles to every page that imports it, and the bundler can move them into a shared chunk.
 *
 * Docs-only styles (`starlight/docs-only.scss`): must be on every page that renders one of their
 * components, and on no page off the docs shell.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { styleBlocks } from '../config/style-blocks.ts';

const ROOT = 'dist';
const KB = 1024;
const utf8 = new TextEncoder();

/** First match wins. `test` gets the page's path without `index.html`, e.g. `docs/pe/` or `` for home. */
const BUDGETS: { kind: string; test: (path: string) => boolean; maxKb: number }[] = [
	{ kind: 'home', test: (p) => p === '', maxKb: 294 },
	{ kind: 'docs', test: (p) => p.startsWith('docs/'), maxKb: 149 },
	{ kind: 'IoT Hub', test: (p) => p.startsWith('iot-hub/'), maxKb: 169 },
	{ kind: 'blog', test: (p) => p.startsWith('blog/'), maxKb: 145 },
	{ kind: 'case studies', test: (p) => p.startsWith('case-studies/'), maxKb: 133 },
	{ kind: 'use cases', test: (p) => p.startsWith('use-cases/'), maxKb: 166 },
	{ kind: 'other', test: () => true, maxKb: 253 },
];

/** The docs footer: `TwoColumnContent.astro` renders it on the same flag `Head.astro` inlines the docs-only styles on. */
const hasDocsShell = (html: string): boolean => /class="fd[ "]/.test(html);

const SECTION_ONLY: { selector: string; owner: string; allowed: (path: string) => boolean }[] = [
	{ selector: '.iot-hub-detail-hero', owner: 'IoT Hub item pages', allowed: (p) => p.startsWith('iot-hub/') },
];

const DOCS_ONLY_SHEET = 'src/components/starlight/docs-only.scss';

/** Per `@use` of `starlight/docs-only.scss`: a selector of its styles, and its markup on a page. */
const DOCS_ONLY: { use: string; selector: string; rendered: RegExp }[] = [
	{ use: '../VersionSwitcher', selector: '.ps-card', rendered: /\sclass="[^"]*\bps-card\b/ },
	{ use: './FeedbackPrompt', selector: '.feedback-prompt', rendered: /\sclass="[^"]*\bfeedback-prompt\b/ },
	{ use: './Banner', selector: '.tb-docs-banner', rendered: /\sclass="[^"]*\btb-docs-banner\b/ },
	{ use: '../SiteFooter/FooterDocs', selector: '.fd__top', rendered: /\sclass="fd[ "]/ },
	{ use: './Sidebar', selector: '.switchers-wrapper', rendered: /\sclass="[^"]*\bswitchers-wrapper\b/ },
	{ use: './PageSidebar', selector: '.right-sidebar-panel', rendered: /\sclass="[^"]*\bright-sidebar-panel\b/ },
	{ use: './MobileTableOfContents', selector: '.display-current', rendered: /<mobile-starlight-toc[\s>]/ },
];

/** Styles a page carries only when it renders the component: a selector of them, and the component's markup. */
const WHERE_RENDERED: { selector: string; rendered: RegExp }[] = [
	{ selector: '.hero[data-has-activity]', rendered: /<div\s[^>]*\sdata-grid-variant=/ },
	{ selector: '.tutorial-nav', rendered: /\sclass="[^"]*\btutorial-nav\b/ },
	{ selector: '.tutorial-pagination', rendered: /\sclass="[^"]*\btutorial-pagination\b/ },
	{ selector: '.iot-hub-listing-link__thumb', rendered: /\sclass="[^"]*\biot-hub-listing-link\b/ },
	{ selector: '.iot-hub-gallery__viewport', rendered: /\sclass="[^"]*\biot-hub-gallery\b/ },
	{ selector: '.iot-hub-rule-nodes__list', rendered: /\sclass="[^"]*\biot-hub-rule-nodes\b/ },
];

function walkHtml(dir: string): string[] {
	const files: string[] = [];
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const fullPath = join(dir, entry.name);
		if (entry.isDirectory()) files.push(...walkHtml(fullPath));
		else if (entry.name === 'index.html' || (dir === ROOT && entry.name === '404.html')) files.push(fullPath);
	}
	return files;
}

const sheetUses = [...readFileSync(DOCS_ONLY_SHEET, 'utf-8').matchAll(/^@use '([^']+)'/gm)].map((m) => m[1]);
const listed = DOCS_ONLY.map((d) => d.use);
const unlisted = sheetUses.filter((u) => !listed.includes(u));
const stale = listed.filter((u) => !sheetUses.includes(u));
if (unlisted.length > 0 || stale.length > 0) {
	console.error(
		`DOCS_ONLY in scripts/lint-css-weight.ts is out of step with ${DOCS_ONLY_SHEET}: ` +
			[
				unlisted.length > 0 && `not listed: ${unlisted.join(', ')}`,
				stale.length > 0 && `not in the sheet: ${stale.join(', ')}`,
			]
				.filter(Boolean)
				.join('; ')
	);
	process.exit(1);
}

try {
	statSync(ROOT);
} catch {
	console.error(`No ${ROOT}/ directory — run a build first.`);
	process.exit(1);
}

const stats = new Map<string, { pages: number; maxKb: number; maxPage: string }>();
const overBudget: string[] = [];
const leaks = new Map<string, string[]>();
const unstyled = new Map<string, string[]>();

for (const file of walkHtml(ROOT)) {
	const html = readFileSync(file, 'utf-8');
	let css = '';
	let markup = '';
	let from = 0;
	for (const block of styleBlocks(html)) {
		css += html.slice(block.start, block.end);
		markup += html.slice(from, block.start);
		from = block.end;
	}
	markup += html.slice(from);
	if (css.length === 0) continue; // redirect stubs

	const path = relative(ROOT, file).split(sep).slice(0, -1).join('/');
	const page = file.endsWith('404.html') ? '404.html' : path === '' ? '' : `${path}/`;
	const budget = BUDGETS.find((b) => b.test(page))!;
	const kb = utf8.encode(css).length / KB;

	const s = stats.get(budget.kind) ?? { pages: 0, maxKb: 0, maxPage: '' };
	s.pages += 1;
	if (kb > s.maxKb) Object.assign(s, { maxKb: kb, maxPage: `/${page}` });
	stats.set(budget.kind, s);
	if (kb > budget.maxKb) overBudget.push(`/${page} (${Math.round(kb)} KB, ${budget.kind} budget ${budget.maxKb} KB)`);

	for (const { selector, allowed } of SECTION_ONLY) {
		if (css.includes(selector) && !allowed(page)) leaks.set(selector, [...(leaks.get(selector) ?? []), `/${page}`]);
	}
	const docsShell = hasDocsShell(html);
	for (const { selector, rendered } of DOCS_ONLY) {
		const styled = css.includes(selector);
		if (styled && !docsShell) leaks.set(selector, [...(leaks.get(selector) ?? []), `/${page}`]);
		if (!styled && rendered.test(markup)) unstyled.set(selector, [...(unstyled.get(selector) ?? []), `/${page}`]);
	}
	for (const { selector, rendered } of WHERE_RENDERED) {
		const styled = css.includes(selector);
		const onPage = rendered.test(markup);
		if (styled && !onPage) leaks.set(selector, [...(leaks.get(selector) ?? []), `/${page}`]);
		if (!styled && onPage) unstyled.set(selector, [...(unstyled.get(selector) ?? []), `/${page}`]);
	}
}

let hasErrors = false;
if (overBudget.length > 0) {
	hasErrors = true;
	console.error(
		`${overBudget.length} page(s) carry more inline CSS than their budget, e.g. ${overBudget.slice(0, 5).join(', ')}`
	);
}
for (const { selector, owner } of SECTION_ONLY) {
	const leaked = leaks.get(selector);
	if (!leaked) continue;
	hasErrors = true;
	console.error(
		`${selector} (${owner}) is in the CSS of ${leaked.length} page(s) outside them, e.g. ${leaked.slice(0, 5).join(', ')}`
	);
}
for (const { selector } of DOCS_ONLY) {
	const leaked = leaks.get(selector);
	if (leaked) {
		hasErrors = true;
		console.error(
			`${selector} (docs-only styles) is in the CSS of ${leaked.length} page(s) off the docs shell, e.g. ${leaked.slice(0, 5).join(', ')}`
		);
	}
	const bare = unstyled.get(selector);
	if (bare) {
		hasErrors = true;
		console.error(
			`${bare.length} page(s) render the component styled by ${selector} without its styles, e.g. ${bare.slice(0, 5).join(', ')}. ` +
				`Head.astro inlines starlight/docs-only.scss on non-BaseLayout pages only.`
		);
	}
}
for (const { selector } of WHERE_RENDERED) {
	const leaked = leaks.get(selector);
	if (leaked) {
		hasErrors = true;
		console.error(
			`${selector} is in the CSS of ${leaked.length} page(s) that do not render its component, e.g. ${leaked.slice(0, 5).join(', ')}`
		);
	}
	const bare = unstyled.get(selector);
	if (bare) {
		hasErrors = true;
		console.error(
			`${bare.length} page(s) render the component styled by ${selector} without its styles, e.g. ${bare.slice(0, 5).join(', ')}. ` +
				`Its sheet comes from a condition in starlight/Head.astro or from the component's own <style is:inline>.`
		);
	}
}

if (leaks.size > 0) {
	console.error(`
Astro ships a component's styles to every page that imports it, rendered there or not. Check what the
change imports in layouts and src/components/starlight/.`);
}
if (hasErrors) process.exit(1);

console.log(
	`✓ inline CSS within budget: ` +
		BUDGETS.filter((b) => stats.has(b.kind))
			.map((b) => `${b.kind} ≤ ${Math.round(stats.get(b.kind)!.maxKb)}/${b.maxKb} KB (${stats.get(b.kind)!.pages})`)
			.join(', ') +
		`; docs-only and where-rendered styles are on the pages that render their components and on no others.`
);
