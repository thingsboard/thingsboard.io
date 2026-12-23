// Needs PowerShell: `pwsh`, or the one named by TB_TEST_PWSH. Skipped without it.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { renderInstaller } from '../../src/installer/render.ts';
import { compose, prepare, PUBLISHED, run, VERSION, withVersion, type Result, type Scenario } from './harness.ts';

const PWSH = process.env.TB_TEST_PWSH ?? 'pwsh';
const available = spawnSync(PWSH, ['-NoProfile', '-Command', 'exit 0']).status === 0;
const template = new URL('../../src/installer/install.ps1', import.meta.url);
const script = withVersion(renderInstaller(readFileSync(template, 'utf8'), compose));
const FAMILY = VERSION.split('.').slice(0, 2).join('.');
const VOLUMES = ['tb-installer-postgres-data', 'tb-installer-license-data'];

interface PsScenario extends Scenario {
	/** PowerShell that runs before the script, to replace commands. */
	setup?: string;
	/** Runs instead of the script. */
	call?: string;
	noDocker?: boolean;
	desktop?: boolean;
	piped?: boolean;
}

const COMMAND = '& ([scriptblock]::Create((irm https://thingsboard.io/install.ps1)))';
const quote = (text: string) => `'${text.replaceAll("'", "''")}'`;

