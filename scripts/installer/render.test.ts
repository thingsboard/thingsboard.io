import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { PE_FULL_VER } from '../../src/data/versions.ts';
import { renderInstaller } from '../../src/installer/render.ts';

const compose = readFileSync(new URL('../../src/installer/docker-compose.yml', import.meta.url), 'utf8');

/** The `ports` entries of a service, read by indentation: the repo has no YAML parser. */
function portsOf(service: string): string[] {
	const block = compose.match(new RegExp(`^  ${service}:\\n((?:    .*\\n)+)`, 'm'))?.[1];
	assert.ok(block, `no service ${service}`);
	const list = block.match(/^    ports:\n((?: {6}- .*\n)+)/m)?.[1] ?? '';
	return [...list.matchAll(/- "(.*)"/g)].map((m) => m[1]);
}

test('fills every placeholder', () =>
	assert.equal(renderInstaller('v=@@TB_VERSION@@\n@@COMPOSE@@', 'services: {}'), `v=${PE_FULL_VER}\nservices: {}`));

test('fails on an unknown placeholder', () => assert.throws(() => renderInstaller('@@NOPE@@', ''), /@@NOPE@@/));

test('keeps $ sequences of the compose file', () =>
	assert.equal(renderInstaller('@@COMPOSE@@', "a: ${X} $& $'"), "a: ${X} $& $'"));

test('compose: database and reports publish nothing', () => {
	assert.deepEqual(portsOf('postgres'), []);
	assert.deepEqual(portsOf('tb-web-report'), []);
});

test('compose: every ThingsBoard port has a bind address', () => {
	assert.ok(portsOf('thingsboard').length > 0);
	portsOf('thingsboard').forEach((p) => assert.match(p, /^\$\{TB_(UI|DEVICE)_BIND\}:/));
});
