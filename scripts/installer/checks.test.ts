import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { runFunction, runScript, type Result, type Scenario } from './harness.ts';

const nothingWritten = (r: Result) => assert.equal(existsSync(join(r.home, 'thingsboard')), false);

async function stops(args: string[], scenario: Scenario, ...messages: RegExp[]) {
	const r = await runScript(args, scenario);
	assert.notEqual(r.code, 0, r.stdout + r.stderr);
	for (const message of messages) assert.match(r.stderr, message);
	nothingWritten(r);
	assert.deepEqual(
		r.dockerCalls.filter((c) => /^(compose (pull|up|run|stop|down)|volume rm)/.test(c)),
		[]
	);
	return r;
}

describe('versions', { concurrency: true }, () => {
	for (const [installed, target, expected] of [
		['4.4.2', '4.4.2', 'same'],
		['4.4.2.0', '4.4.2', 'same'],
		['4.4.0.1', '4.4.2', 'update'],
		['4.4.2', '4.4.2.1', 'update'],
		['4.4.2', '4.4.10', 'update'],
		['4.4.2.1', '4.4.2', 'refuse-downgrade'],
		['4.4.10', '4.4.2', 'refuse-downgrade'],
		['4.5.0', '4.4.2', 'refuse-downgrade'],
		['4.4.2', '4.5.0', 'refuse-family'],
	])
		test(`decide_action ${installed} ${target}`, async () =>
			assert.equal((await runFunction(`decide_action ${installed} ${target}`)).stdout.trim(), expected));
});

describe('options', { concurrency: true }, () => {
	for (const [args, message] of [
		[['--prot', '9000'], /unknown option: --prot/i],
		[['--expose', 'domain'], /local or network/],
		[['--expose'], /--expose needs a value/],
		[['--port', '0'], /port/],
		[['--port', '70000'], /port/],
		[['--port', 'abc'], /port/],
		[['--version', '4.3.1'], /4\.4/],
		[['--version', '4.4.2;id'], /4\.4/],
		[['--dir', ''], /--dir needs a value/],
	] as [string[], RegExp][])
		test(`refuses ${args.join(' ')}`, async () => {
			const r = await stops([...args, '--yes'], {}, message);
			assert.deepEqual(r.dockerCalls, []);
		});

	test('--help explains and does nothing', async () => {
		const r = await runScript(['--help']);
		assert.equal(r.code, 0);
		assert.match(r.stdout, /--expose/);
		assert.deepEqual(r.dockerCalls, []);
	});

	test('no terminal and no --yes', async () => {
		const r = await stops([], {}, /--yes/);
		assert.deepEqual(r.dockerCalls, []);
	});
});

describe('.env', { concurrency: true }, () => {
	const edit = async (text: string, call: string) => {
		const file = join(mkdtempSync(join(tmpdir(), "tb it's ")), '.env');
		writeFileSync(file, text);
		const r = await runFunction(call.replace('FILE', '"$F"'), { env: { F: file } });
		return { r, file, lines: readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean) };
	};

	test('set_kv keeps other lines, also with CRLF and no final newline', async () => {
		const { lines, file } = await edit('A=1\r\n# note\r\nMINE=x', 'set_kv FILE A 2');
		assert.deepEqual(lines, ['A=2', '# note', 'MINE=x']);
		assert.equal(statSync(file).mode & 0o777, 0o600);
	});
	test('set_kv appends after a line without a newline', async () =>
		assert.deepEqual((await edit('MINE=x', 'set_kv FILE A 2')).lines, ['MINE=x', 'A=2']));
	test('read_kv', async () => {
		assert.equal((await edit('AB=0\nA="1"\r\n', 'read_kv FILE A')).r.stdout, '1\n');
		assert.equal((await edit('AB=0\n', 'read_kv FILE A')).r.stdout, '');
	});
});

