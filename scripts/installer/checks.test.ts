import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { PUBLISHED, runFunction, runScript, type Result, type Scenario, VERSION } from './harness.ts';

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
		...['1883', '8883', '7070'].map((port) => [['--port', port], /already uses/]),
		[['--port', '9090'], /remote integrations/],
		...['1883', '8883', '7070', '0', '65536', 'x'].map((port) => [
			['--integrations-port', port],
			/--integrations-port/,
		]),
		[['--port', '9000', '--integrations-port', '9000'], /different/],
		[['--version', '4.3.1'], /4\.4/],
		[['--version', '4.4.2;id'], /4\.4/],
		[['--dir', ''], /--dir needs a value/],
	] as [string[], RegExp][])
		test(`refuses ${args.join(' ')}`, async () => {
			const r = await stops([...args, '--yes'], {}, message);
			assert.deepEqual(r.dockerCalls, []);
		});

	test('no HOME, as under cloud-init', async () => {
		const env = { HOME: undefined };
		assert.equal((await runScript(['--help'], { env })).code, 0);
		const r = await runScript(['--yes'], { env });
		assert.notEqual(r.code, 0);
		assert.match(r.stderr, /--dir/);
	});

	test('the integrations port must differ from the default web port', async () => {
		const r = await runScript(['--yes', '--integrations-port', '8080']);
		assert.notEqual(r.code, 0);
		assert.match(r.stderr, /different/);
		assert.ok(!r.dockerCalls.some((c) => /pull|up|run/.test(c)));
	});
	test('TB_HOME and TB_VERSION of the shell do not count', async () => {
		const r = await runScript(['--yes'], { env: { TB_HOME: '/nonexistent', TB_VERSION: '4.4.0' } });
		assert.equal(r.code, 0, r.stderr);
		assert.match(r.file('.env'), new RegExp(`^TB_VERSION=${VERSION.replaceAll('.', '\\.')}$`, 'm'));
	});
	test('says that --yes agrees to install Docker', async () => {
		assert.match((await runScript(['--help'])).stdout, /--yes[^-]*agree\s+to install or start Docker/);
		await stops([], {}, /--yes.*Docker/);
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

	for (const id of ['ubuntu', 'debian', 'fedora', '"centos"', 'rhel'])
		test(`missing on ${id}`, async () => {
			await stops(
				['--yes'],
				missing({ osRelease: `NAME=x\nID=${id}\n` }),
				/curl -fsSL https:\/\/get\.docker\.com \| sudo sh/
			);
		});
	for (const id of ['rocky', 'arch'])
		test(`missing on ${id}`, async () => {
			const r = await stops(['--yes'], missing({ osRelease: `ID=${id}\n` }), /docs\.docker\.com\/engine\/install/);
			assert.doesNotMatch(r.stderr, /get\.docker\.com/);
		});
	test('missing on WSL', async () => {
		await stops(
			['--yes'],
			missing({
				commands: {
					uname: 'case "$1" in -m) echo x86_64 ;; -r) echo 5.15-microsoft-standard-WSL2 ;; *) echo Linux ;; esac',
				},
			}),
			/WSL integration/
		);
	});
	test('missing on macOS with Homebrew', async () => {
		await stops(['--yes'], missing({ commands: { ...mac, brew: ':' } }), /brew install --cask docker-desktop/);
	});
	test('missing on macOS without Homebrew', async () => {
		await stops(['--yes'], missing({ commands: mac }), /docs\.docker\.com\/desktop/, /orbstack\.dev/);
	});
	test('stopped on Linux', async () => {
		await stops(['--yes'], { docker: { server: 'stopped' } }, /sudo systemctl enable --now docker/);
	});
	test('stopped on macOS', async () => {
		await stops(['--yes'], { docker: { server: 'stopped' }, commands: mac }, /open Docker Desktop/i);
	});
	test('permission denied', async () => {
		await stops(['--yes'], { docker: { server: 'denied' } }, /usermod -aG docker/, /log in again/, /root/);
	});
	test('permission denied and sudo cannot run', async () => {
		const commands = { sudo: 'echo "Sorry, a password is required" >&2; exit 1' };
		const r = await stops(
			['--yes'],
			{ docker: { server: 'denied' }, commands },
			/usermod -aG docker/,
			/password is required/
		);
		assert.doesNotMatch(r.stderr, /not running/);
	});
	test('32-bit system on a 64-bit kernel', async () => {
		await stops(['--yes'], missing({ osRelease: 'ID=raspbian\n', commands: { getconf: 'echo 32' } }), /64-bit/);
	});
	test('no Compose', async () => {
		await stops(['--yes'], { docker: { compose: false } }, /docs\.docker\.com\/compose\/install/);
	});
	test('snap', async () => {
		await stops(['--yes'], { binDir: 'snap/bin' }, /snap/);
	});
	test('32-bit ARM', async () => {
		await stops(['--yes'], { commands: { uname: 'case "$1" in -m) echo armv7l ;; *) echo Linux ;; esac' } }, /64-bit/);
	});
	test('Git Bash on Windows', async () => {
		await stops(['--yes'], { commands: { uname: 'echo MINGW64_NT-10.0' } }, /docker-windows/);
	});
});

