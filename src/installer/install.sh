#!/usr/bin/env bash
#
# Installs ThingsBoard on Docker: one server, PostgreSQL, in-memory queue.
#
#   curl -fsSL https://thingsboard.io/install | bash
#   curl -fsSL https://thingsboard.io/install | bash -s -- --expose network --port 9000
#
# To read it first:
#
#   curl -fsSL https://thingsboard.io/install -o install.sh && less install.sh && bash install.sh
#
# Run it again to start, repair or update the installation; data and settings are kept.
# Works with bash 3.2, the version macOS has.

SCRIPT_VERSION='@@TB_VERSION@@'
DOCS='https://thingsboard.io/docs/pe'
DB_VOLUME='tb-installer-postgres-data'

print_help() {
	cat <<EOF_HELP
Installs or updates ThingsBoard on Docker.

  curl -fsSL https://thingsboard.io/install | bash -s -- [options]

  --expose local|network  Who can reach ThingsBoard: only this computer (default),
                          or every device in the network
  --port <number>         Port of the web interface (default: 8080)
  --version <x.y.z>       ThingsBoard version (default: $SCRIPT_VERSION)
  --dir <path>            Where to keep the files (default: ~/thingsboard)
  --yes                   Do not ask; use the options and the defaults
  --upgrade               With --yes: allow an update to a newer version
  --reconfigure           Change the settings of an existing installation
  --no-open               Do not open the browser
  --help                  Show this text

Documentation: $DOCS/installation/docker/
EOF_HELP
}

# --- Messages and questions -------------------------------------------------

say() { printf '%s\n' "$*"; }
warn() { printf 'Warning: %s\n' "$*" >&2; }
die() {
	printf '\nError: %s\n' "$*" >&2
	exit 1
}

# Standard input is this script, so answers come from the terminal, on descriptor 3.
open_tty() {
	local tty="${TB_INSTALL_TTY:-/dev/tty}"
	HAVE_TTY=0
	if (: <"$tty") 2>/dev/null; then
		exec 3<"$tty"
		HAVE_TTY=1
	fi
}
have_tty() { [ "$HAVE_TTY" = 1 ]; }

# ask_yes QUESTION: the default answer is no; --yes answers yes.
ask_yes() {
	local answer=''
	[ "$ASSUME_YES" = 1 ] && return 0
	have_tty || return 1
	printf '%s [y/N] ' "$1" >&2
	read -r answer <&3 || true
	case "$answer" in [yY] | [yY][eE][sS]) return 0 ;; *) return 1 ;; esac
}

# --- Files with KEY=VALUE lines ---------------------------------------------

# read_kv FILE KEY: prints the value, or nothing.
read_kv() {
	[ -f "$1" ] || return 0
	tr -d '\r' <"$1" | sed -n "s/^$2=//p" | tail -n 1 | sed -e 's/^"\(.*\)"$/\1/' -e "s/^'\(.*\)'\$/\1/"
}

# set_kv FILE KEY VALUE: replaces or appends one line, keeps the others.
set_kv() {
	local tmp="$1.tmp.$$"
	(
		umask 077
		{ [ ! -f "$1" ] || tr -d '\r' <"$1"; } | KV_KEY="$2" KV_VALUE="$3" awk '
			index($0, ENVIRON["KV_KEY"] "=") == 1 { if (!done) print ENVIRON["KV_KEY"] "=" ENVIRON["KV_VALUE"]; done = 1; next }
			{ print }
			END { if (!done) print ENVIRON["KV_KEY"] "=" ENVIRON["KV_VALUE"] }' >"$tmp"
	) && mv -f "$tmp" "$1" || die "Cannot write $1."
}

# --- Versions ---------------------------------------------------------------

is_version() {
	case "$1" in *[!0-9.]* | .* | *. | *..*) return 1 ;; *.*.*.*.*) return 1 ;; *.*.*) return 0 ;; *) return 1 ;; esac
}

family() { printf '%s\n' "$1" | cut -d. -f1-2; }

# compare_versions A B: prints -1, 0 or 1. Missing parts count as 0.
compare_versions() {
	printf '%s %s\n' "$1" "$2" | awk '{
		split($1, a, "."); split($2, b, ".")
		for (i = 1; i <= 4; i++) {
			if (a[i] + 0 < b[i] + 0) { print -1; exit }
			if (a[i] + 0 > b[i] + 0) { print 1; exit }
		}
		print 0
	}'
}

# decide_action INSTALLED TARGET: prints same, update, refuse-family or refuse-downgrade.
decide_action() {
	case "$(compare_versions "$1" "$2")" in
	0) echo same ;;
	1) echo refuse-downgrade ;;
	*) if [ "$(family "$1")" = "$(family "$2")" ]; then echo update; else echo refuse-family; fi ;;
	esac
}