describe('Docker', { concurrency: true }, () => {
	const missing = (rest: Scenario = {}): Scenario => ({ ...rest, commands: { docker: null, ...rest.commands } });
	const mac = { uname: 'case "$1" in -m) echo arm64 ;; -r) echo 24.0.0 ;; *) echo Darwin ;; esac' };

	for (const id of ['ubuntu', 'debian', 'raspbian', 'fedora', '"centos"', 'rhel'])
		test(`missing on ${id}`, () =>
			stops(['--yes'], missing({ osRelease: `NAME=x\nID=${id}\n` }), /curl -fsSL https:\/\/get\.docker\.com \| sudo sh/));
	for (const id of ['rocky', 'arch'])
		test(`missing on ${id}`, async () => {
			const r = await stops(['--yes'], missing({ osRelease: `ID=${id}\n` }), /docs\.docker\.com\/engine\/install/);
			assert.doesNotMatch(r.stderr, /get\.docker\.com/);
		});
	test('missing on WSL', () =>
		stops(
			['--yes'],
			missing({ commands: { uname: 'case "$1" in -m) echo x86_64 ;; -r) echo 5.15-microsoft-standard-WSL2 ;; *) echo Linux ;; esac' } }),
			/WSL integration/
		));
	test('missing on macOS with Homebrew', () =>
		stops(['--yes'], missing({ commands: { ...mac, brew: ':' } }), /brew install --cask docker-desktop/));
	test('missing on macOS without Homebrew', () =>
		stops(['--yes'], missing({ commands: mac }), /docs\.docker\.com\/desktop/, /orbstack\.dev/));
	test('stopped on Linux', () =>
		stops(['--yes'], { docker: { server: 'stopped' } }, /sudo systemctl start docker/));
	test('stopped on macOS', () =>
		stops(['--yes'], { docker: { server: 'stopped' }, commands: mac }, /open Docker Desktop/i));
	test('permission denied', () =>
		stops(['--yes'], { docker: { server: 'denied' } }, /usermod -aG docker/, /log in again/, /root/));
	test('no Compose', () =>
		stops(['--yes'], { docker: { compose: false } }, /docs\.docker\.com\/compose\/install/));
	test('snap', () =>
		stops(['--yes'], { binDir: 'snap/bin' }, /snap/));
	test('32-bit ARM', () =>
		stops(['--yes'], { commands: { uname: 'case "$1" in -m) echo armv7l ;; *) echo Linux ;; esac' } }, /64-bit/));
	test('Git Bash on Windows', () =>
		stops(['--yes'], { commands: { uname: 'echo MINGW64_NT-10.0' } }, /docker-windows/));
});

describe('ports, memory, disk', { concurrency: true }, () => {
	// Prints TCP or UDP listeners the way `ss -Hltnp` and `ss -Hlunp` do.
	const ss = (tcp: string, udp = '') => `case "$1" in *t*) printf '${tcp}' ;; *) printf '${udp}' ;; esac`;
	const java = 'LISTEN 0 100 0.0.0.0:8080 0.0.0.0:* users:(("java",pid=7,fd=9))\\n';
	const coap = 'UNCONN 0 0 *:5685 *:*\\n';

	test('lists all busy ports at once', () =>
		stops(['--yes'], { commands: { ss: ss(java, coap) } }, /8080\/tcp java/, /5685\/udp/, /--port/));
	test('--port avoids the conflict', async () => {
		const r = await runScript(['--yes', '--port', '9000'], { commands: { ss: ss(java) } });
		assert.equal(r.code, 0, r.stderr);
	});
	test('a listener on another address does not block local mode', async () => {
		const other = { commands: { ss: ss('LISTEN 0 9 192.168.1.10:1883 0.0.0.0:*\\n') } };
		assert.equal((await runScript(['--yes'], other)).code, 0);
		await stops(['--yes', '--expose', 'network'], other, /1883\/tcp/);
	});
	test('macOS uses lsof', () =>
		stops(
			['--yes'],
			{
				commands: {
					uname: 'case "$1" in -m) echo arm64 ;; *) echo Darwin ;; esac',
					ss: null,
					lsof: 'case "$*" in *TCP*) printf "COMMAND PID USER FD TYPE DEVICE SIZE/OFF NODE NAME\\nnode 5 me 20u IPv4 0x1 0t0 TCP *:7070 (LISTEN)\\n" ;; esac',
				},
			},
			/7070\/tcp node/
		));
	test('no tool to look at ports', async () =>
		assert.equal((await runScript(['--yes'], { commands: { ss: null } })).code, 0));
	test('little memory only warns', async () => {
		const r = await runScript(['--yes'], { docker: { memory: 2e9 } });
		assert.equal(r.code, 0);
		assert.match(r.stderr, /4 GB/);
	});
	test('little disk space only warns', async () => {
		const r = await runScript(['--yes'], {
			commands: { df: 'printf "F B U Available C M\\n/dev/sda 9 9 5000000 9%% /\\n"' },
		});
		assert.equal(r.code, 0);
		assert.match(r.stderr, /10 GB/);
	});
});
