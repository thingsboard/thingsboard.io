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
