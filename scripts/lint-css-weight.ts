/**
 * Checks how much CSS each built page carries inline, and that page-specific
 * styles stay on their own pages.
 *
 * Astro ships a component's styles to every page whose code imports it, rendered
 * or not, and the bundler can put one page's styles in a chunk that every page
 * loads. Both are invisible: the page builds, typechecks, lints and looks the
 * same, it just carries tens of KB more CSS before its content.
 *
 * Budgets: the inline CSS of a page, by kind of page. Each is about 10% above
 * what the pages carried when it was set, so ordinary growth passes and a leak
 * does not. Raise one on purpose, in the same change that needs it.
 *
 * Leaks: a selector that belongs to one section of the site must not appear in
 * the CSS of pages outside it.
 *
 * Usage:
 *   pnpm lint:css          (after a build)
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = 'dist';
const KB = 1024;

/** First match wins. `test` gets the page's path without `index.html`, e.g. `docs/pe/` or `` for home. */
const BUDGETS: { kind: string; test: (path: string) => boolean; maxKb: number }[] = [
	{ kind: 'home', test: (p) => p === '', maxKb: 280 },
	{ kind: 'docs', test: (p) => p.startsWith('docs/'), maxKb: 145 },
	{ kind: 'IoT Hub', test: (p) => p.startsWith('iot-hub/'), maxKb: 158 },
	{ kind: 'blog', test: (p) => p.startsWith('blog/'), maxKb: 130 },
	{ kind: 'case studies', test: (p) => p.startsWith('case-studies/'), maxKb: 118 },
	{ kind: 'use cases', test: (p) => p.startsWith('use-cases/'), maxKb: 152 },
	{ kind: 'other', test: () => true, maxKb: 240 },
];

/** Docs pages, and the few other pages on the docs shell, render the docs footer; `BaseLayout` pages never do. */
const hasDocsShell = (html: string): boolean => /class="fd[ "]/.test(html);

/** A selector and the only pages that may carry it. `allowed` gets the page's path and its HTML. */
const LEAKS: { selector: string; owner: string; allowed: (path: string, html: string) => boolean }[] = [
	{ selector: '.iot-hub-detail-hero', owner: 'IoT Hub item pages', allowed: (p) => p.startsWith('iot-hub/') },
	// Components only docs pages render. Their styles live in `starlight/docs-only.scss`.
	...['.ps-card', '.feedback-prompt', '.tb-docs-banner', '.fd__top'].map((selector) => ({
		selector,
		owner: 'pages on the docs shell',
		allowed: (_path: string, html: string) => hasDocsShell(html),
	})),
];

function walkHtml(dir: string): string[] {
	const files: string[] = [];
	for (const entry of readdirSync(dir, { withFileTypes: true })) {
		const fullPath = join(dir, entry.name);
		if (entry.isDirectory()) files.push(...walkHtml(fullPath));
		else if (entry.name === 'index.html') files.push(fullPath);
	}
	return files;
}

try {
	statSync(ROOT);
} catch {
	console.error(`No ${ROOT}/ directory — run a build first.`);
	process.exit(1);
}

const STYLE = /<style[^>]*>([\s\S]*?)<\/style>/g;

const stats = new Map<string, { pages: number; maxKb: number; maxPage: string }>();
const overBudget: string[] = [];
const leaks = new Map<string, string[]>();

for (const file of walkHtml(ROOT)) {
	const html = readFileSync(file, 'utf-8');
	let css = '';
	for (const [, block] of html.matchAll(STYLE)) css += block;
	if (css.length === 0) continue; // redirect stubs

	const path = relative(ROOT, file).split(sep).slice(0, -1).join('/');
	const page = path === '' ? '' : `${path}/`;
	const budget = BUDGETS.find((b) => b.test(page))!;
	const kb = css.length / KB;

	const s = stats.get(budget.kind) ?? { pages: 0, maxKb: 0, maxPage: '' };
	s.pages += 1;
	if (kb > s.maxKb) Object.assign(s, { maxKb: kb, maxPage: `/${page}` });
	stats.set(budget.kind, s);
	if (kb > budget.maxKb) overBudget.push(`/${page} (${Math.round(kb)} KB, ${budget.kind} budget ${budget.maxKb} KB)`);

	for (const leak of LEAKS) {
		if (css.includes(leak.selector) && !leak.allowed(page, html)) {
			leaks.set(leak.selector, [...(leaks.get(leak.selector) ?? []), `/${page}`]);
		}
	}
}

let hasErrors = false;
if (overBudget.length > 0) {
	hasErrors = true;
	console.error(
		`${overBudget.length} page(s) carry more inline CSS than their budget, e.g. ${overBudget.slice(0, 5).join(', ')}`
	);
}
for (const leak of LEAKS) {
	const pages = leaks.get(leak.selector);
	if (!pages) continue;
	hasErrors = true;
	console.error(
		`${leak.selector} (${leak.owner}) is in the CSS of ${pages.length} page(s) outside them, e.g. ${pages.slice(0, 5).join(', ')}`
	);
}

if (hasErrors) {
	console.error(`
A page over its budget, or carrying another section's styles, usually means a
component imported somewhere shared: Astro ships styles by import, not by what
renders. Check what the change imports in layouts and src/components/starlight/,
and whether it is now the only user of a component from a shared barrel such as
'@astrojs/starlight/components' (the bundler then moves that component's styles
into the page's own chunk, and every page importing the barrel receives the chunk).`);
	process.exit(1);
}

console.log(
	`✓ inline CSS within budget: ` +
		BUDGETS.filter((b) => stats.has(b.kind))
			.map((b) => `${b.kind} ≤ ${Math.round(stats.get(b.kind)!.maxKb)}/${b.maxKb} KB (${stats.get(b.kind)!.pages})`)
			.join(', ') +
		`; no section's styles on other pages.`
);
