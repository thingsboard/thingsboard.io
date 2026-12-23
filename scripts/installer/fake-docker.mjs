// Stands in for `docker` in the installer tests. Its world is a JSON file, FAKE_DOCKER_STATE;
// every call is appended to `calls`. Plain JavaScript without imports of ours: it runs from PATH.
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';

const file = process.env.FAKE_DOCKER_STATE;
const state = JSON.parse(readFileSync(file, 'utf8'));
const args = process.argv.slice(2);
let line = args.join(' ');
const save = () => writeFileSync(file, JSON.stringify(state));
const fail = (message, code = 1) => {
	console.error(message);
	process.exit(code);
};

// The version Compose would use comes from .env in the current directory.
const version = existsSync('.env') ? (readFileSync('.env', 'utf8').match(/^TB_VERSION=(\S+)/m)?.[1] ?? '') : '';
// Compose prefers these variables to .env, so the installer must not pass them on.
const leaked = Object.keys(process.env).filter((n) =>
	/^(TB_(VERSION|EXPOSE|UI_|DEVICE_|INTEGRATIONS_|POSTGRES_)|COMPOSE_)/.test(n)
);
if (leaked.length) line += ` LEAKED:${leaked}`;
appendFileSync(process.env.FAKE_DOCKER_CALLS, line + (args[0] === 'compose' && version ? ` #${version}` : '') + '\n');

if (line.startsWith('compose version')) {
	if (!state.compose && !existsSync(`${process.env.HOME}/compose-on`))
		fail("docker: 'compose' is not a docker command.");
	console.log('2.40.0');
	process.exit(0);
}
if (
	state.server === 'stopped' ||
	(state.server === 'until-started' && !existsSync(`${process.env.HOME}/docker-running`))
)
	fail('Cannot connect to the Docker daemon at unix:///var/run/docker.sock.');
if (state.server === 'denied' && !process.env.FAKE_ROOT)
	fail('permission denied while trying to connect to the Docker daemon socket');

if (args[0] === 'version') console.log('29.0.0');
else if (args[0] === 'info') console.log(line.includes('MemTotal') ? state.memory : '/');
else if (line.startsWith('volume ls') && state.volumeList === 'fail') fail('context deadline exceeded');
else if (args[0] === 'ps') console.log(state.running ? 'abc123' : '');
else if (line.startsWith('volume ls')) console.log(state.volumes.join('\n'));
else if (line.startsWith('volume rm')) state.volumes = state.volumes.filter((v) => !args.includes(v));
else if (args[0] === 'compose') {
	const command = args[1];
	if (command === 'pull' && state.pull === 'fail') fail('failed to resolve reference');
	if (command === 'pull' && state.pull === 'limit') fail('toomanyrequests: You have reached your pull rate limit.');
	if (command === 'exec') {
		if (state.users === 'missing') fail('ERROR:  relation "tb_user" does not exist');
		if (state.users === 'error') fail('could not connect to server');
		console.log(state.users);
	}
	if (command === 'up' || command === 'run')
		state.volumes = ['tb-installer-postgres-data', 'tb-installer-license-data'];
	if (command === 'up' && args.at(-1) !== 'postgres') state.running = true;
	if (command === 'run' && state.install === 'fail') {
		save();
		fail('Unexpected error during ThingsBoard installation!');
	}
	if (command === 'down') state.running = false;
}
save();