describe('ports, memory, disk', { concurrency: true }, () => {
	// Prints TCP or UDP listeners the way `ss -Hltnp` and `ss -Hlunp` do.
	const ss = (tcp: string, udp = '') => `case "$1" in *t*) printf '${tcp}' ;; *) printf '${udp}' ;; esac`;
	const java = 'LISTEN 0 100 0.0.0.0:8080 0.0.0.0:* users:(("java",pid=7,fd=9))\\n';
	const coap = 'UNCONN 0 0 *:5685 *:*\\n';

	test('looks at every port of docker-compose.yml', async () => {
		const lines = (kind: string) =>
			PUBLISHED.filter((p) => p.endsWith(kind))
				.map((p) => `S 0 9 *:${p.split('/')[0]} *:*\\n`)
				.join('');
		const r = await runFunction(
			'SYSTEM=linux TB_UI_PORT=8080 TB_INTEGRATIONS_PORT=9090 TB_EXPOSE=network; ports_in_use',
			{
				commands: { ss: ss(lines('tcp'), lines('udp')) },
			}
		);
		assert.deepEqual(r.stdout.trim().split('\n').sort(), PUBLISHED);
	});
	test('the advice is a whole command with the chosen options', async () => {
		const both = { commands: { ss: ss(`${java}LISTEN 0 9 *:9090 *:*\\n`) } };
		const command = 'curl -fsSL https://thingsboard.io/install | bash -s --';
		const plain = await stops(['--yes'], both, /8080\/tcp/);
		assert.ok(plain.stderr.includes(`${command} --port 8081 --integrations-port 9091 --yes\n`), plain.stderr);
		const args = ['--yes', '--expose', 'network', '--version', '4.4.2', '--integrations-port', '8081'];
		const dir = join(tmpdir(), 'tb installer none');
		const full = await stops([...args, '--dir', dir], both, /8080\/tcp/);
		const expected = `${command} --expose network --port 8082 --integrations-port 8081 --version 4.4.2 --dir ${dir.replaceAll(' ', '\\ ')} --yes\n`;
		assert.ok(full.stderr.includes(expected), full.stderr);
	});
	test('the advice never gives both the same port', async () => {
		const both = { commands: { ss: ss('LISTEN 0 9 *:9089 *:*\\nLISTEN 0 9 *:9090 *:*\\n') } };
		await stops(['--yes', '--port', '9089'], both, /--port 9091 --integrations-port 9092 /);
	});
	test('lists all busy ports at once', async () => {
		await stops(['--yes'], { commands: { ss: ss(java, coap) } }, /8080\/tcp java/, /5685\/udp/, /--port/);
	});
	test('a busy device port: --port would not help', async () => {
		const r = await stops(['--yes'], { commands: { ss: ss('', coap) } }, /5685\/udp/);
		assert.doesNotMatch(r.stderr, /--port|Cockpit/);
	});
	test('Cockpit on port 9090, as on CentOS', async () => {
		const commands = { ss: ss('LISTEN 0 4096 *:9090 *:*'), systemctl: '[ "$*" = "is-active --quiet cockpit.socket" ]' };
		const r = await stops(
			['--yes'],
			{ commands },
			/9090\/tcp/,
			/Cockpit/,
			/systemctl disable --now cockpit\.socket/,
			/--integrations-port 9091/
		);
		assert.doesNotMatch(r.stderr, /--port/);
		const moved = await runScript(['--yes', '--integrations-port', '9091'], { commands });
		assert.equal(moved.code, 0, moved.stderr);
		assert.match(moved.file('.env'), /^TB_INTEGRATIONS_PORT=9091$/m);
	});
	test('--port avoids the conflict', async () => {
		const r = await runScript(['--yes', '--port', '9000'], { commands: { ss: ss(java) } });
		assert.equal(r.code, 0, r.stderr);
	});
	test('a listener on another address does not block local mode', async () => {
		const other = { commands: { ss: ss('LISTEN 0 9 192.168.1.10:1883 0.0.0.0:*\\n') } };
		assert.equal((await runScript(['--yes'], other)).code, 0);
		await stops(['--yes', '--expose', 'network'], other, /1883\/tcp/);
	});
	test('macOS uses lsof', async () => {
		await stops(
			['--yes'],
			{
				commands: {
					uname: 'case "$1" in -m) echo arm64 ;; *) echo Darwin ;; esac',
					ss: null,
					lsof: 'case "$*" in *TCP*) printf "COMMAND PID USER FD TYPE DEVICE SIZE/OFF NODE NAME\\nnode 5 me 20u IPv4 0x1 0t0 TCP *:7070 (LISTEN)\\n" ;; esac',
				},
			},
			/7070\/tcp node/
		);
	});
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

describe('setting up Docker', { concurrency: true }, () => {
	const calls = (r: Result) => (existsSync(join(r.home, 'calls')) ? readFileSync(join(r.home, 'calls'), 'utf8') : '');
	const log = (name: string) => `echo "${name} $*" >>"$HOME/calls"`;
	/** What a successful installation of Docker does: ~/docker-on, which is in PATH, gets the command. */
	const dockerOn = 'mkdir "$HOME/docker-on" && ln -s "$TMPDIR/docker-later" "$HOME/docker-on/docker"';
	const later = (rest: Scenario = {}): Scenario => ({ dockerLater: true, ...rest });
	const sudo = `${log('sudo')}\nFAKE_ROOT=1 exec "$@"`;
	const systemctl = `${log('systemctl')}\ntouch "$HOME/docker-running"`;
	// Serves get.docker.com and, as before, the setup state.
	const curl = `case "$*" in
*get.docker.com*) ${log('curl')}; while [ $# -gt 0 ]; do [ "$1" = -o ] && out="$2"; shift; done; echo '${dockerOn}' >"$out" ;;
*) echo '{"status":"READY"}' ;; esac`;
	const linux = { sudo, systemctl, curl };
	const mac = {
		uname: 'case "$1" in -m) echo arm64 ;; -r) echo 24.0.0 ;; *) echo Darwin ;; esac',
		sw_vers: 'echo 15.1',
	};

	test('Linux, --yes', async () => {
		const r = await runScript(['--yes'], later({ commands: linux, docker: { server: 'denied' } }));
		assert.equal(r.code, 0, r.stdout + r.stderr);
		assert.match(calls(r), /curl .*get\.docker\.com[\s\S]*sudo sh \S+[\s\S]*sudo docker compose up -d/);
		assert.match(calls(r), /systemctl enable --now docker/);
		assert.match(r.stdout + r.stderr, /usermod -aG docker[\s\S]*root/);
		assert.match(r.stdout, /&& sudo docker compose logs -f/);
	});
	test('Linux, TB_INSTALL_DOCKER=1 and a person who answers no to nothing else', async () => {
		const r = await runScript([], later({ commands: linux, env: { TB_INSTALL_DOCKER: '1' }, answers: '1\n' }));
		assert.equal(r.code, 0, r.stdout + r.stderr);
	});
	test('Linux, the answer is no', async () => {
		const r = await stops([], later({ commands: linux, answers: 'n\n' }), /get\.docker\.com/);
		assert.equal(calls(r), '');
	});
	test('Linux, the download breaks', async () => {
		const r = await stops(['--yes'], later({ commands: { ...linux, curl: 'exit 56' } }), /download/i);
		assert.equal(calls(r), '');
	});
	test('Linux, neither root nor sudo', async () => {
		const r = await stops(['--yes'], later({ commands: { ...linux, sudo: null } }), /administrator/);
		assert.equal(calls(r), '');
	});
	test('Rocky', async () => {
		const r = await stops(['--yes'], later({ commands: linux, osRelease: 'ID="rocky"\n' }), /engine\/install/);
		assert.equal(calls(r), '');
	});
	test('WSL prefers Docker Desktop but may go on', async () => {
		const uname = 'case "$1" in -m) echo x86_64 ;; -r) echo 5.15-microsoft-standard-WSL2 ;; *) echo Linux ;; esac';
		const no = await stops([], later({ commands: { ...linux, uname }, answers: 'n\n' }), /WSL integration/);
		assert.equal(calls(no), '');
		const yes = await runScript([], later({ commands: { ...linux, uname }, answers: 'y\n1\n' }));
		assert.equal(yes.code, 0, yes.stderr);
	});

	test('stopped on Linux', async () => {
		const r = await runScript(['--yes'], { commands: linux, docker: { server: 'until-started' } });
		assert.equal(r.code, 0, r.stdout + r.stderr);
		assert.match(calls(r), /sudo systemctl enable --now docker/);
	});
	test('not in the docker group', async () => {
		const r = await runScript(['--yes'], { commands: linux, docker: { server: 'denied' } });
		assert.equal(r.code, 0, r.stdout + r.stderr);
		assert.match(calls(r), /sudo docker compose up -d/);
		assert.match(r.stdout + r.stderr, /usermod -aG docker[\s\S]*root/);
		assert.equal(statSync(join(r.home, 'thingsboard/.env')).uid, process.getuid!());
	});

	for (const [source, wanted] of [
		['docker-ce', 'docker-compose-plugin'],
		['docker.io', 'docker-compose-v2'],
	])
		test(`no Compose, Docker from ${source}`, async () => {
			const commands = {
				...linux,
				'dpkg-query': `case "$*" in *' ${source}') echo 'install ok installed' ;; *) exit 1 ;; esac`,
				'apt-get': `${log('apt-get')}\ntouch "$HOME/compose-on"`,
			};
			const r = await runScript(['--yes'], { commands, docker: { compose: false } });
			assert.equal(r.code, 0, r.stdout + r.stderr);
			assert.match(calls(r), new RegExp(`apt-get install -y ${wanted}`));
		});
	test('no Compose, Docker from another source', async () => {
		await stops(
			['--yes'],
			{ commands: { ...linux, 'dpkg-query': 'exit 1' }, docker: { compose: false } },
			/compose\/install/
		);
	});

	test('macOS with Homebrew', async () => {
		const commands = {
			...mac,
			brew: `${log('brew')}\n${dockerOn}`,
			open: `${log('open')}\ntouch "$HOME/docker-running"`,
		};
		const r = await runScript(['--yes'], later({ commands, docker: { server: 'until-started' } }));
		assert.equal(r.code, 0, r.stdout + r.stderr);
		assert.match(calls(r), /brew install --cask docker-desktop\nopen -a Docker/);
	});
	test('macOS 13', async () => {
		const commands = { ...mac, sw_vers: 'echo 13.6', brew: log('brew') };
		const r = await stops(['--yes'], later({ commands }), /desktop\/setup\/install\/mac-install/, /orbstack/);
		assert.equal(calls(r), '');
	});
	for (const [app, wanted] of [
		['Docker', /open -a Docker/],
		['OrbStack', /open -a OrbStack/],
	] as const)
		test(`macOS, ${app} is stopped`, async () => {
			const open = `[ "$2" = ${app} ] || exit 1\n${log('open')}\ntouch "$HOME/docker-running"`;
			const r = await runScript(['--yes'], { commands: { ...mac, open }, docker: { server: 'until-started' } });
			assert.equal(r.code, 0, r.stdout + r.stderr);
			assert.match(calls(r), wanted);
		});
	test('macOS, Colima is stopped', async () => {
		const colima = `${log('colima')}\ntouch "$HOME/docker-running"`;
		const r = await runScript(['--yes'], {
			commands: { ...mac, open: 'exit 1', colima },
			docker: { server: 'until-started' },
		});
		assert.equal(r.code, 0, r.stdout + r.stderr);
		assert.match(calls(r), /colima start/);
	});
	test('macOS, Docker does not start in time', async () => {
		await stops(['--yes'], { commands: { ...mac, open: ':' }, docker: { server: 'until-started' } }, /not running/);
	});
});
