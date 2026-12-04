/**
 * Drops, from one built page, the scoped CSS of components that are not on that page.
 *
 * Astro inlines a component's styles on every page that imports it, rendered there or not. Every scoped
 * selector requires the component's own class (`:where(.astro-…)`), which every element the component
 * renders carries. When that class is nowhere in the page, the rule cannot match.
 *
 * A rule stays when its class is in the page's markup or in a script or data file of the build, which
 * covers markup added at runtime. Unscoped rules are never touched.
 */

/** `astro-` plus 8 characters. Longer names such as `astro-tutorial` do not match. */
const SCOPE_CLASS = /astro-[a-z0-9]{8}(?![\w-])/g;
const SCOPED = ':where(.astro-';
/** At-rules that hold a list of rules. Others (`@keyframes`, `@font-face`, …) are copied as they are. */
const GROUPING_AT_RULE = /^@(media|supports|container|layer|scope|starting-style)\b/;

export function scopeClassesIn(text: string): Set<string> {
	return new Set(text.match(SCOPE_CLASS) ?? []);
}

/** Elements whose content is text, not markup. */
const RAW_TEXT_TAG = /^<(style|script|textarea)(?=[\s/>])/i;
const CLOSING_TAG: Record<string, RegExp> = {
	style: /<\/style/gi,
	script: /<\/script/gi,
	textarea: /<\/textarea/gi,
};

export interface StyleBlock {
	/** Where the CSS text starts and ends in the page. */
	start: number;
	end: number;
	/** Where the whole element, tags included, starts and ends. */
	tagStart: number;
	tagEnd: number;
}

/** Index just past the `>` that ends the tag starting at `from`. A `>` inside a quoted attribute does not count. */
function tagEnd(html: string, from: number): number {
	for (let i = from; i < html.length; i++) {
		const ch = html[i];
		if (ch === '>') return i + 1;
		if (ch === '"' || ch === "'") {
			const close = html.indexOf(ch, i + 1);
			if (close < 0) return html.length;
			i = close;
		}
	}
	return html.length;
}

/**
 * The page's real `<style>` elements. The text `<style>` inside an attribute, a comment, a script or a
 * textarea is not one.
 */
export function styleBlocks(html: string): StyleBlock[] {
	const blocks: StyleBlock[] = [];
	let i = html.indexOf('<');
	while (i >= 0) {
		if (html.startsWith('<!--', i)) {
			const close = html.indexOf('-->', i + 4);
			if (close < 0) break;
			i = html.indexOf('<', close + 3);
			continue;
		}
		// A `<` that starts no tag, as in `a < b`.
		if (!/[a-zA-Z/]/.test(html[i + 1] ?? '')) {
			i = html.indexOf('<', i + 1);
			continue;
		}
		const openEnd = tagEnd(html, i + 1);
		const first = html[i + 1];
		const name =
			first === 's' || first === 't' || first === 'S' || first === 'T'
				? RAW_TEXT_TAG.exec(html.slice(i, i + 10))?.[1].toLowerCase()
				: undefined;
		if (!name) {
			i = html.indexOf('<', openEnd);
			continue;
		}
		const closing = CLOSING_TAG[name];
		closing.lastIndex = openEnd;
		const close = closing.exec(html)?.index ?? -1;
		if (close < 0) break;
		const closeEnd = tagEnd(html, close);
		if (name === 'style') blocks.push({ start: openEnd, end: close, tagStart: i, tagEnd: closeEnd });
		i = html.indexOf('<', closeEnd);
	}
	return blocks;
}

export interface PruneResult {
	html: string;
	removedBytes: number;
}

interface SeenBlock {
	/** The scope classes the block names. */
	classes: string[];
	/** The pruned text, by which of those classes the page has. `null`: the block did not parse. */
	pruned: Map<string, string | null>;
}

/**
 * Returns the function that prunes one page. Pages share a handful of style blocks, and a block's result
 * depends only on which of its scope classes the page has, so each result is worked out once.
 *
 * `keptClasses`: scope classes whose rules stay on every page.
 */
export function createCssPruner(keptClasses: ReadonlySet<string>): (html: string) => PruneResult {
	const seen = new Map<string, SeenBlock>();

	return (html) => {
		if (!html.includes(SCOPED)) return { html, removedBytes: 0 };
		const blocks = styleBlocks(html);

		let markup = '';
		let from = 0;
		for (const block of blocks) {
			markup += html.slice(from, block.start);
			from = block.end;
		}
		const present = scopeClassesIn(markup + html.slice(from));
		for (const name of keptClasses) present.add(name);

		let out = '';
		let removedBytes = 0;
		from = 0;
		for (const block of blocks) {
			const css = html.slice(block.start, block.end);
			if (!css.includes(SCOPED)) continue;

			let known = seen.get(css);
			if (!known) {
				known = { classes: [...scopeClassesIn(css)].sort(), pruned: new Map() };
				seen.set(css, known);
			}
			const key = known.classes.filter((name) => present.has(name)).join(' ');
			let pruned = known.pruned.get(key);
			if (pruned === undefined) {
				pruned = pruneRules(css, present);
				known.pruned.set(key, pruned);
			}
			if (pruned === null || pruned.length === css.length) continue;

			removedBytes += css.length - pruned.length;
			if (pruned.trim() === '') {
				out += html.slice(from, block.tagStart);
				from = block.tagEnd;
			} else {
				out += html.slice(from, block.start) + pruned;
				from = block.end;
			}
		}
		return removedBytes === 0 ? { html, removedBytes } : { html: out + html.slice(from), removedBytes };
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
			// A statement with no block: `@layer a, b;`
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

/** Every selector in the list requires a scope class the page does not have. */
function isAbsent(selectorList: string, present: ReadonlySet<string>): boolean {
	return splitSelectors(selectorList).every((selector) => {
		// A class inside `:not(…)` is not required.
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
