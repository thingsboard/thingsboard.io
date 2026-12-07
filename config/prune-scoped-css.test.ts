import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCssPruner, pruneRules, scopeClassesIn } from './prune-scoped-css.ts';

// Two components: A is on the page, B is not.
const A = 'astro-aaaaaaaa';
const B = 'astro-bbbbbbbb';
const a = `:where(.${A})`;
const b = `:where(.${B})`;
const onPage = new Set([A]);
const prune = (css: string, present: ReadonlySet<string> = onPage) => pruneRules(css, present);

test('scopeClassesIn reads scope classes only', () => {
	assert.deepEqual([...scopeClassesIn(`<i class="x ${A} astro-island astro-aaaaaaaa9"></i>.y${b}{}`)].sort(), [A, B]);
});

test('drops the rules of a component that is not on the page', () => {
	assert.equal(prune(`.x${a}{c:d}.y${b}{e:f}.z${a}{g:h}`), `.x${a}{c:d}.z${a}{g:h}`);
});

test('leaves unscoped rules alone', () => {
	const css = `:root{--x:1}.plain{c:d}.sl-markdown-content .y{e:f}html{g:h}`;
	assert.equal(prune(css, new Set()), css);
});

test('keeps a selector list while any selector in it can still match', () => {
	const css = `.x${a},.y${b}{c:d}.plain,.y${b}{e:f}`;
	assert.equal(prune(css), css);
	assert.equal(prune(`.y${b},.z${b}{c:d}`), '');
});

test('a comma inside :is() or an attribute does not split the list', () => {
	const css = `.y${b}:is(.p,.q){c:d}.y${b}[title="a,b"]{e:f}`;
	assert.equal(prune(css), '');
	assert.equal(prune(css, new Set([B])), css);
});

test('a class in one alternative of :is() or :where() is not required', () => {
	const css = `:is(.plain,.y${b}){c:d}.p :where(.q,.y${b}) .r{e:f}`;
	assert.equal(prune(css), css);
	assert.equal(prune(`:is(.y${b}) .r{c:d}.y${b}:is(.p,.q){e:f}`), '');
});

test('a class inside :not() is not required', () => {
	const css = `.plain:not(.y${b}){c:d}`;
	assert.equal(prune(css), css);
	assert.equal(prune(`.y${b}:not(.plain){c:d}`), '');
});

test('keeps rules under a theme or state ancestor when the component is on the page', () => {
	const css = `:root[data-theme=dark] .x${a}{c:d}html:has(.open) .x${a}:hover{e:f}`;
	assert.equal(prune(css), css);
	assert.equal(prune(css, new Set()), '');
});

test('keeps a rule that reaches unscoped children of a component on the page', () => {
	const css = `.x${a} .child svg{c:d}`;
	assert.equal(prune(css), css);
});

test('prunes inside grouping at-rules and removes the ones left empty', () => {
	assert.equal(prune(`@media (width>=50rem){.x${a}{c:d}.y${b}{e:f}}`), `@media (width>=50rem){.x${a}{c:d}}`);
	assert.equal(prune(`@media print{.y${b}{e:f}}.x${a}{c:d}`), `.x${a}{c:d}`);
	assert.equal(prune(`@supports (display:grid){@media print{.y${b}{e:f}}}`), '');
	assert.equal(prune(`@container (width>1px){.y${b}{e:f}}@starting-style{.y${b}{e:f}}`), '');
});

test('keeps an emptied @layer block and layer statements, which set the layer order', () => {
	assert.equal(prune(`@layer starlight.components{.y${b}{e:f}}`), '@layer starlight.components{}');
	assert.equal(prune(`@layer a, b;.y${b}{e:f}@layer a{.x${a}{c:d}}`), `@layer a, b;@layer a{.x${a}{c:d}}`);
});

test('copies other at-rules as they are', () => {
	const css = `@keyframes spin{from{rotate:0}to{rotate:1turn}}@font-face{font-family:X;src:url(x.woff2)}@property --p{syntax:"<color>";inherits:true;initial-value:red}@page{margin:1cm}`;
	assert.equal(prune(`${css}.y${b}{animation:spin 1s}`), css);
});

test('a nested rule goes with its parent', () => {
	assert.equal(prune(`.y${b}{c:d;&:hover{e:f}@media print{g:h}}.x${a}{i:j;&:hover{k:l}}`), `.x${a}{i:j;&:hover{k:l}}`);
});

test('braces in strings, comments and url() do not end a rule', () => {
	const kept = `.x${a}::after{content:"}"}/* } */.x${a}{background:url(data:image/svg+xml,{})}`;
	assert.equal(prune(`${kept}.y${b}::before{content:'{'}`), kept);
});

