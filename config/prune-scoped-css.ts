/**
 * Drops, from one built page, the scoped CSS of components that are not on that page.
 *
 * Astro inlines a component's styles on every page whose import graph reaches the component, rendered
 * there or not. Every element a component renders carries the component's own class (`astro-` plus 8
 * characters), and every scoped selector requires it (`:where(.astro-…)`). So when that class is nowhere
 * in the page, the rule cannot match and is safe to remove.
 *
 * A rule is kept when its class is in the page's markup (templates and inline scripts included) or in
 * any script or data file of the build, which covers markup added at runtime. Unscoped rules are never touched.
 */

/** A component's scope class. `astro-tutorial` and other longer names do not match. */
const SCOPE_CLASS = /astro-[a-z0-9]{8}(?![\w-])/g;
const STYLE_BLOCK = /(<style\b[^>]*>)([\s\S]*?)(<\/style>)/g;
/** At-rules that hold a list of rules. Other at-rules (`@keyframes`, `@font-face`, …) are copied as they are. */
const GROUPING_AT_RULE = /^@(media|supports|container|layer|scope|starting-style)\b/;

export function scopeClassesIn(text: string): Set<string> {
	return new Set(text.match(SCOPE_CLASS) ?? []);
}

export interface PruneResult {
	html: string;
	removedBytes: number;
}

/** A style block seen before: the scope classes it names, and its pruned text for each set of them on a page. */
interface SeenBlock {
	classes: string[];
	pruned: Map<string, string | null>;
}

/**
 * Returns the function that prunes one page. Pages share a handful of style blocks, and a block's result
 * depends only on which of its own scope classes the page has, so each such result is worked out once.
 *
 * `scriptClasses`: scope classes named in the site's script and data files; their rules stay on every page.
 */
export function createCssPruner(scriptClasses: ReadonlySet<string>): (html: string) => PruneResult {
	const seen = new Map<string, SeenBlock>();

	return (html) => {
		if (!html.includes(':where(.astro-')) return { html, removedBytes: 0 };

		const present = scopeClassesIn(html.replace(STYLE_BLOCK, ''));
		for (const name of scriptClasses) present.add(name);

		let removedBytes = 0;
		const out = html.replace(STYLE_BLOCK, (whole, open: string, css: string, close: string) => {
			if (!css.includes(':where(.astro-')) return whole;

			let block = seen.get(css);
			if (!block) {
				block = { classes: [...scopeClassesIn(css)].sort(), pruned: new Map() };
				seen.set(css, block);
			}
			const key = block.classes.filter((name) => present.has(name)).join(' ');
			let pruned = block.pruned.get(key);
			if (pruned === undefined) {
				pruned = pruneRules(css, present);
				block.pruned.set(key, pruned);
			}

			// `null`: the sheet did not parse the way this file expects, so leave it alone.
			if (pruned === null || pruned.length === css.length) return whole;
			removedBytes += css.length - pruned.length;
			return pruned.trim() === '' ? '' : open + pruned + close;
		});
		return { html: out, removedBytes };
	};
}

/** Index just past the string, comment or `url(…)` that starts at `i`, or `i` when none starts there. */
function skipOpaque(css: string, i: number): number {
	const ch = css[i];
	if (ch === '"' || ch === "'") {
		for (let j = i + 1; j < css.length; j++) {
			if (css[j] === '\\') j++;
			else if (css[j] === ch) return j + 1;
		}
		return css.length;
	}
	if (ch === '/' && css[i + 1] === '*') {
		const end = css.indexOf('*/', i + 2);
		return end < 0 ? css.length : end + 2;
	}
	if (ch === 'u' && css.startsWith('url(', i) && css[i + 4] !== '"' && css[i + 4] !== "'") {
		const end = css.indexOf(')', i + 4);
		return end < 0 ? css.length : end + 1;
	}
	return i;
}

/** Index of the `}` that closes the block opened at `open`, or -1. */
function matchingBrace(css: string, open: number): number {
	let depth = 0;
	for (let i = open; i < css.length; i++) {
		const next = skipOpaque(css, i);
		if (next !== i) {
			i = next - 1;
			continue;
		}
		if (css[i] === '{') depth++;
		else if (css[i] === '}' && --depth === 0) return i;
	}
	return -1;
}

function pruneRules(css: string, present: ReadonlySet<string>): string | null {
	let out = '';
	let start = 0;
	for (let i = 0; i < css.length; i++) {
		const next = skipOpaque(css, i);
		if (next !== i) {
			i = next - 1;
			continue;
		}
		const ch = css[i];
		if (ch === '}') return null;
		if (ch === ';') {
			// A statement with no block, such as `@layer a, b;`.
			out += css.slice(start, i + 1);
			start = i + 1;
			continue;
		}
		if (ch !== '{') continue;

		const close = matchingBrace(css, i);
		if (close < 0) return null;
		const head = css.slice(start, i);
		const prelude = head.trim();

		if (GROUPING_AT_RULE.test(prelude)) {
			const inner = pruneRules(css.slice(i + 1, close), present);
			if (inner === null) return null;
			// An empty `@layer` block still sets the layer order, so it stays.
			if (inner.trim() !== '' || prelude.startsWith('@layer')) out += `${head}{${inner}}`;
		} else if (prelude.startsWith('@') || !isAbsent(prelude, present)) {
			out += css.slice(start, close + 1);
		}
		start = close + 1;
		i = close;
	}
	return out + css.slice(start);
}

/** True when every selector in the list requires a scope class the page does not have. */
function isAbsent(selectorList: string, present: ReadonlySet<string>): boolean {
	return splitSelectors(selectorList).every((selector) => {
		// A class inside `:not(…)` is not required, so it must not count.
		const required = stripNot(selector).match(SCOPE_CLASS);
		return required !== null && required.some((name) => !present.has(name));
	});
}

function splitSelectors(list: string): string[] {
	const parts: string[] = [];
	let depth = 0;
	let start = 0;
	for (let i = 0; i < list.length; i++) {
		const next = skipOpaque(list, i);
		if (next !== i) {
			i = next - 1;
			continue;
		}
		const ch = list[i];
		if (ch === '(' || ch === '[') depth++;
		else if (ch === ')' || ch === ']') depth--;
		else if (ch === ',' && depth === 0) {
			parts.push(list.slice(start, i));
			start = i + 1;
		}
	}
	parts.push(list.slice(start));
	return parts;
}

function stripNot(selector: string): string {
	let out = '';
	for (let i = 0; i < selector.length; i++) {
		if (!selector.startsWith(':not(', i)) {
			out += selector[i];
			continue;
		}
		let depth = 0;
		let j = i + 4;
		for (; j < selector.length; j++) {
			if (selector[j] === '(') depth++;
			else if (selector[j] === ')' && --depth === 0) break;
		}
		i = j;
	}
	return out;
}
