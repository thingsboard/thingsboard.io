import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { isSwitchedOff, pruneBuiltPages } from './prune-scoped-css.ts';

const A = 'astro-aaaaaaaa';
const B = 'astro-bbbbbbbb';
const C = 'astro-cccccccc';
const rule = (name: string) => `.x:where(.${name}){c:d}`;
const sheet = rule(A) + rule(B) + rule(C);
const page = (body: string, css = sheet) => `<html><head><style>${css}</style></head><body>${body}</body></html>`;

function build(files: Record<string, string>): { dir: string; read: (path: string) => string } {
	const dir = mkdtempSync(join(tmpdir(), 'prune-css-'));
	for (const [path, text] of Object.entries(files)) {
		mkdirSync(dirname(join(dir, path)), { recursive: true });
		writeFileSync(join(dir, path), text);
	}
	return { dir, read: (path) => readFileSync(join(dir, path), 'utf8') };
}

test('PRUNE_CSS switches the step off with 0, false or off', () => {
	for (const flag of ['0', 'false', 'FALSE', 'off', 'Off']) assert.equal(isSwitchedOff(flag), true, flag);
	for (const flag of [undefined, '', '1', 'true', 'on']) assert.equal(isSwitchedOff(flag), false, String(flag));
});

test('prunes every page of a build, in nested folders too', (t) => {
	const { dir, read } = build({
		'index.html': page(`<i class="${A}"></i>`),
		'docs/guide/index.html': page(`<i class="${B}"></i>`),
		'plain/index.html': page('<p>x</p>', '.plain{c:d}'),
	});
	t.after(() => rmSync(dir, { recursive: true }));

	const result = pruneBuiltPages(dir);
	assert.equal(read('index.html'), page(`<i class="${A}"></i>`, rule(A)));
	assert.equal(read('docs/guide/index.html'), page(`<i class="${B}"></i>`, rule(B)));
	assert.equal(read('plain/index.html'), page('<p>x</p>', '.plain{c:d}'));
	assert.deepEqual(result, { pages: 2, removedBytes: 4 * rule(A).length, keptClasses: [] });
});

test('a class named in a .js, .mjs or .json file stays on every page', (t) => {
	const { dir, read } = build({
		'index.html': page('<p>x</p>'),
		'_astro/card.js': `el.className = "x ${A}";`,
		'_astro/worker.mjs': `const c = '${B}';`,
		'data/cards.json': `{"html":"<i class=\\"${C}\\"></i>"}`,
	});
	t.after(() => rmSync(dir, { recursive: true }));

	assert.deepEqual(pruneBuiltPages(dir), { pages: 0, removedBytes: 0, keptClasses: [A, B, C] });
	assert.equal(read('index.html'), page('<p>x</p>'));
});

test('a class named only in another kind of file does not stay', (t) => {
	const { dir, read } = build({
		'index.html': page('<p>x</p>'),
		'partials/card.txt': `<i class="${A}"></i>`,
		'feed.xml': `<i class="${B}"/>`,
	});
	t.after(() => rmSync(dir, { recursive: true }));

	pruneBuiltPages(dir);
	assert.equal(read('index.html'), '<html><head></head><body><p>x</p></body></html>');
});

test('counts removed CSS in bytes', (t) => {
	const arrow = `.y:where(.${B})::after{content:"→"}`;
	const { dir } = build({ 'index.html': page(`<i class="${A}"></i>`, rule(A) + arrow) });
	t.after(() => rmSync(dir, { recursive: true }));

	assert.equal(pruneBuiltPages(dir).removedBytes, arrow.length + 2);
});
