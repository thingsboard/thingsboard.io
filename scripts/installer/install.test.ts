import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { setTimeout } from 'node:timers/promises';
import { compose, runScript, script, VERSION, type Result, type Scenario } from './harness.ts';

const VOLUMES = ['tb-installer-postgres-data', 'tb-installer-license-data'];

/** Docker calls that change something. */
const changes = (r: Result) => r.dockerCalls.filter((c) => /^(compose (pull|up|run|stop|down)|volume rm)/.test(c));
const env = (version: string, rest = '') =>
	`TB_VERSION=${version}\nTB_EXPOSE=local\nTB_UI_BIND=127.0.0.1\nTB_UI_PORT=8080\nTB_DEVICE_BIND=127.0.0.1\nTB_POSTGRES_PASSWORD=secret\n${rest}`;

/** Docker calls that lose data. */
const removals = (r: Result) => r.dockerCalls.filter((c) => /^(compose down|volume rm)/.test(c));

/** An earlier installation in ~/thingsboard. */
const installed = (version = VERSION, rest: Scenario = {}): Scenario => ({
	...rest,
	docker: { volumes: VOLUMES, running: true, ...rest.docker },
	files: {
		'.installer': 'FORMAT=1\nDB_INITIALIZED=1\n',
		'.env': env(version),
		'docker-compose.yml': 'old',
		...rest.files,
	},
});
const ok = (r: Result) => assert.equal(r.code, 0, r.stdout + r.stderr);

describe('first install', { concurrency: true }, () => {
	test('order, files and permissions', async () => {
		const r = await runScript(['--yes']);
		ok(r);
		assert.deepEqual(changes(r), [
			`compose pull #${VERSION}`,
			`compose up -d postgres #${VERSION}`,
			`compose run --rm -T -e INSTALL_TB=true thingsboard #${VERSION}`,
			`compose up -d #${VERSION}`,
		]);
		assert.match(r.file('.installer'), /^DB_INITIALIZED=1$/m);
		assert.equal(r.file('docker-compose.yml'), compose);
		assert.match(r.file('.env'), /^TB_POSTGRES_PASSWORD=[0-9a-f]{48}$/m);
		assert.match(r.file('.env'), /^TB_UI_BIND=127\.0\.0\.1$/m);
		assert.equal(statSync(join(r.home, 'thingsboard/.env')).mode & 0o777, 0o600);
		assert.doesNotMatch(r.stdout + r.stderr, new RegExp(r.file('.env').match(/PASSWORD=(.*)/)![1]));
	});

	test('a password without openssl', async () => {
		const r = await runScript(['--yes'], { commands: { openssl: null } });
		ok(r);
		assert.match(r.file('.env'), /^TB_POSTGRES_PASSWORD=[0-9a-f]{48}$/m);
	});

	test('variables of the shell do not reach Compose', async () => {
		const r = await runScript(['--yes'], {
			env: {
				TB_POSTGRES_PASSWORD: 'leaked',
				COMPOSE_FILE: '/x.yml',
				TB_UI_BIND: '0.0.0.0',
				TB_EXPOSE: 'network',
				TB_INTEGRATIONS_PORT: '9999',
			},
		});
		ok(r);
		assert.doesNotMatch(r.file('.env'), /leaked|0\.0\.0\.0|network|9999/);
		assert.deepEqual(
			r.dockerCalls.filter((c) => c.includes('LEAKED')),
			[]
		);
	});

	test('questions: network', async () => {
		const r = await runScript([], { answers: '2\n' });
		ok(r);
		assert.match(r.file('.env'), /^TB_EXPOSE=network$/m);
		assert.match(r.file('.env'), /^TB_UI_BIND=0\.0\.0\.0$/m);
		assert.match(r.file('.env'), /^TB_DEVICE_BIND=0\.0\.0\.0$/m);
	});
	test('questions: Enter means only this computer', async () => {
		const r = await runScript([], { answers: '\n' });
		ok(r);
		assert.match(r.file('.env'), /^TB_EXPOSE=local$/m);
	});

	test('a failed pull leaves nothing behind', async () => {
		const r = await runScript(['--yes'], { docker: { pull: 'fail' } });
		assert.notEqual(r.code, 0);
		assert.equal(existsSync(join(r.home, 'thingsboard')), false);
	});
	test('a Docker Hub rate limit', async () => {
		const r = await runScript(['--yes'], { docker: { pull: 'limit' } });
		assert.notEqual(r.code, 0);
		assert.match(r.stderr, /docker login/);
	});

	test('a directory with somebody’s own files', async () => {
		const files = { 'docker-compose.yml': 'services: {}' };
		const r = await runScript(['--yes'], { files });
		assert.notEqual(r.code, 0);
		assert.match(r.stderr, /--dir/);
		assert.deepEqual(changes(r), []);
		assert.deepEqual(readdirSync(join(r.home, 'thingsboard')), ['docker-compose.yml']);
		assert.equal(r.file('docker-compose.yml'), 'services: {}');
	});

	test('a path with spaces and an apostrophe', async () => {
		const dir = join(mkdtempSync(join(tmpdir(), 'tb-')), "it's tb");
		const r = await runScript(['--yes', '--dir', dir]);
		ok(r);
		const command = r.stdout.match(/(cd .*) && docker compose logs -f/)![1];
		assert.equal(execFileSync('bash', ['-c', `${command} && pwd`], { encoding: 'utf8' }).trim(), dir);
		ok(await runScript(['--yes', '--dir', dir], { after: r }));
	});

	test('a script that arrived only in part does nothing', async () => {
		const lines = script.trimEnd().split('\n');
		const cuts = lines.map((_, i) => lines.slice(0, i).join('\n')).filter((_, i) => i % 40 === 0);
		const last = lines.at(-1)!;
		for (let i = 1; i < last.length; i++) cuts.push([...lines.slice(0, -1), last.slice(0, i)].join('\n'));
		const results = await Promise.all(cuts.map((source) => runScript(['--yes'], { source })));
		for (const r of results) assert.deepEqual(r.dockerCalls, []);
	});
});