test('a comment in front of a dropped rule goes with it', () => {
	assert.equal(prune(`.x${a}{c:d}/* about y */.y${b}{e:f}`), `.x${a}{c:d}`);
});

test('keeps whitespace and comments of a sheet that is not minified', () => {
	const css = `\n/* a */\n.x${a} {\n\tc: d;\n}\n\n.y${b} {\n\te: f;\n}\n`;
	assert.equal(prune(css), `\n/* a */\n.x${a} {\n\tc: d;\n}\n`);
});

test('gives up on a sheet with unbalanced braces', () => {
	assert.equal(prune(`.y${b}{c:d`), null);
	assert.equal(prune(`.y${b}{c:d}}`), null);
});

const page = (body: string, ...sheets: string[]) =>
	`<html><head>${sheets.map((s) => `<style>${s}</style>`).join('')}</head><body>${body}</body></html>`;

test('prunes a page by the classes in its markup', () => {
	const html = page(`<div class="x ${A}"></div>`, `.x${a}{c:d}.y${b}{e:f}`);
	const result = createCssPruner(new Set())(html);
	assert.equal(result.html, page(`<div class="x ${A}"></div>`, `.x${a}{c:d}`));
	assert.equal(result.removedBytes, `.y${b}{e:f}`.length);
});

test('returns the page untouched when there is nothing to remove', () => {
	const pruner = createCssPruner(new Set());
	for (const html of [
		page('<p>x</p>', '.plain{c:d}'),
		page(`<i class="${A}"></i>`, `.x${a}{c:d}`),
		'<p>no styles</p>',
	]) {
		assert.deepEqual(pruner(html), { html, removedBytes: 0 });
	}
});

test('a class in a template, an inline script or an attribute counts as on the page', () => {
	const sheet = `.y${b}{e:f}`;
	const pruner = createCssPruner(new Set());
	for (const body of [
		`<template><li class="y ${B}"></li></template>`,
		`<script>el.className = 'y ${B}';</script>`,
		`<a data-caption="&lt;b class=&quot;${B}&quot;&gt;"></a>`,
	]) {
		assert.equal(pruner(page(body, sheet)).removedBytes, 0, body);
	}
});

test('a class named only in another style block does not count', () => {
	const result = createCssPruner(new Set())(page('<p>x</p>', `.y${b}{e:f}`, `.z${b}{g:h}.plain{i:j}`));
	assert.equal(result.html, '<html><head><style>.plain{i:j}</style></head><body><p>x</p></body></html>');
});

test('the classes named in scripts and data files stay on every page', () => {
	const html = page('<p>x</p>', `.x${a}{c:d}.y${b}{e:f}`);
	assert.equal(createCssPruner(new Set([B]))(html).html, page('<p>x</p>', `.y${b}{e:f}`));
});

test('removes a style element left empty, keeps its neighbours', () => {
	const result = createCssPruner(new Set())(page('<p>x</p>', '.plain{c:d}', `.y${b}{e:f}`, '.other{g:h}'));
	assert.equal(result.html, page('<p>x</p>', '.plain{c:d}', '.other{g:h}'));
});

test('leaves a sheet it cannot parse, and still prunes the others', () => {
	const broken = `.y${b}{c:d`;
	const result = createCssPruner(new Set())(page('<p>x</p>', broken, `.y${b}{e:f}.plain{g:h}`));
	assert.equal(result.html, page('<p>x</p>', broken, '.plain{g:h}'));
});

test('ignores the text "<style>" outside a style element', () => {
	const body = `<pre data-code="<style>"></pre><div class="x ${A}"></div>`;
	const result = createCssPruner(new Set())(page(body, `.x${a}{c:d}.y${b}{e:f}`) + `<style>.z${a}{g:h}</style>`);
	assert.equal(result.html, page(body, `.x${a}{c:d}`) + `<style>.z${a}{g:h}</style>`);
});

test('one pruner gives each page its own result for a shared sheet', () => {
	const sheet = `.x${a}{c:d}.y${b}{e:f}`;
	const pruner = createCssPruner(new Set());
	const withA = pruner(page(`<i class="${A}"></i>`, sheet));
	const withB = pruner(page(`<i class="${B}"></i>`, sheet));
	const withBoth = pruner(page(`<i class="${A}"></i><i class="${B}"></i>`, sheet));
	const withAAgain = pruner(page(`<b class="${A}"></b>`, sheet));
	assert.equal(withA.html, page(`<i class="${A}"></i>`, `.x${a}{c:d}`));
	assert.equal(withB.html, page(`<i class="${B}"></i>`, `.y${b}{e:f}`));
	assert.equal(withBoth.removedBytes, 0);
	assert.equal(withAAgain.html, page(`<b class="${A}"></b>`, `.x${a}{c:d}`));
});
