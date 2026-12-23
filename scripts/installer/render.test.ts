import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PE_FULL_VER } from '../../src/data/versions.ts';
import { renderInstaller } from '../../src/installer/render.ts';
import { portsOf } from './harness.ts';

test('fills every placeholder', () =>
	assert.equal(renderInstaller('v=@@TB_VERSION@@\n@@COMPOSE@@', 'services: {}'), `v=${PE_FULL_VER}\nservices: {}`));

test('fails on an unknown placeholder', () => assert.throws(() => renderInstaller('@@NOPE@@', ''), /@@NOPE@@/));

test('keeps $ sequences of the compose file', () =>
	assert.equal(renderInstaller('@@COMPOSE@@', "a: ${X} $& $'"), "a: ${X} $& $'"));

// Cloudflare Pages compares the path exactly, and nothing else adds the slash to an address without a page.
test('/install leads to the script, with and without a slash', () => {
	const rules = readFileSync(new URL('../../public/_redirects', import.meta.url), 'utf8').split('\n');
	for (const path of ['/install', '/install/']) assert.ok(rules.includes(`${path} /install.sh 301`), path);
});

test('compose: database and reports publish nothing', () => {
	assert.deepEqual(portsOf('postgres'), []);
	assert.deepEqual(portsOf('tb-web-report'), []);
});

test('compose: every ThingsBoard port has a bind address', () => {
	assert.ok(portsOf('thingsboard').length > 0);
	portsOf('thingsboard').forEach((p) => assert.match(p, /^\$\{TB_(UI|DEVICE)_BIND\}:/));
});
