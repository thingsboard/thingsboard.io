import { spawn } from 'node:child_process';
import { accessSync, chmodSync, constants, existsSync, mkdirSync, mkdtempSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderInstaller } from '../../src/installer/render.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
export const compose = read('../../src/installer/docker-compose.yml');
export const script = renderInstaller(read('../../src/installer/install.sh'), compose);

/** What the fake `docker` finds and does. */
export interface DockerState {
	volumes: string[];
	running: boolean;
	server: 'ok' | 'stopped' | 'denied';
	compose: boolean;
	memory: number;
	pull: 'ok' | 'fail' | 'limit';
	install: 'ok' | 'fail';
}

export interface Scenario {
	docker?: Partial<DockerState>;
	/** Files in the install directory, `~/thingsboard`. */
	files?: Record<string, string>;
	/** Bodies of fake commands (`sh`), added to or replacing the defaults. `null` removes a command. */
	commands?: Record<string, string | null>;
	/** What the user types, one answer per line. Without it there is no terminal. */
	answers?: string;
	env?: Record<string, string>;
	osRelease?: string;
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
	'sh bash env cat sed grep awk mktemp mv cp rm rmdir chmod mkdir tr head tail od ls cut sort dirname date tee touch id openssl true false printf wc'.split(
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

export async function runScript(args: string[], scenario: Scenario = {}): Promise<Result> {
	const home = scenario.after?.home ?? mkdtempSync(join(tmpdir(), 'tb-installer-test-'));
	const work = mkdtempSync(join(tmpdir(), 'tb-installer-bin-'));
	const bin = join(work, scenario.binDir ?? 'bin');
	mkdirSync(bin, { recursive: true });
	const commands = { ...DEFAULT_COMMANDS, ...scenario.commands };
	for (const tool of TOOLS) {
		const path = which(tool);
		if (path && !(tool in commands)) symlinkSync(path, join(bin, tool));
	}
	for (const [name, body] of Object.entries(commands)) {
		if (body === null) continue;
		writeFileSync(join(bin, name), `#!/bin/sh\n${body}\n`);
		chmodSync(join(bin, name), 0o755);
	}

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
		...earlier,
		...scenario.docker,
	};
	writeFileSync(stateFile, JSON.stringify(state));
	const callsFile = join(work, 'calls');
	writeFileSync(callsFile, '');
	const osRelease = join(work, 'os-release');
	writeFileSync(osRelease, scenario.osRelease ?? 'ID=ubuntu\n');
	if (scenario.files) {
		mkdirSync(join(home, 'thingsboard'), { recursive: true });
		for (const [name, text] of Object.entries(scenario.files)) writeFileSync(join(home, 'thingsboard', name), text);
	}
	const terminal = join(work, 'terminal');
	if (scenario.answers !== undefined) writeFileSync(terminal, scenario.answers);

	const child = spawn(SHELL, ['-s', '--', ...args], {
		cwd: work,
		env: {
			PATH: bin,
			HOME: home,
			TMPDIR: work,
			LC_ALL: 'C',
			FAKE_DOCKER_STATE: stateFile,
			FAKE_DOCKER_CALLS: callsFile,
			TB_INSTALL_TTY: terminal,
			TB_INSTALL_OS_RELEASE: osRelease,
			...scenario.env,
		},
	});
	let stdout = '';
	let stderr = '';
	child.stdout.on('data', (chunk) => (stdout += chunk));
	child.stderr.on('data', (chunk) => (stderr += chunk));
	child.stdin.on('error', () => {}); // the script may end before it is read in full
	child.stdin.end(scenario.source ?? script);
	const code = await new Promise<number>((resolve, reject) => {
		child.on('error', reject);
		child.on('close', (exit) => resolve(exit ?? -1));
	});
	return {
		code,
		stdout,
		stderr,
		home,
		dockerCalls: readFileSync(callsFile, 'utf8').split('\n').filter(Boolean),
		file: (name) => readFileSync(join(home, 'thingsboard', name), 'utf8'),
	};
}

/** Runs one line of shell with the functions of the script, without starting the installation. */
export function runFunction(call: string, scenario: Scenario = {}): Promise<Result> {
	const functions = script.trimEnd().split('\n').slice(0, -1).join('\n');
	return runScript([], { ...scenario, source: `${functions}\n${call}\n` });
}