/** Runs the script the way a user does; stdout ends with ALIVE if the session survived it. */
async function runPs(args: string, scenario: PsScenario = {}): Promise<Result> {
	const world = prepare(scenario);
	const { home, work } = world;
	const programs = join(work, 'Program Files');
	if (scenario.desktop) {
		mkdirSync(join(programs, 'Docker', 'Docker'), { recursive: true });
		writeFileSync(join(programs, 'Docker', 'Docker', 'Docker Desktop.exe'), '');
	}
	const answers = (scenario.answers ?? '').split('\n').map(quote).join(',');
	const fake = quote(fileURLToPath(new URL('./fake-docker.mjs', import.meta.url)));
	const source = join(work, 'install.ps1');
	const functions = script.trimEnd().split('\n').slice(0, -1).join('\n');
	writeFileSync(source, scenario.call ? `${functions}\n${scenario.call}\n` : script);
	writeFileSync(
		join(work, 'driver.ps1'),
		`
# No programs of the test machine, which may have Docker even in System32; icacls stays.
$icacls = "$env:SystemRoot\\System32\\icacls.exe"
if (Test-Path -LiteralPath $icacls) { Set-Alias icacls $icacls }
$env:PATH = ${quote(join(work, 'no-programs'))}
# Windows sets this one itself for every new process.
$env:ProgramFiles = ${quote(programs)}
${scenario.noDocker ? '' : `function docker { & ${quote(process.execPath)} ${fake} @args }`}
$answers = [Collections.Queue]@(${answers})
function Read-Host { [Console]::Out.WriteLine("$args"); if ($answers.Count) { $answers.Dequeue() } }
function Start-Sleep {}
function Start-Process { Add-Content -LiteralPath ${quote(join(home, 'calls'))} -Value "start $args" }
function Get-NetTCPConnection {}
function Get-NetUDPEndpoint {}
function Invoke-RestMethod { [pscustomobject]@{ status = 'LICENSE_REQUIRED' } }
${scenario.setup ?? ''}
$text = [IO.File]::ReadAllText(${quote(source)})
try { ${scenario.piped ? '$text | Invoke-Expression' : `& ([scriptblock]::Create($text)) ${args}`} }
catch { [Console]::Error.WriteLine("THROWN: $_") }
'ALIVE'
`
	);
	const env: NodeJS.ProcessEnv = {
		...process.env,
		HOME: home,
		USERPROFILE: home,
		TEMP: work,
		TMPDIR: work,
		TB_INSTALL_INTERACTIVE: scenario.answers === undefined ? '0' : '1',
		...scenario.env,
	};
	return run(world, PWSH, ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', join(work, 'driver.ps1')], env);
}

const changes = (r: Result) => r.dockerCalls.filter((c) => /^(compose (pull|up|run|stop|down)|volume rm)/.test(c));
const calls = (r: Result) => (existsSync(join(r.home, 'calls')) ? readFileSync(join(r.home, 'calls'), 'utf8') : '');
const ok = (r: Result) => {
	assert.match(r.stdout, /ALIVE\r?\n$/, r.stderr);
	assert.equal(r.stderr.match(/THROWN.*/)?.[0], undefined, r.stderr);
};
const stops = (r: Result, ...messages: RegExp[]) => {
	assert.match(r.stdout, /ALIVE\r?\n$/, r.stderr);
	assert.match(r.stderr, /THROWN/);
	for (const message of messages) assert.match(r.stderr, message);
	assert.deepEqual(changes(r), []);
};
const env = (version: string) =>
	`TB_VERSION=${version}\nTB_EXPOSE=local\nTB_UI_BIND=127.0.0.1\nTB_UI_PORT=8080\nTB_DEVICE_BIND=127.0.0.1\nTB_POSTGRES_PASSWORD=secret\nMINE=1\n`;
const installed = (version = VERSION, rest: PsScenario = {}): PsScenario => ({
	...rest,
	docker: { volumes: VOLUMES, running: true, ...rest.docker },
	files: {
		'.installer': 'FORMAT=1\nDB_INITIALIZED=1\n',
		'.env': env(version),
		'docker-compose.yml': 'old',
		...rest.files,
	},
});
const windowsOnly = process.platform === 'win32';

describe('PowerShell', { concurrency: true, skip: available ? false : 'PowerShell not found' }, () => {
	test('only ASCII: Windows PowerShell 5.1 may read it in another encoding', () => {
		assert.ok(script);
		assert.doesNotMatch(script, /[^\x00-\x7F]/); // eslint-disable-line no-control-regex
	});

	test('decides like the bash script', async () => {
		const table = [
			['4.4.2', '4.4.2', 'same'],
			['4.4.2.0', '4.4.2', 'same'],
			['4.4.0.1', '4.4.2', 'update'],
			['4.4.2', '4.4.10', 'update'],
			['4.4.2.1', '4.4.2', 'refuse-downgrade'],
			['4.5.0', '4.4.2', 'refuse-downgrade'],
			['4.4.2', '4.5.0', 'refuse-family'],
		];
		const r = await runPs('', { call: table.map(([a, b]) => `Get-InstallAction '${a}' '${b}'`).join('\n') });
		assert.deepEqual(
			r.stdout.trim().split(/\r?\n/).slice(0, -1),
			table.map((row) => row[2])
		);
	});

	test('piped into iex with defaults', async () => {
		const r = await runPs('', { piped: true, answers: '\n' });
		ok(r);
		assert.match(r.file('.env'), /^TB_UI_PORT=8080$/m);
		assert.match(r.file('.env'), /^TB_EXPOSE=local$/m);
		assert.match(calls(r), /start http:\/\/localhost:8080/);
	});

	test('first install', async () => {
		const r = await runPs('-Port 9000 -Yes');
		ok(r);
		assert.deepEqual(changes(r), [
			`compose pull #${VERSION}`,
			`compose up -d postgres #${VERSION}`,
			`compose run --rm -T -e INSTALL_TB=true thingsboard #${VERSION}`,
			`compose up -d #${VERSION}`,
		]);
		assert.match(r.file('.env'), /^TB_UI_PORT=9000$/m);
		assert.match(r.file('.env'), /^TB_POSTGRES_PASSWORD=[0-9a-f]{48}$/m);
		assert.match(r.file('.installer'), /^DB_INITIALIZED=1$/m);
		assert.equal(r.file('docker-compose.yml'), compose);
		for (const name of ['.env', '.installer', 'docker-compose.yml']) assert.doesNotMatch(r.file(name), /\r|\uFEFF/);
		assert.match(r.stdout, /http:\/\/localhost:9000/);
		assert.match(r.stdout, /docker compose down --volumes/);
		assert.equal(calls(r), '');
	});

	test('only the current user can read .env', { skip: !windowsOnly }, async () => {
		const r = await runPs('-Yes');
		const { stdout } = spawnSync('icacls', [join(r.home, 'thingsboard', '.env')], { encoding: 'utf8' });
		assert.doesNotMatch(stdout, /BUILTIN\\Users|Everyone/);
	});

	test('network', async () => {
		const r = await runPs('', { answers: '2\n' });
		ok(r);
		assert.match(r.file('.env'), /^TB_DEVICE_BIND=0\.0\.0\.0$/m);
		for (const part of [/right away/, /firewall/, /base URL/i]) assert.match(r.stdout, part);
		assert.equal(calls(r), '');
	});

	test('a directory with spaces, an apostrophe and other letters', async () => {
		const world = prepare({});
		const dir = join(world.home, "Олена O'Neil [tb]", 'thingsboard');
		const literal = `([Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${Buffer.from(dir).toString('base64')}')))`;
		const r = await runPs(`-Yes -Dir ${literal}`);
		ok(r);
		assert.deepEqual(readdirSync(dir).sort(), ['.env', '.installer', 'docker-compose.yml', 'install.log']);
	});

	test('wrong options', async () => {
		const results = await Promise.all([
			runPs('-Yes -Prot 1'),
			runPs('-Yes -Port 70000'),
			runPs('-Yes -Port 9090'),
			runPs('-Yes -IntegrationsPort 7070'),
			runPs('-Yes -Port 9000 -IntegrationsPort 9000'),
			runPs('-Yes -Expose domain'),
			runPs('-Yes -Version 4.3.1'),
			runPs(''),
		]);
		const messages = [
			/Prot/,
			/port/i,
			/remote integrations/,
			/-IntegrationsPort/,
			/different/,
			/local.*network/,
			/4\.4/,
			/-Yes/,
		];
		results.forEach((r, i) => {
			stops(r, messages[i]);
			assert.deepEqual(r.dockerCalls, []);
		});
	});
	test('-Help', async () => {
		const r = await runPs('-Help');
		ok(r);
		assert.match(r.stdout, /-Expose/);
		assert.deepEqual(r.dockerCalls, []);
	});

	test('variables of the session do not reach Compose and come back', async () => {
		const setup = `$env:TB_POSTGRES_PASSWORD = 'leaked'; $env:COMPOSE_FILE = 'x.yml'; $env:TB_INTEGRATIONS_PORT = '9999'
function Invoke-RestMethod { [Console]::Error.WriteLine("inside: $env:COMPOSE_FILE$env:TB_POSTGRES_PASSWORD."); [pscustomobject]@{ status = 'READY' } }`;
		const r = await runPs('-Yes; "after: $env:COMPOSE_FILE"', { setup });
		ok(r);
		assert.match(r.stderr, /inside: \./);
		assert.match(r.stdout, /after: x\.yml/);
		assert.doesNotMatch(r.file('.env'), /leaked/);
		assert.deepEqual(
			r.dockerCalls.filter((c) => c.includes('LEAKED')),
			[]
		);
	});

	test('looks at every port of docker-compose.yml', async () => {
		const listeners = (kind: string) =>
			PUBLISHED.filter((p) => p.endsWith(kind))
				.map((p) => `[pscustomobject]@{ LocalAddress = '::'; LocalPort = ${p.split('/')[0]}; OwningProcess = 0 }`)
				.join('; ');
		const setup = `function Get-NetTCPConnection { ${listeners('tcp')} }
function Get-NetUDPEndpoint { ${listeners('udp')} }
function Get-Process {}`;
		const r = await runPs('', { setup, call: "Get-BusyPorts 'network' 8080 9090" });
		assert.deepEqual(r.stdout.trim().split(/\r?\n/).slice(0, -1).sort(), PUBLISHED);
	});

	test('whole commands, base URL, and variables that do not count', async () => {
		const ready = `function Invoke-RestMethod { [pscustomobject]@{ status = 'READY' } }`;
		const [local, changed, same, help] = await Promise.all([
			runPs('-Yes', { env: { TB_HOME: '/nonexistent', TB_VERSION: '4.4.0' } }),
			runPs('-Yes -Reconfigure -Expose network', installed(VERSION, { setup: ready })),
			runPs('-Yes', installed(VERSION, { setup: ready })),
			runPs('-Help'),
		]);
		ok(local);
		assert.ok(local.stdout.includes(`${COMMAND} -Reconfigure -Expose network`), local.stdout);
		assert.ok(local.file('.env').includes(`TB_VERSION=${VERSION}`));
		assert.match(changed.stdout, /base URL.*http:/i);
		assert.doesNotMatch(same.stdout, /base URL/i);
		assert.match(help.stdout, /-Yes[^-]*agree\s+to install or start Docker/);
	});

	test('failures', async () => {
		const [pull, limit, install, busy, deviceBusy, foreign, windowsContainers] = await Promise.all([
			runPs('-Yes', { docker: { pull: 'fail' } }),
			runPs('-Yes', { docker: { pull: 'limit' } }),
			runPs('-Yes', { docker: { install: 'fail' } }),
			runPs('-Yes', {
				setup: `function Get-NetTCPConnection { [pscustomobject]@{ LocalAddress = '::'; LocalPort = 8080; OwningProcess = 0 } }
function Get-NetUDPEndpoint { [pscustomobject]@{ LocalAddress = '0.0.0.0'; LocalPort = 5685; OwningProcess = 0 } }`,
			}),
			runPs('-Yes', {
				setup: `function Get-NetTCPConnection { [pscustomobject]@{ LocalAddress = '::'; LocalPort = 9090; OwningProcess = 0 } }`,
			}),
			runPs('-Yes', { files: { 'docker-compose.yml': 'mine' } }),
			runPs('-Yes', { setup: `function docker { $global:LASTEXITCODE = 0; 'windows' }` }),
		]);
		for (const r of [pull, limit, install]) assert.match(r.stderr, /THROWN/);
		assert.equal(existsSync(join(pull.home, 'thingsboard')), false);
		assert.match(limit.stderr, /docker login/);
		assert.match(install.file('.installer'), /^DB_INITIALIZED=0$/m);
		assert.match(install.stderr, /install\.log/);
		assert.match(install.stderr, /again, without -Yes/);
		stops(busy, /8080\/tcp/, /5685\/udp/);
		assert.ok(busy.stderr.includes(`${COMMAND} -Port 8081 -Yes`), busy.stderr);
		stops(deviceBusy, /9090\/tcp/);
		const neighbours = await runPs('-Yes -Port 9089', {
			setup: `function Get-NetTCPConnection { 9089, 9090 | ForEach-Object { [pscustomobject]@{ LocalAddress = '::'; LocalPort = $_; OwningProcess = 0 } } }`,
		});
		stops(neighbours, /-Port 9091 -IntegrationsPort 9092 /);
		assert.ok(deviceBusy.stderr.includes(`${COMMAND} -IntegrationsPort 9091 -Yes`), deviceBusy.stderr);
		stops(foreign, /-Dir/);
		stops(windowsContainers, /Linux containers/);

		const unattended = await runPs('-Yes', { after: install, docker: { install: 'ok' } });
		assert.match(unattended.stderr, /THROWN.*not finished/);
		assert.ok(!unattended.dockerCalls.some((c) => /down|volume rm/.test(c)));
		const again = await runPs('', { after: install, docker: { install: 'ok' }, answers: 'y\n' });
		ok(again);
		assert.ok(changes(again).includes('volume rm tb-installer-postgres-data'));
	});

	test('data of an earlier installation is safe', async () => {
		const unfinished = (users: number | 'error') =>
			installed(VERSION, {
				files: { '.installer': 'FORMAT=1\nDB_INITIALIZED=0\n' },
				docker: { users, running: false },
				answers: 'y\n',
			});
		const custom = "TB_POSTGRES_PASSWORD='pa$$word #1'";
		const lost = env(VERSION).replace(/TB_POSTGRES_PASSWORD.*\n/, '');
		const [used, unknown, list, gone, noPassword, kept] = await Promise.all([
			runPs('', unfinished(1)),
			runPs('', unfinished('error')),
			runPs('-Yes', installed(VERSION, { docker: { volumeList: 'fail' } })),
			runPs('-Yes', installed(VERSION, { docker: { volumes: [], running: false } })),
			runPs('-Yes', installed(VERSION, { files: { '.env': lost } })),
			runPs(
				'-Yes',
				installed(VERSION, {
					files: {
						'.env': env(VERSION)
							.replace('TB_POSTGRES_PASSWORD=secret', () => custom)
							.replace('UI_BIND=127.0.0.1', 'UI_BIND=10.0.0.5'),
					},
				})
			),
		]);
		ok(used);
		assert.match(used.file('.installer'), /^DB_INITIALIZED=1$/m);
		assert.match(unknown.stderr, /THROWN/);
		for (const r of [used, unknown]) assert.ok(!r.dockerCalls.some((c) => /down|volume rm|INSTALL_TB/.test(c)));
		stops(list);
		stops(gone, /database/);
		stops(noPassword, /password/);
		ok(kept);
		assert.ok(kept.file('.env').includes(`${custom}\n`));
		assert.match(kept.file('.env'), /^TB_UI_BIND=10\.0\.0\.5$/m);
	});

	test('the port for integrations', async () => {
		const files = { '.env': `${env(VERSION)}TB_INTEGRATIONS_PORT=9091\n` };
		const [fresh, usual, kept, refused, changed] = await Promise.all([
			runPs('-Yes -IntegrationsPort 9091'),
			runPs('-Yes', installed(VERSION)),
			runPs('-Yes', installed(VERSION, { files })),
			runPs('-Yes -IntegrationsPort 9092', installed(VERSION, { files })),
			runPs('-Yes -Reconfigure -IntegrationsPort 9092', installed(VERSION, { files })),
		]);
		const port = (r: Result) => r.file('.env').match(/^TB_INTEGRATIONS_PORT=(.*)$/m)?.[1];
		assert.deepEqual([fresh, usual, kept, refused, changed].map(port), ['9091', '9090', '9091', '9091', '9092']);
		stops(refused, /-Reconfigure/);
	});

	test('the update question names both versions', async () => {
		const r = await runPs('', installed(`${FAMILY}.0`, { answers: 'n\n' }));
		assert.match(r.stdout, /from 4\.4\.0 to 4\.4\.2\.1\?/);
	});

	test('the printed command does not remove data of another folder', async () => {
		assert.match((await runPs('-Yes')).stdout, /cd '.*' -ErrorAction Stop; docker compose down --volumes/);
	});

	test('second run', async () => {
		const older = `${FAMILY}.0`;
		const [same, announced, updated, failedPull, family, downgrade, other, reconfigured, noEnv, emptied] =
			await Promise.all([
				runPs('-Yes', installed()),
				runPs('-Yes', installed(older)),
				runPs('-Yes -Upgrade', installed(older)),
				runPs('-Yes -Upgrade', installed(older, { docker: { pull: 'fail' } })),
				runPs('-Yes -Upgrade', installed('4.3.1.9')),
				runPs(`-Yes -Version ${VERSION}`, installed(`${FAMILY}.99`)),
				runPs('-Yes -Port 9000', installed()),
				runPs('-Yes -Reconfigure -Expose network', installed()),
				runPs('-Yes', { docker: { volumes: VOLUMES }, files: { '.installer': 'FORMAT=1\nDB_INITIALIZED=1\n' } }),
				runPs('', installed(VERSION, { docker: { volumes: [], running: false }, answers: 'y\n1\n' })),
			]);
		for (const r of [same, announced, updated, reconfigured, emptied]) ok(r);
		assert.deepEqual(changes(same), [`compose up -d #${VERSION}`]);
		assert.match(same.file('.env'), /^MINE=1$/m);
		assert.deepEqual(changes(announced), [`compose up -d #${older}`]);
		assert.match(announced.stdout, /-Upgrade/);
		assert.deepEqual(changes(updated), [`compose pull #${VERSION}`, `compose up -d #${VERSION}`]);
		assert.match(updated.file('.env'), /^TB_POSTGRES_PASSWORD=secret$/m);
		assert.match(failedPull.stderr, /THROWN/);
		assert.equal(failedPull.file('.env'), env(older));
		stops(family, /upgrade-instructions/);
		stops(downgrade, /older/);
		stops(other, /-Reconfigure/);
		assert.match(reconfigured.file('.env'), /^TB_UI_BIND=0\.0\.0\.0$/m);
		stops(noEnv, /\.env is missing/);
		assert.ok(changes(emptied).some((c) => c.includes('INSTALL_TB')));
	});

	test('no Docker', async () => {
		// Started as a process of its own: in a pipeline its progress bar becomes hundreds of lines.
		const winget = `function winget { throw 'winget must not run in a pipeline' }
function Start-Process { Add-Content -LiteralPath (Join-Path $env:USERPROFILE 'calls') -Value "start $($args | ForEach-Object { $_ })"; [pscustomobject]@{ ExitCode = $(if ($env:WINGET_FAILS) { 1 } else { 0 }) } }`;
		const [consent, no, none, failed] = await Promise.all([
			runPs('', { noDocker: true, setup: winget, answers: 'y\n' }),
			runPs('', { noDocker: true, setup: winget, answers: 'n\n' }),
			runPs('-Yes', { noDocker: true }),
			runPs('-Yes', { noDocker: true, setup: winget, env: { WINGET_FAILS: '1' } }),
		]);
		ok(consent);
		assert.match(calls(consent), /winget .*install .*Docker\.DockerDesktop .*--source winget/);
		assert.doesNotMatch(calls(consent), /accept/);
		assert.match(consent.stdout, /restart/i);
		for (const r of [no, none, failed]) stops(r, /desktop\/setup\/install\/windows-install/);
		assert.equal(calls(no), '');
	});
	test('new Windows without WSL', async () => {
		const wsl = (code: number) => `function wsl.exe { $global:LASTEXITCODE = ${code} }`;
		const winget = `function winget {}
function Start-Process { [pscustomobject]@{ ExitCode = 0 } }`;
		const [installed, stopped, hasWsl] = await Promise.all([
			runPs('', { noDocker: true, setup: `${winget}\n${wsl(50)}`, answers: 'y\n' }),
			runPs('-Yes', { docker: { server: 'stopped' }, setup: wsl(50) }),
			runPs('-Yes', { docker: { server: 'stopped' }, setup: wsl(0) }),
		]);
		ok(installed);
		assert.match(installed.stdout, /wsl --install --no-distribution/);
		stops(stopped, /wsl --install --no-distribution/);
		assert.doesNotMatch(hasWsl.stderr, /wsl/);
	});
	test('Docker Desktop is stopped', async () => {
		const start = `function Start-Process { Set-Content -LiteralPath (Join-Path $env:HOME 'docker-running') -Value 1; Add-Content -LiteralPath (Join-Path $env:HOME 'calls') -Value "start $args" }`;
		const [started, never, console] = await Promise.all([
			runPs('-Yes', { docker: { server: 'until-started' }, desktop: true, setup: start }),
			runPs('-Yes', { docker: { server: 'until-started' }, desktop: true }),
			runPs('-Yes', { noDocker: true, desktop: true }),
		]);
		ok(started);
		assert.match(calls(started), /Docker Desktop\.exe/);
		stops(never, /not running/);
		stops(console, /new PowerShell window/);
	});
	test('no answer from the web interface', async () => {
		const r = await runPs('-Yes', { setup: `function Invoke-RestMethod { throw 'refused' }` });
		assert.match(r.stderr, /THROWN[\s\S]*docker compose logs/);
	});
	test('setup is already done', async () => {
		const r = await runPs(
			'-Yes',
			installed(VERSION, { setup: `function Invoke-RestMethod { [pscustomobject]@{ status = 'READY' } }` })
		);
		ok(r);
		assert.doesNotMatch(r.stdout, /administrator/);
	});
});