# --- Options ----------------------------------------------------------------

parse_args() {
	TB_DIR="${TB_HOME:-$HOME/thingsboard}"
	TB_TARGET="${TB_VERSION:-}"
	TB_EXPOSE='' TB_UI_PORT=''
	ASSUME_YES=0 ALLOW_UPGRADE=0 RECONFIGURE=0 NO_OPEN=0
	# Compose prefers variables of the shell to .env, so none of these may leak in.
	unset TB_VERSION TB_UI_BIND TB_DEVICE_BIND TB_POSTGRES_PASSWORD
	unset COMPOSE_FILE COMPOSE_PROJECT_NAME COMPOSE_PROFILES COMPOSE_ENV_FILES
	export -n TB_EXPOSE TB_UI_PORT

	while [ $# -gt 0 ]; do
		case "$1" in
		--expose | --port | --version | --dir)
			case "${2:-}" in '' | --*) die "$1 needs a value." ;; esac
			case "$1" in
			--expose) TB_EXPOSE="$2" ;;
			--port) TB_UI_PORT="$2" ;;
			--version) TB_TARGET="$2" ;;
			--dir) TB_DIR="$2" ;;
			esac
			shift 2
			;;
		--yes | -y) ASSUME_YES=1 && shift ;;
		--upgrade) ALLOW_UPGRADE=1 && shift ;;
		--reconfigure) RECONFIGURE=1 && shift ;;
		--no-open) NO_OPEN=1 && shift ;;
		--help | -h) print_help && exit 0 ;;
		*) die "Unknown option: $1. Run with --help to see the options." ;;
		esac
	done

	case "$TB_EXPOSE" in '' | local | network) ;; *) die "--expose must be local or network." ;; esac
	case "$TB_UI_PORT" in
	'') ;;
	*[!0-9]* | ??????*) die "--port must be a number from 1 to 65535." ;;
	*) [ "$TB_UI_PORT" -ge 1 ] && [ "$TB_UI_PORT" -le 65535 ] || die "--port must be a number from 1 to 65535." ;;
	esac
	if [ -n "$TB_TARGET" ]; then
		is_version "$TB_TARGET" && [ "$(family "$TB_TARGET")" = "$(family "$SCRIPT_VERSION")" ] ||
			die "This script installs ThingsBoard $(family "$SCRIPT_VERSION").x, for example --version $SCRIPT_VERSION."
	fi
	case "$TB_DIR" in /*) ;; *) TB_DIR="$PWD/$TB_DIR" ;; esac
}

# --- System and Docker ------------------------------------------------------

detect_system() {
	WSL=0 DISTRO=''
	case "$(uname -s)" in
	Linux)
		SYSTEM=linux
		case "$(uname -r)" in *[mM]icrosoft*) WSL=1 ;; esac
		DISTRO="$(read_kv "${TB_INSTALL_OS_RELEASE:-/etc/os-release}" ID)"
		;;
	Darwin) SYSTEM=macos ;;
	MINGW* | MSYS* | CYGWIN*)
		die "This script does not run in $(uname -s). For Windows, see $DOCS/installation/docker-windows/"
		;;
	*) die "$(uname -s) is not supported. See $DOCS/installation/" ;;
	esac
	case "$(uname -m)" in
	x86_64 | amd64 | aarch64 | arm64) ;;
	*) die "ThingsBoard images need a 64-bit system (x86-64 or ARM64); this one is $(uname -m)." ;;
	esac
}

# Every Docker call goes through here.
dk() { docker "$@"; }

compose_in() { # compose_in DIR ARGS...
	local dir="$1"
	shift
	(cd "$dir" && dk compose "$@") </dev/null
}
compose() { compose_in "$TB_DIR" "$@"; }

no_docker() {
	local how
	if [ "$WSL" = 1 ]; then
		how="Install Docker Desktop on Windows and turn on its WSL integration for this distribution:
  https://docs.docker.com/desktop/features/wsl/"
	elif [ "$SYSTEM" = macos ]; then
		how="Install one of these:
  Docker Desktop: https://docs.docker.com/desktop/setup/install/mac-install/
  OrbStack:       https://orbstack.dev/download"
		if command -v brew >/dev/null 2>&1; then
			how="Install Docker Desktop and open it once:
  brew install --cask docker-desktop"
		fi
	else
		case "$DISTRO" in
		ubuntu | debian | raspbian | fedora | centos | rhel)
			how="Install it with Docker's own script:
  curl -fsSL https://get.docker.com | sudo sh"
			;;
		*) how="Install it for your system: https://docs.docker.com/engine/install/" ;;
		esac
	fi
	die "Docker is not installed. $how
Then run this command again."
}

require_docker() {
	local path problem
	path="$(command -v docker)" || no_docker
	case "$path" in
	*/snap/bin/docker)
		die "Docker from snap cannot read all folders and is not supported.
