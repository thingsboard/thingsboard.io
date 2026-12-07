import assert from 'node:assert/strict';
import { test } from 'node:test';
import { styleBlocks } from './style-blocks.ts';

/** The CSS text of each style element found. */
const css = (html: string): string[] => styleBlocks(html).map((b) => html.slice(b.start, b.end));
/** Each style element found, tags included. */
const elements = (html: string): string[] => styleBlocks(html).map((b) => html.slice(b.tagStart, b.tagEnd));

test('finds each style element and its text', () => {
	const html = '<head><style>a{b:c}</style><title>t</title><style media="print">d{e:f}</style></head>';
	assert.deepEqual(css(html), ['a{b:c}', 'd{e:f}']);
	assert.deepEqual(elements(html), ['<style>a{b:c}</style>', '<style media="print">d{e:f}</style>']);
});

test('a ">" inside a quoted attribute does not end the tag', () => {
	assert.deepEqual(css('<style media="(width>1px)" data-x=\'>\'>a{b:c}</style>'), ['a{b:c}']);
	assert.deepEqual(css('<div title="a > b"><style>a{b:c}</style></div>'), ['a{b:c}']);
});

test('tag names match in any case', () => {
	assert.deepEqual(css('<STYLE>a{b:c}</STYLE><Script>"<style>x</style>"</SCRIPT>'), ['a{b:c}']);
});

test('the text "<style>" in an attribute is not an element', () => {
	const html = '<pre data-code="<style>"></pre><p class="x">text</p><style>a{b:c}</style>';
	assert.deepEqual(css(html), ['a{b:c}']);
});

test('the text "<style>" in a script, a textarea or a comment is not an element', () => {
	assert.deepEqual(css('<script>const s = "<style>x{}</style>";</script><style>a{b:c}</style>'), ['a{b:c}']);
	assert.deepEqual(css('<textarea><style>x{}</style></textarea><style>a{b:c}</style>'), ['a{b:c}']);
	assert.deepEqual(css('<!-- <style>x{}</style> --><style>a{b:c}</style>'), ['a{b:c}']);
});

test('a "<" that starts no tag is skipped', () => {
	assert.deepEqual(css('<p>a < b and "c</p><style>a{b:c}</style>'), ['a{b:c}']);
});

test('other tags that start with "s" or "t" are not raw text', () => {
	assert.deepEqual(css('<span>x</span><table><tr><td>y</td></tr></table><styled-x></styled-x><style>a{b:c}</style>'), [
		'a{b:c}',
	]);
});

test('a style element inside an svg counts', () => {
	assert.deepEqual(css('<svg><style>.a{fill:red}</style><path/></svg>'), ['.a{fill:red}']);
});

test('an element that never closes yields nothing', () => {
	assert.deepEqual(css('<style>a{b:c}'), []);
	assert.deepEqual(css('<style>a{b:c}</style><script>never closed<style>x{}</style>'), ['a{b:c}']);
});

test('a page with no tags or no styles yields nothing', () => {
	assert.deepEqual(css(''), []);
	assert.deepEqual(css('plain text'), []);
	assert.deepEqual(css('<p>text</p>'), []);
});
