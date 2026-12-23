import { spawn } from 'node:child_process';
import {
	accessSync,
	chmodSync,
	constants,
	existsSync,
	mkdirSync,
	mkdtempSync,
	readFileSync,
	symlinkSync,
	writeFileSync,
} from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderInstaller } from '../../src/installer/render.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
export const compose = read('../../src/installer/docker-compose.yml');
/** The tests compare versions, so they run with a fixed one and do not depend on the next release. */
export const VERSION = '4.4.2.1';
export const withVersion = (text: string) =>
	text.replace(/^(\$ScriptVersion = |SCRIPT_VERSION=)'.*'/m, `$1'${VERSION}'`);
export const script = withVersion(renderInstaller(read('../../src/installer/install.sh'), compose));

/** The `ports` entries of a service, read by indentation: the repo has no YAML parser. */
export function portsOf(service: string): string[] {
	const block = compose.match(new RegExp(`^  ${service}:\\n((?:    .*\\n)+)`, 'm'))?.[1];
	if (!block) throw new Error(`no service ${service}`);
	const list = block.match(/^ {4}ports:\n((?: {6}- .*\n)+)/m)?.[1] ?? '';
	return [...list.matchAll(/- "(.*)"/g)].map((m) => m[1]);
}

/** Every port that ThingsBoard publishes with the default settings, like `8080/tcp`, sorted. */
export const PUBLISHED = portsOf('thingsboard')
	.flatMap((entry) => {
		const [, host, , kind = 'tcp'] =
			entry
				.replace('${TB_UI_PORT}', '8080')
				.replace('${TB_INTEGRATIONS_PORT}', '9090')
				.match(/^\$\{\w+\}:([\d-]+):([\d-]+)(?:\/(\w+))?$/) ?? [];
		const [first, last = first] = host.split('-').map(Number);
		return Array.from({ length: last - first + 1 }, (_, i) => `${first + i}/${kind}`);
	})
	.sort();

/** What the fake `docker` finds and does. */
export interface DockerState {
	volumes: string[];
	running: boolean;
	/** `until-started`: stopped until the file ~/docker-running exists. `denied`: only root may connect. */
	server: 'ok' | 'stopped' | 'denied' | 'until-started';
	compose: boolean;
	memory: number;
	pull: 'ok' | 'fail' | 'limit';
	install: 'ok' | 'fail';
	/** Accounts in the database: a number, no such table, or PostgreSQL does not answer. */
	users: number | 'missing' | 'error';
	volumeList: 'ok' | 'fail';
}

export interface Scenario {
	docker?: Partial<DockerState>;
	/** Files in the install directory, `~/thingsboard`. */
	files?: Record<string, string>;
	/** Bodies of fake commands (`sh`), added to or replacing the defaults. `null` removes a command. */
	commands?: Record<string, string | null>;
	/** What the user types, one answer per line. Without it there is no terminal. */
	answers?: string;
	env?: Record<string, string | undefined>;
	osRelease?: string;
	/** `docker` appears only once the directory ~/docker-on has it. */
	dockerLater?: boolean;
	/** Directory of the commands, relative to a temporary one. */
	binDir?: string;
	/** Run in the home directory of an earlier run, with its Docker state. */
	after?: Result;
	/** The script to run instead of the rendered one. */
	source?: string;
}

export interface Result {
	code: number;
	stdout: string;
	stderr: string;
	dockerCalls: string[];
	home: string;
	/** Reads a file of the install directory. */
	file(name: string): string;
}

const SHELL = process.env.TB_TEST_BASH ?? 'bash';

// The scripts see only these commands, so a Docker or Homebrew on the test machine cannot leak in.
const TOOLS =
	'sh bash env cat sed grep awk mktemp mv rm mkdir tr head tail od ls cut touch ln id openssl true false printf'.split(
		' '
	);

const DEFAULT_COMMANDS: Record<string, string> = {
	uname: 'case "$1" in -m) echo x86_64 ;; -r) echo 6.8.0-generic ;; *) echo Linux ;; esac',
	docker: `exec '${process.execPath}' '${fileURLToPath(new URL('./fake-docker.mjs', import.meta.url))}' "$@"`,
	ss: ':',
	sleep: ':',
	df: 'printf "Filesystem 1024-blocks Used Available Capacity Mounted\\n/dev/sda 900000000 1 800000000 1%% /\\n"',
	ip: 'echo "1.1.1.1 via 192.168.1.1 dev eth0 src 192.168.1.10 uid 1000"',
	curl: `echo '{"status":"LICENSE_REQUIRED"}'`,
};

function which(tool: string): string | undefined {
	for (const dir of (process.env.PATH ?? '').split(delimiter)) {
		const path = join(dir, tool);
		try {
			accessSync(path, constants.X_OK);
			return path;
		} catch {
			// not in this directory
		}
	}
}