Remove it and install Docker from https://docs.docker.com/engine/install/"
		;;
	esac
	if ! problem="$(dk version --format '{{.Server.Version}}' 2>&1 </dev/null)"; then
		case "$problem" in
		*"permission denied"*)
			die "Your user may not use Docker. Add it to the docker group and log in again:
  sudo usermod -aG docker \"\$USER\"
This group gives the same rights as root."
			;;
		esac
		if [ "$SYSTEM" = macos ] || [ "$WSL" = 1 ]; then
			die "Docker is not running. Open Docker Desktop (or the Docker app you use), wait until it has started, and run this command again."
		fi
		die "Docker is not running. Start it and run this command again:
  sudo systemctl start docker"
	fi
	dk compose version >/dev/null 2>&1 </dev/null ||
		die "Docker Compose v2 is missing. Install the plugin: https://docs.docker.com/compose/install/"
}

# --- Checks -----------------------------------------------------------------

# Prints "protocol address:port process" for every listener.
list_listeners() {
	if [ "$SYSTEM" = linux ] && command -v ss >/dev/null 2>&1; then
		ss -Hltnp 2>/dev/null | awk '{ name = ""; if (match($0, /\(\("[^"]+"/)) name = substr($0, RSTART + 3, RLENGTH - 4); print "tcp", $4, name }'
		ss -Hlunp 2>/dev/null | awk '{ name = ""; if (match($0, /\(\("[^"]+"/)) name = substr($0, RSTART + 3, RLENGTH - 4); print "udp", $4, name }'
	elif command -v lsof >/dev/null 2>&1; then
		lsof -nP -iTCP -sTCP:LISTEN 2>/dev/null | awk 'NR > 1 { print "tcp", $9, $1 }'
		lsof -nP -iUDP 2>/dev/null | awk 'NR > 1 && $9 !~ /->/ { print "udp", $9, $1 }'
	fi
}

# ports_in_use: one line per busy port that the chosen settings need, like "8080/tcp java".
ports_in_use() {
	list_listeners | awk -v ui="$TB_UI_PORT" -v expose="$TB_EXPOSE" '
		BEGIN { n = split(ui "/tcp 1883/tcp 8883/tcp 9090/tcp 7070/tcp 5683/udp 5684/udp 5685/udp 5686/udp 5687/udp 5688/udp", need, " ") }
		{
			port = $2; sub(/.*:/, "", port)
			address = substr($2, 1, length($2) - length(port) - 1); sub(/%.*/, "", address)
			if (expose == "local" && address !~ /^(\*|0\.0\.0\.0|\[::\]|::|127\.0\.0\.1|\[::ffff:127\.0\.0\.1\])$/) next
			key = port "/" $1
			if (!(key in busy) || busy[key] == "") busy[key] = $3
		}
		END { for (i = 1; i <= n; i++) if (need[i] in busy) print need[i] (busy[need[i]] == "" ? "" : " " busy[need[i]]) }'
}

check_ports() {
	local busy
	busy="$(ports_in_use)"
	[ -z "$busy" ] || die "These ports are used by other programs:
$(printf '%s\n' "$busy" | sed 's/^/  /')
Stop those programs, or choose another port for the web interface with --port."
}

check_resources() {
	local memory place free
	memory="$(dk info --format '{{.MemTotal}}' 2>/dev/null </dev/null)"
	case "$memory" in
	'' | *[!0-9]*) ;;
	# A machine sold as 4 GB reports a little less.
	*) [ "$memory" -ge 3700000000 ] || warn "Docker has less than 4 GB of memory; ThingsBoard may be slow or stop." ;;
	esac
	place="$(dk info --format '{{.DockerRootDir}}' 2>/dev/null </dev/null)"
	[ -n "$place" ] && [ -d "$place" ] || place="$HOME"
	free="$(df -Pk "$place" 2>/dev/null | awk 'NR == 2 { print $4 }')"
	case "$free" in
	'' | *[!0-9]*) ;;
	*) [ "$free" -ge 10000000 ] || warn "Less than 10 GB of disk space is free." ;;
	esac
}

# --- Main -------------------------------------------------------------------

main() {
	set -u
	parse_args "$@"
	open_tty
	have_tty || [ "$ASSUME_YES" = 1 ] ||
		die "There is no terminal to ask questions in. Add --yes to use the options and the defaults."
	detect_system
	require_docker
	TB_EXPOSE="${TB_EXPOSE:-local}"
	TB_UI_PORT="${TB_UI_PORT:-8080}"
	check_ports
	check_resources
}

{ main "$@"; }
