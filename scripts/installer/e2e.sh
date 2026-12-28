#!/usr/bin/env bash
# Runs the real installer with real Docker: install, repeat, break, start over, update, remove.
# Run it by hand before a release, on Linux, with `pnpm dev` running:
#   curl -fsSo /tmp/install.sh http://localhost:4321/install.sh && scripts/installer/e2e.sh /tmp/install.sh
# Uses ports 18080, 18081, 1883, 8883, 7070, 9090, 9091 and 5683-5688. Refuses to run next to a real installation.
set -u

SCRIPT="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
WORK="$(mktemp -d)"
DIR="$WORK/it's tb"
STATE_URL=http://127.0.0.1:18080/api/noauth/setup/state
export TB_INSTALL_TTY=/nonexistent

fail() {
	echo "e2e: FAILED: $*" >&2
	exit 1
}
step() { printf '\n=== %s (%ss)\n' "$*" "$SECONDS"; }
installer() { bash -s -- --dir "$DIR" --port 18080 "$@" <"$SCRIPT"; }
compose() { (cd "$DIR" && docker compose "$@"); }
# Kills a process and everything it started, and nothing else.
kill_tree() {
	local child
	for child in $(pgrep -P "$1"); do kill_tree "$child"; done
	kill -9 "$1" 2>/dev/null
}
cleanup() {
	[ ! -f "$DIR/docker-compose.yml" ] || compose down --volumes --remove-orphans >/dev/null 2>&1
	rm -rf "$WORK"
}

[ -z "$(docker volume ls -q --filter name=tb-installer-)" ] || fail "tb-installer volumes already exist"
trap cleanup EXIT

current="$(sed -n "s/^SCRIPT_VERSION='\(.*\)'/\1/p" "$SCRIPT")"
family="$(echo "$current" | cut -d. -f1-2)"
previous="${E2E_PREVIOUS:-$family.0}"

step "an interrupted database setup"
installer --yes --version "$previous" >"$WORK/first.log" 2>&1 &
pid=$!
until grep -qs 'Installing\|Starting ThingsBoard' "$DIR/install.log"; do
	kill -0 $pid 2>/dev/null || { cat "$WORK/first.log"; fail "the installer ended early"; }
	sleep 1
done
sleep 5
kill_tree $pid # the container keeps running, as when an SSH session drops
grep -q DB_INITIALIZED=0 "$DIR/.installer" || fail "the setup is not marked as unfinished"
installer --yes && fail "--yes must not start over"

step "a clean start"
echo y >"$WORK/yes"
TB_INSTALL_TTY="$WORK/yes" installer --no-open --version "$previous" || fail "clean start"
curl -fsS "$STATE_URL" | grep LICENSE_REQUIRED || fail "setup state"

step "published ports"
for service in postgres tb-web-report thingsboard; do
	[ -n "$(compose ps -q $service)" ] || fail "$service does not run"
done
[ -z "$(docker port "$(compose ps -q postgres)")" ] || fail "PostgreSQL is published"
[ -z "$(docker port "$(compose ps -q tb-web-report)")" ] || fail "tb-web-report is published"
docker port "$(compose ps -q thingsboard)" | grep -v '127\.0\.0\.1:' && fail "a port is open to the network"

step "a second run changes nothing"
before="$(compose ps -q | sort)"
installer --yes || fail "second run"
[ "$before" = "$(compose ps -q | sort)" ] || fail "containers were recreated"

step "other settings, chosen in the questions"
# An address that the user wrote into .env stays, because the first answer does not change.
sed -i 's/^TB_DEVICE_BIND=.*/TB_DEVICE_BIND=127.0.0.2/' "$DIR/.env"
# Change them: yes; reachable from: as before; web interface: 18081; remote integrations: 9091; update: no.
printf 'y\n\n18081\n9091\n\n' >"$WORK/answers"
TB_INSTALL_TTY="$WORK/answers" bash -s -- --dir "$DIR" --no-open <"$SCRIPT" || fail "change of settings"
curl -fsS http://127.0.0.1:18081/api/noauth/setup/state >/dev/null || fail "the new port does not answer"
docker port "$(compose ps -q thingsboard)" 9090 | grep -qx '127.0.0.2:9091' || fail "the integrations port or its address"
installer --yes --reconfigure --integrations-port 9090 || fail "change of settings with options"

if [ "$previous" != "$current" ]; then
	step "update from $previous to $current"
	installer --yes --upgrade || fail "update"
	docker inspect -f '{{.Config.Image}}' "$(compose ps -q thingsboard)" | grep -q ":$current\$" || fail "version after the update"
	# ThingsBoard updates the database in the background after it has started: 4.4.2.1 is 4004002001.
	expected="$(echo "$current.0.0" | awk -F. '{ printf "%d%03d%03d%03d", $1, $2, $3, $4 }')"
	for _ in $(seq 60); do
		schema="$(compose exec -T postgres psql -U postgres -d thingsboard -Atc 'select schema_version from tb_schema_settings')"
		[ "$schema" = "$expected" ] && break
		sleep 2
	done
	[ "$schema" = "$expected" ] || fail "the database is at $schema, not $expected"
fi

echo
echo "e2e: ok"