/** Creates the home directory, the files in it and the state of the fake Docker. */
export function prepare(scenario: Scenario) {
	const home = scenario.after?.home ?? mkdtempSync(join(tmpdir(), 'tb-installer-test-'));
	const work = mkdtempSync(join(tmpdir(), 'tb-installer-bin-'));
	const stateFile = join(home, '.fake-docker.json');
	const earlier = existsSync(stateFile) ? (JSON.parse(readFileSync(stateFile, 'utf8')) as DockerState) : undefined;
	const state: DockerState = {
		volumes: [],
		running: false,
		server: 'ok',
		compose: true,
		memory: 16e9,
		pull: 'ok',
		install: 'ok',
		users: 'missing',
		volumeList: 'ok',
		...earlier,
		...scenario.docker,
	};
	writeFileSync(stateFile, JSON.stringify(state));
	const callsFile = join(work, 'calls');
	writeFileSync(callsFile, '');
	if (scenario.files) {
		mkdirSync(join(home, 'thingsboard'), { recursive: true });
		for (const [name, text] of Object.entries(scenario.files)) writeFileSync(join(home, 'thingsboard', name), text);
	}
	return { home, work, env: { FAKE_DOCKER_STATE: stateFile, FAKE_DOCKER_CALLS: callsFile } };
}

// The tests start dozens of shells at once; on a small CI machine they would all run into the timeout.
let free = availableParallelism();
const waiting: (() => void)[] = [];

/** Runs a program to its end, when it is its turn. */
export async function run(...args: Parameters<typeof runNow>): Promise<Result> {
	if (free > 0) free--;
	else await new Promise<void>((resolve) => waiting.push(resolve));
	try {
		return await runNow(...args);
	} finally {
		const next = waiting.shift();
		if (next) next();
		else free++;
	}
}

async function runNow(
	world: ReturnType<typeof prepare>,
	command: string,
	args: string[],
	env: NodeJS.ProcessEnv,
	input = ''
): Promise<Result> {
	const child = spawn(command, args, {
		cwd: world.work,
		env: { ...env, ...world.env },
		timeout: 40_000,
		killSignal: 'SIGKILL',
	});
	let stdout = '';
	let stderr = '';
	child.stdout.on('data', (chunk) => (stdout += chunk));
	child.stderr.on('data', (chunk) => (stderr += chunk));
	child.stdin.on('error', () => {}); // the script may end before it is read in full
	child.stdin.end(input);
	const code = await new Promise<number>((resolve, reject) => {
		child.on('error', reject);
		child.on('close', (exit) => resolve(exit ?? -1));
	});
	return {
		code,
		stdout,
		stderr,
		home: world.home,
		dockerCalls: readFileSync(world.env.FAKE_DOCKER_CALLS, 'utf8').split('\n').filter(Boolean),
		file: (name) => readFileSync(join(world.home, 'thingsboard', name), 'utf8'),
	};
}

export async function runScript(args: string[], scenario: Scenario = {}): Promise<Result> {
	const world = prepare(scenario);
	const { home, work } = world;
	const bin = join(work, scenario.binDir ?? 'bin');
	mkdirSync(bin, { recursive: true });
	const commands = { ...DEFAULT_COMMANDS, ...scenario.commands };
	for (const tool of TOOLS) {
		const path = which(tool);
		if (path && !(tool in commands)) symlinkSync(path, join(bin, tool));
	}
	for (const [name, body] of Object.entries(commands)) {
		if (body === null) continue;
		if (name === 'docker' && scenario.dockerLater) {
			writeFileSync(join(work, 'docker-later'), `#!/bin/sh\n${body}\n`);
			chmodSync(join(work, 'docker-later'), 0o755);
			continue;
		}
		writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`);
		chmodSync(join(bin, name), 0o755);
	}

	const osRelease = join(work, 'os-release');
	writeFileSync(osRelease, scenario.osRelease ?? 'ID=ubuntu\n');
	const terminal = join(work, 'terminal');
	if (scenario.answers !== undefined) writeFileSync(terminal, scenario.answers);

	const env = {
		PATH: scenario.dockerLater ? `${bin}${delimiter}${join(home, 'docker-on')}` : bin,
		HOME: home,
		TMPDIR: work,
		LC_ALL: 'C',
		TB_INSTALL_TTY: terminal,
		TB_INSTALL_OS_RELEASE: osRelease,
		...scenario.env,
	};
	return run(world, SHELL, ['-s', '--', ...args], env, scenario.source ?? script);
}

/** Runs one line of shell with the functions of the script, without starting the installation. */
export function runFunction(call: string, scenario: Scenario = {}): Promise<Result> {
	const functions = script.trimEnd().split('\n').slice(0, -1).join('\n');
	return runScript([], { ...scenario, source: `${functions}\n${call}\n` });
}