describe('unfinished install', { concurrency: true }, () => {
	const failed = () => runScript(['--yes'], { docker: { install: 'fail' } });

	test('the first message already says how to start over', async () =>
		assert.match((await failed()).stderr, /again, without --yes/));

	test('INSTALL_TB fails', async () => {
		const r = await failed();
		assert.notEqual(r.code, 0);
		assert.match(r.file('.installer'), /^DB_INITIALIZED=0$/m);
		assert.ok(!changes(r).some((c) => c.startsWith('compose up -d #')));
		assert.match(r.stderr, /install\.log/);
	});
	test('--yes does not remove the database', async () => {
		const r = await runScript(['--yes'], { after: await failed(), docker: { install: 'ok' } });
		assert.notEqual(r.code, 0);
		assert.match(r.stderr, /not finished/);
		assert.deepEqual(removals(r), []);
	});
	test('a clean start after a yes keeps the settings', async () => {
		const before = await failed();
		const r = await runScript([], { after: before, docker: { install: 'ok' }, answers: 'y\n' });
		ok(r);
		assert.deepEqual(
			changes(r).map((c) => c.replace(/ #.*/, '')),
			[
				'compose up -d --wait postgres',
				'compose pull',
				'compose down --remove-orphans',
				'volume rm tb-installer-postgres-data',
				'compose up -d postgres',
				'compose run --rm -T -e INSTALL_TB=true thingsboard',
				'compose up -d',
			]
		);
		assert.match(r.file('.installer'), /^DB_INITIALIZED=1$/m);
	});
	test('a no changes nothing', async () => {
		const r = await runScript([], { after: await failed(), docker: { install: 'ok' }, answers: 'n\n' });
		assert.notEqual(r.code, 0);
		assert.deepEqual(removals(r), []);
	});
	test('the setup went on without the script and the database is in use', async () => {
		for (const args of [['--yes'], []]) {
			const r = await runScript(args, { after: await failed(), docker: { install: 'ok', users: 2 }, answers: 'y\n' });
			ok(r);
			assert.deepEqual(removals(r), []);
			assert.ok(!changes(r).some((c) => c.includes('INSTALL_TB')));
			assert.match(r.file('.installer'), /^DB_INITIALIZED=1$/m);
		}
	});
	test('a database that cannot be checked is not removed', async () => {
		const r = await runScript([], { after: await failed(), docker: { install: 'ok', users: 'error' }, answers: 'y\n' });
		assert.notEqual(r.code, 0);
		assert.deepEqual(removals(r), []);
	});
	test('stopped before the database existed', async () => {
		const r = await runScript(['--yes'], {
			files: { '.installer': 'FORMAT=1\nDB_INITIALIZED=0\n', '.env': env(VERSION), 'docker-compose.yml': 'old' },
		});
		ok(r);
		assert.ok(changes(r).some((c) => c.includes('INSTALL_TB')));
	});
});

describe('second run', { concurrency: true }, () => {
	const older = VERSION.split('.').slice(0, 2).join('.') + '.0';

	test('same version', async () => {
		const r = await runScript(['--yes'], installed());
		ok(r);
		assert.deepEqual(changes(r), [`compose up -d #${VERSION}`]);
		assert.equal(r.file('docker-compose.yml'), compose);
		assert.match(r.file('.env'), /^TB_POSTGRES_PASSWORD=secret$/m);
	});
	test('its own ports are not a conflict', async () => {
		const ss = 'case "$1" in *t*) echo "LISTEN 0 9 0.0.0.0:8080 0.0.0.0:*" ;; esac';
		ok(await runScript(['--yes'], installed(VERSION, { commands: { ss } })));
		const stopped = await runScript(['--yes'], installed(VERSION, { commands: { ss }, docker: { running: false } }));
		assert.match(stopped.stderr, /8080\/tcp/);
		assert.match(stopped.stderr, /bash -s -- --reconfigure --port 8081 --integrations-port 9090 --yes/);
	});
	test('update without --upgrade is only announced', async () => {
		const r = await runScript(['--yes'], installed(older));
		ok(r);
		assert.deepEqual(changes(r), [`compose up -d #${older}`]);
		assert.match(r.stdout, /--upgrade/);
	});
	test('update with --upgrade', async () => {
		const r = await runScript(['--yes', '--upgrade'], installed(older));
		ok(r);
		assert.deepEqual(changes(r), [`compose pull #${VERSION}`, `compose up -d #${VERSION}`]);
		assert.match(r.file('.env'), new RegExp(`^TB_VERSION=${VERSION}$`, 'm'));
		assert.match(r.file('.env'), /^TB_POSTGRES_PASSWORD=secret$/m);
	});
	test('update after a question', async () => {
		assert.match(
			(await runScript([], installed(older, { answers: 'y\n' }))).file('.env'),
			new RegExp(`VERSION=${VERSION}\n`)
		);
		assert.match(
			(await runScript([], installed(older, { answers: '\n' }))).file('.env'),
			new RegExp(`VERSION=${older}\n`)
		);
	});
	test('a failed pull changes no file', async () => {
		const r = await runScript(['--yes', '--upgrade'], installed(older, { docker: { pull: 'fail' } }));
		assert.notEqual(r.code, 0);
		assert.equal(r.file('.env'), env(older));
		assert.equal(r.file('docker-compose.yml'), 'old');
	});
	test('an older family stops with a link', async () => {
		const r = await runScript(['--yes', '--upgrade'], installed('4.3.1.9'));
		assert.notEqual(r.code, 0);
		assert.match(r.stderr, /pe\/installation\/upgrade-instructions\//);
		assert.deepEqual(changes(r), []);
		assert.equal(r.file('docker-compose.yml'), 'old');
	});
	test('a downgrade is refused only when asked for', async () => {
		const newer = VERSION.split('.').slice(0, 2).join('.') + '.99';
		const kept = await runScript(['--yes'], installed(newer));
		ok(kept);
		assert.deepEqual(changes(kept), [`compose up -d #${newer}`]);
		const r = await runScript(['--yes', '--version', VERSION], installed(newer));
		assert.notEqual(r.code, 0);
		assert.match(r.stderr, /older/);
		assert.deepEqual(changes(r), []);
	});
	test('the override file and extra settings stay', async () => {
		const files = { 'docker-compose.override.yml': 'mine', '.env': env(VERSION, 'MINE=1') };
		const r = await runScript(['--yes'], installed(VERSION, { files }));
		ok(r);
		assert.equal(r.file('docker-compose.override.yml'), 'mine');
		assert.match(r.file('.env'), /^MINE=1$/m);
	});
	test('--reconfigure', async () => {
		const r = await runScript(['--yes', '--reconfigure', '--expose', 'network'], installed(older));
		ok(r);
		assert.match(r.file('.env'), /^TB_DEVICE_BIND=0\.0\.0\.0$/m);
		assert.match(r.file('.env'), /^TB_POSTGRES_PASSWORD=secret$/m);
		assert.match(r.file('.env'), new RegExp(`^TB_VERSION=${older}$`, 'm'));
		assert.match(r.file('.env'), /^TB_UI_PORT=8080$/m);
	});
	test('a changed option without --reconfigure stops', async () => {
		const r = await runScript(['--yes', '--port', '9000'], installed());
		assert.notEqual(r.code, 0);
		assert.match(r.stderr, /--reconfigure/);
		assert.deepEqual(changes(r), []);
		ok(await runScript(['--yes', '--port', '8080', '--expose', 'local'], installed()));
	});
	test('a new web port is checked even while running', async () => {
		const ss =
			'case "$1" in *t*) echo "LISTEN 0 9 0.0.0.0:9000 0.0.0.0:*"; echo "LISTEN 0 9 0.0.0.0:1883 0.0.0.0:*" ;; esac';
		const r = await runScript(['--yes', '--reconfigure', '--port', '9000'], installed(VERSION, { commands: { ss } }));
		assert.notEqual(r.code, 0);
		assert.match(r.stderr, /9000\/tcp/);
		assert.doesNotMatch(r.stderr, /1883/);
	});
	for (const [name, files] of [
		['no .installer', undefined],
		['no .env', { '.installer': 'FORMAT=1\nDB_INITIALIZED=1\n' }],
	] as const)
		test(`volumes exist, ${name}`, async () => {
			const r = await runScript(['--yes'], { docker: { volumes: VOLUMES }, files });
			assert.notEqual(r.code, 0);
			assert.deepEqual(changes(r), []);
		});
	test('the port for integrations', async () => {
		const usual = await runScript(['--yes'], installed(VERSION));
		assert.match(usual.file('.env'), /^TB_INTEGRATIONS_PORT=9090$/m);
		const files = { '.env': `${env(VERSION)}TB_INTEGRATIONS_PORT=9091\n` };
		const kept = await runScript(['--yes'], installed(VERSION, { files }));
		assert.match(kept.file('.env'), /^TB_INTEGRATIONS_PORT=9091$/m);
		const refused = await runScript(['--yes', '--integrations-port', '9092'], installed(VERSION, { files }));
		assert.notEqual(refused.code, 0);
		assert.match(refused.stderr, /--reconfigure/);
		const args = ['--yes', '--reconfigure', '--integrations-port', '9092'];
		assert.match((await runScript(args, installed(VERSION, { files }))).file('.env'), /^TB_INTEGRATIONS_PORT=9092$/m);
		// While ThingsBoard runs, only the new port must be free.
		const ss = `case "$1" in *t*) printf 'LISTEN 0 9 *:9092 *:*\\nLISTEN 0 9 *:1883 *:*\\n' ;; esac`;
		const busy = await runScript(args, installed(VERSION, { files, commands: { ss } }));
		assert.notEqual(busy.code, 0);
		assert.match(busy.stderr, /9092\/tcp/);
		assert.doesNotMatch(busy.stderr, /1883/);
	});
	test('own bind addresses stay until --reconfigure', async () => {
		const files = {
			'.env': env(VERSION)
				.replace('EXPOSE=local', 'EXPOSE=network')
				.replace('DEVICE_BIND=127.0.0.1', 'DEVICE_BIND=10.0.0.5'),
		};
		const kept = await runScript(['--yes'], installed(VERSION, { files }));
		ok(kept);
		assert.match(kept.file('.env'), /^TB_UI_BIND=127\.0\.0\.1$/m);
		assert.match(kept.file('.env'), /^TB_DEVICE_BIND=10\.0\.0\.5$/m);
		const again = await runScript(['--yes', '--reconfigure'], installed(VERSION, { files }));
		assert.match(again.file('.env'), /^TB_UI_BIND=0\.0\.0\.0$/m);
	});
	test('the password line is not rewritten', async () => {
		const line = "TB_POSTGRES_PASSWORD='pa$$word #1'";
		const files = { '.env': env(VERSION).replace('TB_POSTGRES_PASSWORD=secret', () => line) };
		assert.ok((await runScript(['--yes'], installed(VERSION, { files }))).file('.env').includes(`${line}\n`));
	});
	test('a lost password stops', async () => {
		const files = { '.env': env(VERSION).replace(/TB_POSTGRES_PASSWORD.*\n/, '') };
		const r = await runScript(['--yes'], installed(VERSION, { files }));
		assert.notEqual(r.code, 0);
		assert.match(r.stderr, /password/);
		assert.deepEqual(changes(r), []);
	});
	test('Docker does not list the volumes', async () => {
		const r = await runScript(['--yes'], installed(VERSION, { docker: { volumeList: 'fail' } }));
		assert.notEqual(r.code, 0);
		assert.deepEqual(changes(r), []);
		assert.match(r.file('.installer'), /^DB_INITIALIZED=1$/m);
	});
	test('all data was removed, --yes does not decide', async () => {
		const r = await runScript(['--yes'], installed(VERSION, { docker: { volumes: [], running: false } }));
		assert.notEqual(r.code, 0);
		assert.deepEqual(changes(r), []);
	});
	test('all data was removed, the files stayed', async () => {
		const r = await runScript([], installed(VERSION, { docker: { volumes: [], running: false }, answers: 'y\n1\n' }));
		ok(r);
		assert.ok(changes(r).some((c) => c.includes('INSTALL_TB')));
		assert.match(r.file('.env'), /^TB_POSTGRES_PASSWORD=secret$/m);
	});
});

describe('final message', { concurrency: true }, () => {
	test('local', async () => {
		const r = await runScript(['--yes']);
		assert.match(r.stdout, /http:\/\/localhost:8080/);
		assert.match(r.stdout, /license/i);
		assert.match(
			r.stdout,
			/^ *curl -fsSL https:\/\/thingsboard\.io\/install \| bash -s -- --reconfigure --expose network$/m
		);
		assert.match(r.stdout, /docker compose down$/m);
		assert.match(r.stdout, /docker compose down --volumes$/m);
		assert.doesNotMatch(r.stdout, /firewall|base URL/i);
	});
	test('another address after the setup: base URL', async () => {
		const ready = { commands: { curl: `echo '{"status":"READY"}'` } };
		const changed = await runScript(['--yes', '--reconfigure', '--expose', 'network'], installed(VERSION, ready));
		assert.match(changed.stdout, /base URL.*http:\/\/192\.168\.1\.10:8080/i);
		const same = await runScript(['--yes'], installed(VERSION, ready));
		assert.doesNotMatch(same.stdout, /base URL/i);
	});
	test('another port: base URL', async () =>
		assert.match((await runScript(['--yes', '--port', '9000'])).stdout, /base URL.*http:\/\/localhost:9000/is));
	test('network', async () => {
		const { stdout } = await runScript(['--yes', '--expose', 'network']);
		assert.match(stdout, /http:\/\/192\.168\.1\.10:8080/);
		for (const part of [/right away/, /firewall/, /ufw/, /base URL/i]) assert.match(stdout, part);
		assert.doesNotMatch(stdout, /WSL/);
	});
	test('network without a known address', async () =>
		assert.match(
			(await runScript(['--yes', '--expose', 'network'], { commands: { ip: 'exit 1' } })).stdout,
			/http:\/\/<server address>:8080/
		));
	test('network on WSL', async () => {
		const uname = 'case "$1" in -m) echo x86_64 ;; -r) echo 5.15-microsoft-standard-WSL2 ;; *) echo Linux ;; esac';
		assert.match((await runScript(['--yes', '--expose', 'network'], { commands: { uname } })).stdout, /WSL/);
	});
	test('setup is already done', async () => {
		const r = await runScript(['--yes'], installed(VERSION, { commands: { curl: `echo '{"status":"READY"}'` } }));
		ok(r);
		assert.doesNotMatch(r.stdout, /administrator|right away/);
	});
	test('wget instead of curl', async () =>
		ok(await runScript(['--yes'], { commands: { curl: null, wget: `echo '{"status":"READY"}'` } })));
	test('no answer from the web interface', async () => {
		const r = await runScript(['--yes'], { commands: { curl: 'exit 7' } });
		assert.notEqual(r.code, 0);
		assert.match(r.stderr, /docker compose logs/);
	});
	test('opens the browser only in local mode and only when asked by a person', async () => {
		// Some desktops keep xdg-open running until the browser closes; the script must not wait.
		const xdg = {
			commands: { 'xdg-open': 'echo "opened $1" >>"$HOME/opened"; /bin/sleep 3; echo closed >>"$HOME/opened"' },
			env: { DISPLAY: ':0' },
		};
		const opened = (r: Result) => existsSync(join(r.home, 'opened'));
		const asked = await runScript([], { ...xdg, answers: '1\n' });
		await setTimeout(500);
		assert.match(asked.file('../opened'), /^opened http:\/\/localhost:8080\s*$/);
		assert.equal(opened(await runScript(['--no-open'], { ...xdg, answers: '1\n' })), false);
		assert.equal(opened(await runScript([], { ...xdg, answers: '2\n' })), false);
		assert.equal(opened(await runScript(['--yes'], xdg)), false);
	});
});
