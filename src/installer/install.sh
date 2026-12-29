#!/usr/bin/env bash
#
# Installs ThingsBoard on Docker: one server, PostgreSQL, in-memory queue.
#
#   curl -fsSL @@SITE@@/install | bash
#   curl -fsSL @@SITE@@/install | bash -s -- --expose network --port 9000
#
# To read it first:
#
#   curl -fsSL @@SITE@@/install -o install.sh && less install.sh && bash install.sh
#
# Run it again to start, repair or update the installation; data and settings are kept.
# Works with bash 3.2, the version macOS has.

SCRIPT_VERSION='@@TB_VERSION@@'
DOCS='@@SITE@@/docs/pe'
DB_VOLUME='tb-installer-postgres-data'

print_help() {
	cat <<EOF_HELP
Installs or updates ThingsBoard on Docker. It asks for the settings; the options are
answers in advance.

  curl -fsSL @@SITE@@/install | bash -s -- [options]

  --expose local|network  Who can reach ThingsBoard: only this computer (default),
                          or every device in the network
  --port <number>         Port of the web interface (default: 8080)
  --integrations-port <number>
                          Port for remote integrations (default: 9090)
  --version <x.y.z>       ThingsBoard version (default: $SCRIPT_VERSION)
  --dir <path>            Where to keep the files (default: ~/thingsboard)
  --yes                   Do not ask; use the options and the defaults, and agree
                          to install or start Docker if needed
  --upgrade               With --yes: allow an update to a newer version
  --reconfigure           Change the settings of an existing installation; without
                          --yes the script offers it itself
  --no-open               Do not open the browser
  --help                  Show this text

With TB_INSTALL_DOCKER=1 in the environment, the script installs or starts Docker
without a question, also on WSL, and still asks the others.

Documentation: $DOCS/installation/docker/
EOF_HELP
}

# --- Messages and questions -------------------------------------------------

NEWLINE='
'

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

# ask_expose CURRENT: prints local or network.
ask_expose() {
	local answer number=1
	[ "$1" != network ] || number=2
	{
		say "Who should be able to reach ThingsBoard?"
		say "  1) Only this computer"
		say "  2) Other computers and devices in the network"
	} >&2
	while :; do
		printf 'Choose 1 or 2 [%s]: ' "$number" >&2
		answer=''
		read -r answer <&3 || true
		case "${answer:-$number}" in
		1) echo local && return ;;
		2) echo network && return ;;
		esac
	done
}

# ask_port QUESTION DEFAULT OTHER: prints a port that is not OTHER.
ask_port() {
	local port problem end=0
	[ "$2" != "$3" ] || set -- "$1" "$(next_port "$2" '')" "$3"
	while :; do
		printf '%s [%s]: ' "$1" "$2" >&2
		port=''
		read -r port <&3 || end=1
		port="${port:-$2}"
		problem="$(port_problem "$port")"
		[ "$port" != "$3" ] || problem="Port $port is already chosen for ThingsBoard. Choose another one."
		[ -n "$problem" ] || break
		[ "$end" = 0 ] || die "$problem"
		say "$problem" >&2
	done
	echo "$port"
}

# --- Files with KEY=VALUE lines ---------------------------------------------

# read_kv FILE KEY: prints the value as Compose reads it, without quotes and comments, or nothing.
read_kv() {
	[ -f "$1" ] || return 0
	# LC_ALL=C: tools on macOS stop at bytes that are not UTF-8, and the rest of the file would be lost.
	LC_ALL=C tr -d '\r' <"$1" | LC_ALL=C sed -n "s/^$2=//p" | tail -n 1 |
		LC_ALL=C sed -e "s/^[[:space:]]*'\([^']*\)'.*/\1/" -e t -e 's/^[[:space:]]*"\([^"]*\)".*/\1/' -e t \
			-e 's/[[:space:]]#.*//' -e 's/^[[:space:]]*//' -e 's/[[:space:]]*$//'
}

# set_kv FILE KEY VALUE: replaces or appends one line, keeps the others.
set_kv() {
	local tmp="$1.tmp.$$"
	(
		umask 077
		{ [ ! -f "$1" ] || LC_ALL=C tr -d '\r' <"$1"; } | LC_ALL=C KV_KEY="$2" KV_VALUE="$3" awk '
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

# port_problem PORT: says why this port cannot be chosen, or nothing.
port_problem() {
	case "$1" in
	'' | *[!0-9]* | 0* | ??????*) echo "A port is a number from 1 to 65535." ;;
	1883 | 8883 | 7070) echo "ThingsBoard already uses port $1. Choose another one." ;;
	*) [ "$1" -le 65535 ] || echo "A port is a number from 1 to 65535." ;;
	esac
}

# check_port_option OPTION VALUE: an empty value means that the option was not given.
check_port_option() {
	local problem
	[ -n "$2" ] || return 0
	problem="$(port_problem "$2")"
	[ -z "$problem" ] || die "$1 $2: $problem"
}

# check_different_ports UI INTEGRATIONS
check_different_ports() {
	[ "$1" != "$2" ] ||
		die "Port $1 cannot be both for the web interface and for remote integrations. Choose different ones with --port and --integrations-port."
}

parse_args() {
	# cloud-init runs scripts without HOME.
	TB_DIR="${HOME:+$HOME/thingsboard}"
	TB_TARGET=''
	TB_EXPOSE='' TB_UI_PORT='' TB_INTEGRATIONS_PORT=''
	ASSUME_YES=0 ALLOW_UPGRADE=0 RECONFIGURE=0 NO_OPEN=0
	# Compose prefers variables of the shell to .env, so none of these may leak in.
	unset TB_VERSION TB_UI_BIND TB_DEVICE_BIND TB_POSTGRES_PASSWORD
	unset COMPOSE_FILE COMPOSE_PROJECT_NAME COMPOSE_PROFILES COMPOSE_ENV_FILES
	export -n TB_EXPOSE TB_UI_PORT TB_INTEGRATIONS_PORT

	while [ $# -gt 0 ]; do
		case "$1" in
		--expose | --port | --integrations-port | --version | --dir)
			case "${2:-}" in '' | --*) die "$1 needs a value." ;; esac
			case "$1" in
			--expose) TB_EXPOSE="$2" ;;
			--port) TB_UI_PORT="$2" ;;
			--integrations-port) TB_INTEGRATIONS_PORT="$2" ;;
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
	check_port_option --port "$TB_UI_PORT"
	check_port_option --integrations-port "$TB_INTEGRATIONS_PORT"
	if [ -n "$TB_TARGET" ]; then
		is_version "$TB_TARGET" && [ "$(family "$TB_TARGET")" = "$(family "$SCRIPT_VERSION")" ] ||
			die "This script installs ThingsBoard $(family "$SCRIPT_VERSION").x, for example --version $SCRIPT_VERSION."
	fi
	[ -n "$TB_DIR" ] || die "HOME is not set. Name the directory for ThingsBoard with --dir."
	case "$TB_DIR" in /*) ;; *) TB_DIR="$PWD/$TB_DIR" ;; esac
	if [ "$ASSUME_YES" = 1 ] && [ ! -f "$TB_DIR/.env" ]; then
		# Both ports are known already, so a mistake shows before Docker is installed.
		check_different_ports "${TB_UI_PORT:-8080}" "${TB_INTEGRATIONS_PORT:-9090}"
	elif [ -n "$TB_UI_PORT" ]; then
		check_different_ports "$TB_UI_PORT" "$TB_INTEGRATIONS_PORT"
	fi
}

# --- System and Docker ------------------------------------------------------

detect_system() {
	WSL=0 DISTRO=''
	case "$(uname -s)" in
	Linux)
		SYSTEM=linux
		case "$(uname -r)" in *[mM]icrosoft*) WSL=1 ;; esac
		DISTRO="$(read_kv /etc/os-release ID)"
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
	# Raspberry Pi OS may combine a 64-bit kernel with a 32-bit system.
	[ "$(getconf LONG_BIT 2>/dev/null)" != 32 ] || die "ThingsBoard images need a 64-bit system; this one is 32-bit with a 64-bit kernel."
}

# Every Docker call goes through here. DOCKER_COMMAND is "docker" or "sudo docker".
dk() {
	if [ "$DOCKER_COMMAND" = docker ]; then docker "$@"; else sudo docker "$@"; fi
}

is_root() { [ "$(id -u)" = 0 ]; }
can_be_root() { is_root || command -v sudo >/dev/null 2>&1; }
as_root() { if is_root; then "$@"; else sudo "$@"; fi; }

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
		if [ -z "${NO_BREW:-}" ] && command -v brew >/dev/null 2>&1; then
			how="Install Docker Desktop and open it once:
  brew install --cask docker-desktop"
		fi
	else
		case "$DISTRO" in
		ubuntu | debian | fedora | centos | rhel)
			how="Install it with Docker's own script:
  curl -fsSL https://get.docker.com | sudo sh"
			;;
		*) how="Install it for your system: https://docs.docker.com/engine/install/" ;;
		esac
	fi
	die "Docker is not installed. $how
Then run this command again."
}

# consent QUESTION: before anything is installed or started outside the containers.
consent() { [ "${TB_INSTALL_DOCKER:-}" = 1 ] || ask_yes "$1"; }

# docker_state: prints ok, denied or stopped.
docker_state() {
	local problem
	if problem="$(dk version --format '{{.Server.Version}}' 2>&1 </dev/null)"; then
		echo ok
	else
		case "$problem" in *"permission denied"*) echo denied ;; *) echo stopped ;; esac
	fi
}

# Installs Docker, or explains how to do it and stops.
install_docker() {
	if [ "$SYSTEM" = macos ]; then
		install_docker_macos
		return
	fi
	case "$DISTRO" in ubuntu | debian | fedora | centos | rhel) ;; *) no_docker ;; esac
	if [ "$WSL" = 1 ]; then
		# --yes does not say which of the two the user wants.
		[ "$ASSUME_YES" = 0 ] || [ "${TB_INSTALL_DOCKER:-}" = 1 ] || no_docker
		say "Docker is not installed. On WSL, Docker Desktop with its WSL integration is the better choice."
	fi
	if ! can_be_root; then
		warn "Only an administrator of this computer can install Docker."
		no_docker
	fi
	consent "Docker is not installed. Install it with the script from https://get.docker.com (uses sudo)?" || no_docker

	local installer
	installer="$(mktemp "${TMPDIR:-/tmp}/get-docker.XXXXXX")" || die "Cannot create a temporary file."
	if ! download https://get.docker.com "$installer" || [ ! -s "$installer" ]; then
		rm -f "$installer"
		die "The Docker installation script could not be downloaded from https://get.docker.com"
	fi
	say "Installing Docker ..."
	if ! as_root sh "$installer" </dev/null; then
		rm -f "$installer"
		die "Docker could not be installed. See the message above and https://docs.docker.com/engine/install/"
	fi
	rm -f "$installer"
	as_root systemctl enable --now docker </dev/null || as_root service docker start </dev/null ||
		die "Docker was installed but did not start."
}

install_docker_macos() {
	local major
	major="$(sw_vers -productVersion 2>/dev/null | cut -d. -f1)"
	command -v brew >/dev/null 2>&1 || no_docker
	# Docker Desktop from Homebrew needs macOS 14.
	if [ "${major:-14}" -lt 14 ]; then
		NO_BREW=1
		no_docker
	fi
	consent "Docker is not installed. Install Docker Desktop with Homebrew?" || no_docker
	brew install --cask docker-desktop </dev/null || die "Homebrew could not install Docker Desktop. See the message above."
	say "Docker Desktop opens now. Accept its terms and finish its first steps."
	open -a Docker || no_docker
	wait_for_docker 600 || no_docker
}

# download URL FILE
download() {
	if command -v curl >/dev/null 2>&1; then curl -fsSL "$1" -o "$2" </dev/null; else wget -q -O "$2" "$1" </dev/null; fi
}

# wait_for_docker SECONDS
wait_for_docker() {
	local left="$1"
	while [ "$left" -gt 0 ]; do
		[ "$(docker_state)" = stopped ] || return 0
		sleep 2
		left=$((left - 2))
	done
	return 1
}

# Starts Docker if the user agrees. Whether it worked is checked by the caller.
start_docker() {
	if [ "$SYSTEM" = macos ]; then
		consent "Docker is not running. Start it?" || return 0
		if open -a Docker 2>/dev/null || open -a OrbStack 2>/dev/null; then
			:
		elif command -v colima >/dev/null 2>&1; then
			colima start </dev/null
		else
			return 0
		fi
		say "Waiting for Docker ..."
		wait_for_docker 120 || true
	elif [ "$WSL" = 0 ] && can_be_root && command -v systemctl >/dev/null 2>&1; then
		# "enable": on RHEL and its relatives Docker does not start with the system by default.
		consent "Docker is not running. Start it now and with the system (uses sudo)?" || return 0
		as_root systemctl enable --now docker </dev/null || true
	fi
}

# Prints the package manager's Compose plugin that fits the installed Docker, or nothing.
compose_package() {
	has_package() {
		dpkg-query -W -f '${Status}' "$1" 2>/dev/null | grep -q ' installed$' || rpm -q "$1" >/dev/null 2>&1
	}
	if has_package docker-ce; then
		echo docker-compose-plugin
	elif has_package docker.io; then
		echo docker-compose-v2
	fi
}

ensure_compose() {
	local package=''
	dk compose version >/dev/null 2>&1 </dev/null && return
	[ "$SYSTEM" = macos ] || package="$(compose_package)"
	if [ -n "$package" ] && can_be_root && consent "Docker Compose is missing. Install the package $package (uses sudo)?"; then
		if command -v apt-get >/dev/null 2>&1; then
			as_root apt-get update </dev/null
			as_root apt-get install -y "$package" </dev/null
		else
			as_root dnf install -y "$package" </dev/null
		fi
		dk compose version >/dev/null 2>&1 </dev/null && return
	fi
	die "Docker Compose v2 is missing. Install the plugin: https://docs.docker.com/compose/install/"
}

# Makes Docker and Compose usable, or explains what is missing and stops.
ensure_docker() {
	local state
	command -v docker >/dev/null 2>&1 || install_docker
	hash -r
	case "$(command -v docker)" in
	'') no_docker ;;
	*/snap/bin/docker)
		die "Docker from snap cannot read all folders and is not supported.
Remove it and install Docker from https://docs.docker.com/engine/install/"
		;;
	esac

	state="$(docker_state)"
	if [ "$state" = stopped ]; then
		start_docker
		state="$(docker_state)"
	fi
	if [ "$state" = denied ] && command -v sudo >/dev/null 2>&1; then
		DOCKER_COMMAND='sudo docker'
		# Docker runs, so a failure here is about sudo: no password without a terminal, or not allowed.
		if dk version >/dev/null </dev/null; then state=ok; fi
		[ "$state" != ok ] || warn "Your user may not use Docker, so this script uses sudo. To use Docker without it, run
  sudo usermod -aG docker \"\$USER\"
and log in again. This group gives the same rights as root."
	fi
	case "$state" in
	denied)
		die "Your user may not use Docker. Add it to the docker group and log in again:
  sudo usermod -aG docker \"\$USER\"
This group gives the same rights as root."
		;;
	stopped)
		if [ "$SYSTEM" = macos ] || [ "$WSL" = 1 ]; then
			die "Docker is not running. Open Docker Desktop (or the Docker app you use), wait until it has started, and run this command again."
		fi
		die "Docker is not running. Start it and run this command again:
  sudo systemctl enable --now docker"
		;;
	esac
	ensure_compose
}

# --- Checks -----------------------------------------------------------------

# Prints "protocol address:port process" for every listener.
list_listeners() {
	if [ "$SYSTEM" = linux ] && command -v ss >/dev/null 2>&1; then
		ss -Hltnp 2>/dev/null | awk '{ name = ""; if (match($0, /\(\("[^"]+"/)) name = substr($0, RSTART + 3, RLENGTH - 4); print "tcp", $4, name }'
		ss -Hlunp 2>/dev/null | awk '{ name = ""; if (match($0, /\(\("[^"]+"/)) name = substr($0, RSTART + 3, RLENGTH - 4); print "udp", $4, name }'
	elif command -v lsof >/dev/null 2>&1; then
		# "+c 0": whole process names, not the first 9 characters.
		lsof +c 0 -nP -iTCP -sTCP:LISTEN 2>/dev/null | awk 'NR > 1 { print "tcp", $9, $1 }'
		lsof +c 0 -nP -iUDP 2>/dev/null | awk 'NR > 1 && $9 !~ /->/ { print "udp", $9, $1 }'
	fi
}

# ports_in_use: one line per busy port that the chosen settings need, like "8080/tcp java".
ports_in_use() {
	list_listeners | awk -v ui="$TB_UI_PORT" -v integrations="$TB_INTEGRATIONS_PORT" -v ui_bind="$UI_BIND" -v device_bind="$DEVICE_BIND" '
		BEGIN { n = split(ui "/tcp " integrations "/tcp 1883/tcp 8883/tcp 7070/tcp 5683/udp 5684/udp 5685/udp 5686/udp 5687/udp 5688/udp", need, " ") }
		{
			port = $2; sub(/.*:/, "", port)
			address = substr($2, 1, length($2) - length(port) - 1); sub(/%.*/, "", address); gsub(/^\[|\]$|^\[?::ffff:/, "", address)
			key = port "/" $1
			bind = key == ui "/tcp" ? ui_bind : device_bind
			if (bind != "0.0.0.0" && address != bind && address !~ /^(\*|0\.0\.0\.0|::)$/) next
			# lsof prints a space in a name as "\x20".
			name = $0; sub(/^[^ ]+ [^ ]+ ?/, "", name); gsub(/\\x20/, " ", name)
			if (!(key in busy) || busy[key] == "") busy[key] = name
		}
		END { for (i = 1; i <= n; i++) if (need[i] in busy) print need[i] (busy[need[i]] == "" ? "" : " " busy[need[i]]) }'
}

# name_containers BUSY: the same lines with the container instead of the Docker process that holds its port.
name_containers() {
	local port process container
	printf '%s\n' "$1" | while read -r port process; do
		container="$(dk ps --filter "publish=$port" --format '{{.Names}}' </dev/null 2>/dev/null | head -n 1)"
		[ -z "$container" ] || process="Docker container $container"
		printf '%s\n' "$port${process:+ $process}"
	done
}

# command_with OPTIONS: the whole command for another run; a script from a pipe has no file to run again.
command_with() {
	local options="$1"
	[ "$TB_DIR" = "${HOME:-}/thingsboard" ] || options="$options${options:+ }--dir $(printf '%q' "$TB_DIR")"
	printf 'curl -fsSL @@SITE@@/install | bash%s' "${options:+ -s -- $options}"
}

# next_port PORT TAKEN: the next one that ThingsBoard does not use itself.
next_port() {
	local port="$1"
	while :; do
		port=$((port < 65535 ? port + 1 : 8081))
		case "$port" in 1883 | 8883 | 7070 | "$TB_UI_PORT" | "$TB_INTEGRATIONS_PORT" | "$2") ;; *) break ;; esac
	done
	echo "$port"
}

# busy_ports RUNNING: our own running containers hold the ports, except newly chosen ones.
busy_ports() {
	local busy port
	busy="$(ports_in_use)"
	if [ -n "$1" ]; then
		for port in "$TB_UI_PORT" "$TB_INTEGRATIONS_PORT"; do
			case "$port" in "$OLD_PORT" | "$OLD_INTEGRATIONS_PORT") ;; *) printf '%s\n' "$busy" | grep "^$port/" ;; esac
		done
	else
		printf '%s\n' "$busy"
	fi
}

# check_ports RUNNING: asks for other ports instead of the busy ones, or stops and says what to do.
check_ports() {
	local busy others advice cockpit taken options ui integrations
	while :; do
		busy="$(busy_ports "$1")"
		[ -n "$busy" ] || return 0
		busy="$(name_containers "$busy")"
		advice='Stop those programs or containers and run this command again.' cockpit='' taken='' options=''
		others="$(printf '%s\n' "$busy" | grep -v "^$TB_UI_PORT/" | grep -v "^$TB_INTEGRATIONS_PORT/")"
		ui="$TB_UI_PORT" integrations="$TB_INTEGRATIONS_PORT"
		case "$NEWLINE$busy" in *"$NEWLINE$TB_UI_PORT/"*) taken="$TB_UI_PORT" ui="$(next_port "$TB_UI_PORT" '')" ;; esac
		case "$NEWLINE$busy" in *"$NEWLINE$TB_INTEGRATIONS_PORT/"*)
			taken="$taken${taken:+ and }$TB_INTEGRATIONS_PORT" integrations="$(next_port "$TB_INTEGRATIONS_PORT" "$ui")"
			# On CentOS and RHEL the web console of the server has port 9090 by default.
			[ "$TB_INTEGRATIONS_PORT" != 9090 ] || ! systemctl is-active --quiet cockpit.socket 2>/dev/null || cockpit="
Port 9090 belongs to Cockpit, the web console of this server. If you do not need it, you can turn it off instead:
  sudo systemctl disable --now cockpit.socket"
			;;
		esac
		# The other ports cannot be changed, so with one of them busy there is nothing to ask.
		[ "$ASSUME_YES" = 0 ] && [ -z "$others" ] || break
		say ""
		say "These ports are already in use:"
		printf '%s\n' "$busy" | sed 's/^/  /'
		[ -z "$cockpit" ] || say "${cockpit#"$NEWLINE"}"
		if [ "$ui" != "$TB_UI_PORT" ]; then
			TB_UI_PORT="$(ask_port "Another port for the web interface" "$ui" "$TB_INTEGRATIONS_PORT")" || exit 1
		fi
		if [ "$integrations" != "$TB_INTEGRATIONS_PORT" ]; then
			TB_INTEGRATIONS_PORT="$(ask_port "Another port for remote integrations" "$integrations" "$TB_UI_PORT")" || exit 1
		fi
	done
	if [ -n "$taken" ] && [ "$ASSUME_YES" = 1 ]; then
		# Without earlier settings in .env the defaults apply, and the command can stay short.
		[ "$STATE" = new ] || options=' --reconfigure'
		[ -z "$CHOSEN_EXPOSE" ] || options="$options --expose $CHOSEN_EXPOSE"
		[ "$OLD_PORT$ui" = 8080 ] || options="$options --port $ui"
		[ "$OLD_PORT$integrations" = 9090 ] || options="$options --integrations-port $integrations"
		[ -z "$TB_TARGET" ] || options="$options --version $TB_TARGET"
		[ "$ALLOW_UPGRADE" = 0 ] || options="$options --upgrade"
		advice="$advice
To use another port instead of $taken, run
  $(command_with "${options# }") --yes$cockpit"
	fi
	die "These ports are already in use:
$(printf '%s\n' "$busy" | sed 's/^/  /')
$advice"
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
	[ -n "$place" ] && [ -d "$place" ] || place="${HOME:-/}"
	free="$(df -Pk "$place" 2>/dev/null | awk 'NR == 2 { print $4 }')"
	case "$free" in
	'' | *[!0-9]*) ;;
	*) [ "$free" -ge 10000000 ] || warn "Less than 10 GB of disk space is free." ;;
	esac
}

# --- The installation directory ---------------------------------------------

# Sets HAS_DB: whether the database volume exists. "Unknown" must not look like "no".
find_database() {
	local volumes
	volumes="$(dk volume ls -q --filter name=tb-installer- </dev/null)" || die "Docker cannot list its volumes. Nothing was changed."
	HAS_DB=0
	! printf '%s\n' "$volumes" | grep -qx "$DB_VOLUME" || HAS_DB=1
}

# An unfinished installation: did the setup go on without the script, and is the database in use?
# Prints yes, no, or nothing when PostgreSQL does not answer.
database_in_use() {
	local users
	compose up -d --wait postgres >/dev/null 2>&1 || return 0
	users="$(compose exec -T postgres psql -U postgres -d thingsboard -Atc 'SELECT count(*) FROM tb_user' 2>&1)"
	case "$users" in
	0 | *'"tb_user" does not exist'*) echo no ;;
	'' | *[!0-9]*) ;;
	*) echo yes ;;
	esac
}

# Directory of the installation that the containers belong to, if they are still there.
known_dir() {
	dk ps -a --filter label=com.docker.compose.project=tb-installer --format '{{.Label "com.docker.compose.project.working_dir"}}' \
		</dev/null 2>/dev/null | head -n 1
}

# Asks for another directory while TB_DIR belongs to something else.
choose_dir() {
	local problem question suggestion answer
	while [ ! -f "$TB_DIR/.installer" ]; do
		if [ "$HAS_DB" = 1 ]; then
			problem="This computer already has a ThingsBoard database from this installer, but not in $TB_DIR.
Only one installation per computer is supported."
			question="Directory of that installation"
			suggestion="$(known_dir)"
			[ -f "$suggestion/.installer" ] || suggestion=''
		elif [ -e "$TB_DIR" ] && { [ ! -d "$TB_DIR" ] || [ -n "$(ls -A "$TB_DIR")" ]; }; then
			problem="$TB_DIR already has files that this installer did not create."
			question="Another directory for ThingsBoard"
			suggestion="${TB_DIR%/}-docker"
		else
			return 0
		fi
		[ "$ASSUME_YES" = 0 ] || die "$problem
Nothing was changed. Name the right directory with --dir."
		say "$problem"
		printf '%s%s: ' "$question" "${suggestion:+ [$suggestion]}"
		answer=''
		read -r answer <&3 || [ -n "$answer$suggestion" ] || die "Nothing was changed."
		answer="${answer:-${suggestion:-$TB_DIR}}"
		case "$answer" in
		/*) TB_DIR="$answer" ;;
		\~) TB_DIR="${HOME:-}" ;;
		\~/*) TB_DIR="${HOME:-}/${answer#\~/}" ;;
		*) TB_DIR="$PWD/$answer" ;;
		esac
	done
}

# Sets STATE (new, unfinished or installed) and, unless new, INSTALLED_VERSION.
# Stops when the directory or the volumes belong to something else.
inspect_dir() {
	INSTALLED_VERSION=''
	STATE=new
	find_database
	choose_dir
	[ -f "$TB_DIR/.installer" ] || return 0
	[ "$(read_kv "$TB_DIR/.installer" FORMAT)" = 1 ] || die "$TB_DIR was created by a newer installer."
	if [ ! -f "$TB_DIR/.env" ]; then
		[ "$HAS_DB" = 0 ] || die "$TB_DIR/.env is missing. It has the database password; restore it from a copy."
		return
	fi
	if [ "$HAS_DB" = 0 ]; then
		# Removed by the user, or this is another Docker (context) than the one with the data.
		if [ "$(read_kv "$TB_DIR/.installer" DB_INITIALIZED)" = 1 ]; then
			[ "$ASSUME_YES" = 0 ] || die "The database of $TB_DIR does not exist in this Docker. To create a new one, run this command without --yes."
			ask_yes "The database of $TB_DIR does not exist in this Docker. Create a new, empty one?" || die "Nothing was changed."
		fi
		return
	fi
	[ -n "$(read_kv "$TB_DIR/.env" TB_POSTGRES_PASSWORD)" ] ||
		die "TB_POSTGRES_PASSWORD is missing in $TB_DIR/.env. It is the password of the existing database; restore it from a copy."
	INSTALLED_VERSION="$(read_kv "$TB_DIR/.env" TB_VERSION)"
	is_version "$INSTALLED_VERSION" || die "TB_VERSION in $TB_DIR/.env is not a version: \"$INSTALLED_VERSION\"."
	STATE=installed
	[ "$(read_kv "$TB_DIR/.installer" DB_INITIALIZED)" = 1 ] && return
	case "$(database_in_use)" in
	yes) set_kv "$TB_DIR/.installer" DB_INITIALIZED 1 ;;
	no) STATE=unfinished ;;
	*) die "The previous installation in $TB_DIR was not finished, and its database does not answer, so it may have data.
Nothing was removed. Look at the logs: cd $(printf '%q' "$TB_DIR") && $DOCKER_COMMAND compose logs postgres" ;;
	esac
}

# check_env KEY PROBLEM: stops when the user's .env has a value that cannot be used.
check_env() { [ -z "$2" ] || die "$1 in $TB_DIR/.env: $2"; }

# Reads the earlier settings. .env may have been edited by hand.
read_settings() {
	OLD_PORT="$(read_kv "$TB_DIR/.env" TB_UI_PORT)"
	OLD_EXPOSE="$(read_kv "$TB_DIR/.env" TB_EXPOSE)"
	OLD_INTEGRATIONS_PORT="$(read_kv "$TB_DIR/.env" TB_INTEGRATIONS_PORT)"
	OLD_INTEGRATIONS_PORT="${OLD_INTEGRATIONS_PORT:-9090}"
	OLD_UI_BIND="$(read_kv "$TB_DIR/.env" TB_UI_BIND)"
	OLD_DEVICE_BIND="$(read_kv "$TB_DIR/.env" TB_DEVICE_BIND)"
	[ -z "$OLD_PORT" ] || check_env TB_UI_PORT "$(port_problem "$OLD_PORT")"
	check_env TB_INTEGRATIONS_PORT "$(port_problem "$OLD_INTEGRATIONS_PORT")"
	case "$OLD_EXPOSE" in '' | local | network) ;; *) check_env TB_EXPOSE "it must be local or network." ;; esac
}

# describe_reach EXPOSE UI_BIND DEVICE_BIND: says who can reach ThingsBoard.
describe_reach() {
	case "${1:-local} $2 $3" in
	'local  ' | 'local 127.0.0.1 127.0.0.1') echo "only this computer" ;;
	'network  ' | 'network 0.0.0.0 0.0.0.0') echo "other computers and devices in the network" ;;
	*) echo "addresses from .env: web interface $2, devices $3" ;;
	esac
}

# Fills TB_EXPOSE, TB_UI_PORT and TB_INTEGRATIONS_PORT from the options, questions, the earlier settings or the defaults.
choose_settings() {
	local other=0
	if [ "$STATE" != new ] && [ "$RECONFIGURE" = 0 ]; then
		if [ "${TB_EXPOSE:-$OLD_EXPOSE}" != "$OLD_EXPOSE" ] || [ "${TB_UI_PORT:-$OLD_PORT}" != "$OLD_PORT" ] ||
			[ "${TB_INTEGRATIONS_PORT:-$OLD_INTEGRATIONS_PORT}" != "$OLD_INTEGRATIONS_PORT" ]; then
			other=1
		fi
		if [ "$ASSUME_YES" = 1 ]; then
			[ "$other" = 0 ] || die "ThingsBoard in $TB_DIR has other settings (--expose $OLD_EXPOSE --port $OLD_PORT --integrations-port $OLD_INTEGRATIONS_PORT).
To change them, add --reconfigure."
		elif [ "$STATE" = installed ] || [ "$other" = 1 ]; then
			say "ThingsBoard is already in $TB_DIR:"
			say "  Reachable from:      $(describe_reach "$OLD_EXPOSE" "$OLD_UI_BIND" "$OLD_DEVICE_BIND")"
			say "  Web interface:       port $OLD_PORT"
			say "  Remote integrations: port $OLD_INTEGRATIONS_PORT"
			if ask_yes "Change these settings?"; then
				RECONFIGURE=1
			elif [ "$other" = 1 ]; then
				die "Nothing was changed. The options ask for other settings."
			fi
		fi
	fi
	if [ "$ASSUME_YES" = 0 ] && { [ "$STATE" = new ] || [ "$RECONFIGURE" = 1 ]; }; then
		[ -n "$TB_EXPOSE" ] || TB_EXPOSE="$(ask_expose "$OLD_EXPOSE")"
		if [ -z "$TB_UI_PORT" ]; then
			TB_UI_PORT="$(ask_port "Port of the web interface" "${OLD_PORT:-8080}" "$TB_INTEGRATIONS_PORT")" || exit 1
		fi
		if [ -z "$TB_INTEGRATIONS_PORT" ]; then
			TB_INTEGRATIONS_PORT="$(ask_port "Port for remote integrations" "$OLD_INTEGRATIONS_PORT" "$TB_UI_PORT")" || exit 1
		fi
	fi
	CHOSEN_EXPOSE="$TB_EXPOSE"
	TB_EXPOSE="${TB_EXPOSE:-${OLD_EXPOSE:-local}}"
	TB_UI_PORT="${TB_UI_PORT:-${OLD_PORT:-8080}}"
	TB_INTEGRATIONS_PORT="${TB_INTEGRATIONS_PORT:-$OLD_INTEGRATIONS_PORT}"
	check_different_ports "$TB_UI_PORT" "$TB_INTEGRATIONS_PORT"
}

# Sets UI_BIND and DEVICE_BIND, the addresses on which the ports are open, and UI_HOST, where this computer reaches the web interface.
choose_addresses() {
	local change=1 dropped=''
	[ "$STATE" = new ] || [ "$RECONFIGURE" = 1 ] || change=0
	UI_BIND=127.0.0.1
	[ "$TB_EXPOSE" = local ] || UI_BIND=0.0.0.0
	DEVICE_BIND="$UI_BIND"
	# The user may have chosen other addresses in .env, for example behind a proxy.
	if [ "$change" = 0 ] || [ "$TB_EXPOSE" = "$OLD_EXPOSE" ]; then
		# After the answer "only this computer", no port may stay open to everyone.
		if [ "$change" = 1 ] && [ "$CHOSEN_EXPOSE" = local ]; then dropped=0.0.0.0; fi
		[ "$OLD_UI_BIND" = "$dropped" ] || UI_BIND="${OLD_UI_BIND:-$UI_BIND}"
		[ "$OLD_DEVICE_BIND" = "$dropped" ] || DEVICE_BIND="${OLD_DEVICE_BIND:-$DEVICE_BIND}"
	fi
	UI_HOST="$UI_BIND"
	[ "$UI_BIND" != 0.0.0.0 ] || UI_HOST=127.0.0.1
}

# Sets TARGET, the version to run, and DECISION. Stops when the installed version cannot be replaced by it.
check_version() {
	TARGET="${TB_TARGET:-$SCRIPT_VERSION}"
	[ "$STATE" = installed ] || return 0
	DECISION="$(decide_action "$INSTALLED_VERSION" "$TARGET")"
	# The installed version is newer than the default one, and nobody asked for another.
	if [ -z "$TB_TARGET" ] && [ "$(family "$INSTALLED_VERSION")" = "$(family "$TARGET")" ] && [ "$DECISION" = refuse-downgrade ]; then
		DECISION=same
	fi
	case "$DECISION" in
	refuse-downgrade) die "ThingsBoard $INSTALLED_VERSION is installed; it cannot be replaced by the older $TARGET." ;;
	refuse-family)
		die "ThingsBoard $INSTALLED_VERSION is installed. This script cannot update it to $TARGET; nothing was changed.
See $DOCS/installation/upgrade-instructions/"
		;;
	esac
}

# Sets ACTION: install, update or start. Without an update, TARGET is the installed version.
choose_action() {
	ACTION=install
	if [ "$STATE" = unfinished ]; then
		[ "$ASSUME_YES" = 0 ] || die "The previous installation was not finished. Run this command without --yes to start over."
		say "The previous installation in $TB_DIR was not finished, and its database cannot be used."
		ask_yes "Remove the unfinished database and start over?" || die "Nothing was changed."
	fi
	[ "$STATE" = installed ] || return 0

	ACTION=start
	if [ "$DECISION" = update ]; then
		if [ "$ASSUME_YES" = 1 ] && [ "$ALLOW_UPGRADE" = 0 ]; then
			say "ThingsBoard $TARGET is available; $INSTALLED_VERSION stays. To update, add --upgrade."
		elif [ "$ALLOW_UPGRADE" = 1 ] || ask_yes "Update ThingsBoard from $INSTALLED_VERSION to $TARGET?"; then
			ACTION=update
		fi
	fi
	[ "$ACTION" = update ] || TARGET="$INSTALLED_VERSION"
}

compose_file() {
	cat <<'EOF_COMPOSE'
@@COMPOSE@@
EOF_COMPOSE
}

random_password() {
	openssl rand -hex 24 2>/dev/null || od -An -N24 -tx1 /dev/urandom | tr -d ' \n'
}

# Prepares the files in STAGE, a temporary directory. Nothing in TB_DIR changes until write_files.
stage_files() {
	local password
	STAGE="$(mktemp -d "${TMPDIR:-/tmp}/tb-installer.XXXXXX")" || die "Cannot create a temporary directory."
	trap 'rm -rf "$STAGE"' EXIT
	trap 'exit 130' INT
	trap 'exit 143' TERM HUP
	compose_file >"$STAGE/docker-compose.yml"
	[ ! -f "$TB_DIR/.env" ] || (umask 077 && cat "$TB_DIR/.env" >"$STAGE/.env")
	# A password that is there stays exactly as it is written.
	if [ -z "$(read_kv "$STAGE/.env" TB_POSTGRES_PASSWORD)" ]; then
		password="$(random_password)"
		[ -n "$password" ] || die "Cannot create a password for the database."
		set_kv "$STAGE/.env" TB_POSTGRES_PASSWORD "$password"
	fi
	set_kv "$STAGE/.env" TB_VERSION "$TARGET"
	set_kv "$STAGE/.env" TB_EXPOSE "$TB_EXPOSE"
	set_kv "$STAGE/.env" TB_UI_BIND "$UI_BIND"
	set_kv "$STAGE/.env" TB_UI_PORT "$TB_UI_PORT"
	set_kv "$STAGE/.env" TB_DEVICE_BIND "$DEVICE_BIND"
	set_kv "$STAGE/.env" TB_INTEGRATIONS_PORT "$TB_INTEGRATIONS_PORT"
}

pull_images() {
	local problem
	say "Downloading ThingsBoard $TARGET ..."
	compose_in "$STAGE" pull && return
	# Once more: a broken connection may be over, and if not, this time the message is kept.
	problem="$(compose_in "$STAGE" pull --quiet 2>&1)" && return
	case "$problem" in
	*toomanyrequests* | *"rate limit"*)
		die "Docker Hub limits the number of downloads. Wait an hour or sign in with \"$DOCKER_COMMAND login\", then run this command again."
		;;
	esac
	die "The images could not be downloaded; nothing was changed.
$problem"
}

write_files() {
	local name
	for name in docker-compose.yml .env; do
		(
			[ "$name" != .env ] || umask 077
			cat "$STAGE/$name" >"$TB_DIR/$name.tmp.$$"
		) && mv -f "$TB_DIR/$name.tmp.$$" "$TB_DIR/$name" || die "Cannot write to $TB_DIR."
	done
}

# --- Actions ----------------------------------------------------------------

install_db() {
	local log="$TB_DIR/install.log"
	if [ "$STATE" = unfinished ]; then
		compose down --remove-orphans || die "The unfinished installation could not be stopped."
		dk volume rm "$DB_VOLUME" >/dev/null </dev/null || die "The unfinished database could not be removed."
	fi
	# .installer comes first: it marks the directory as ours if the script stops halfway.
	mkdir -p "$TB_DIR" || die "Cannot create $TB_DIR."
	set_kv "$TB_DIR/.installer" FORMAT 1
	set_kv "$TB_DIR/.installer" DB_INITIALIZED 0
	write_files
	say "Creating the database (about 2 minutes) ..."
	compose up -d postgres || die "PostgreSQL did not start. See the message above."
	# INSTALL_TB works only on an empty database, so remember that it finished.
	if ! compose run --rm -T -e INSTALL_TB=true thingsboard >"$log" 2>&1; then
		tail -n 15 "$log" >&2
		die "The database could not be created. The whole output is in $log
Run this command again, without --yes, to start over."
	fi
	set_kv "$TB_DIR/.installer" DB_INITIALIZED 1
}

start_all() {
	say "Starting ThingsBoard ..."
	compose up -d || die "ThingsBoard did not start. See the message above."
}

http_get() {
	if command -v curl >/dev/null 2>&1; then
		curl -fsS --noproxy '*' --max-time 5 "$1" 2>/dev/null </dev/null
	else
		wget -q -O - --no-proxy -T 5 -t 1 "$1" 2>/dev/null </dev/null
	fi
}

# wait_for_ui SECONDS: waits for the web interface and sets SETUP_STATE.
wait_for_ui() {
	local left="$1" answer
	SETUP_STATE=''
	while [ "$left" -gt 0 ]; do
		answer="$(http_get "http://$UI_HOST:$TB_UI_PORT/api/noauth/setup/state")"
		case "$answer" in
		*'"status"'*)
			SETUP_STATE="$(printf '%s' "$answer" | sed 's/.*"status" *: *"\([A-Z_]*\)".*/\1/')"
			return 0
			;;
		esac
		sleep 3
		left=$((left - 3))
	done
	return 1
}

server_address() {
	local address=''
	if [ "$SYSTEM" = macos ]; then
		address="$(ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null)"
	else
		address="$(ip -4 route get 1.1.1.1 2>/dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p' | head -n 1)"
	fi
	printf '%s\n' "${address:-<server address>}"
}

needs_setup() { [ "$SETUP_STATE" = LICENSE_REQUIRED ] || [ "$SETUP_STATE" = ACCOUNT_REQUIRED ]; }

print_summary() {
	local cd_dir
	case "$TB_EXPOSE $UI_BIND" in
	'network 0.0.0.0') URL="http://$(server_address):$TB_UI_PORT" ;;
	*' 0.0.0.0' | *' 127.0.0.1') URL="http://localhost:$TB_UI_PORT" ;;
	*) URL="http://$UI_BIND:$TB_UI_PORT" ;;
	esac
	cd_dir="cd $(printf '%q' "$TB_DIR") && $DOCKER_COMMAND compose"

	say ""
	say "ThingsBoard $TARGET is running: $URL"
	if needs_setup; then
		say ""
		say "Open this address to get a license and create the administrator account."
		if [ "$TB_EXPOSE" = network ]; then
			say "Do it right away: until then, anyone who can open the address can create that account."
			say "On a server with a public address, first allow only your own IP address in the firewall."
		fi
	fi
	# With the web interface on localhost only, the network reaches it through a proxy whose address is not known here.
	if [ "$TB_EXPOSE $UI_BIND" != "network 127.0.0.1" ] &&
		{ { [ "$STATE" != new ] && [ "$TB_EXPOSE:$TB_UI_PORT" != "$OLD_EXPOSE:$OLD_PORT" ]; } ||
			{ needs_setup && [ "$URL" != "http://localhost:8080" ]; }; }; then
		say ""
		say "In Settings, set the base URL to $URL. ThingsBoard uses it in the links it creates itself."
	fi
	say ""
	if [ "$TB_EXPOSE $UI_BIND $DEVICE_BIND" = "network 0.0.0.0 0.0.0.0" ]; then
		say "The connection is plain HTTP; use it in a network you trust."
		say "On a cloud server, open TCP $TB_UI_PORT, 1883, 8883, 7070, $TB_INTEGRATIONS_PORT and UDP 5683-5688 in the provider's"
		say "firewall. Note that ufw does not block ports published by Docker."
		[ "$WSL" = 0 ] || say "On WSL, other computers may not reach these ports unless you use Docker Desktop."
	elif [ "$TB_EXPOSE $UI_BIND $DEVICE_BIND" != "local 127.0.0.1 127.0.0.1" ]; then
		say "The addresses from .env decide who can reach it: web interface $UI_BIND, devices $DEVICE_BIND."
	else
		say "Only this computer can reach it. To connect devices, run this and change the settings:"
		if [ "$ASSUME_YES" = 1 ]; then
			say "  $(command_with '--reconfigure --expose network --yes')"
		else
			say "  $(command_with '')"
		fi
	fi
	say ""
	say "Logs:              $cd_dir logs -f"
	say "Stop:              $cd_dir stop"
	say "Start:             $cd_dir up -d"
	say "Remove containers: $cd_dir down"
	say "Remove all data, including the license activation:"
	say "                   $cd_dir down --volumes"
}

# Opens the page for a person who sits at this computer and has the setup ahead.
open_browser() {
	local opener=''
	[ "$NO_OPEN" = 0 ] && [ "$ASSUME_YES" = 0 ] && [ "$TB_EXPOSE" = local ] && needs_setup || return 0
	[ -z "${SSH_CONNECTION:-}" ] || return 0
	if [ "$SYSTEM" = macos ]; then
		opener=open
	elif [ -n "${DISPLAY:-}${WAYLAND_DISPLAY:-}" ]; then
		opener=xdg-open
	fi
	[ -n "$opener" ] && command -v "$opener" >/dev/null 2>&1 || return 0
	# In the background: on some desktops xdg-open runs until the browser is closed.
	("$opener" "$URL" >/dev/null 2>&1 </dev/null &)
}

# --- Main -------------------------------------------------------------------

main() {
	set -u
	DOCKER_COMMAND=docker
	parse_args "$@"
	open_tty
	have_tty || [ "$ASSUME_YES" = 1 ] ||
		die "There is no terminal to ask questions in. Add --yes to use the options and the defaults, and to agree to install Docker if needed."
	detect_system
	ensure_docker
	inspect_dir
	check_version
	read_settings
	choose_settings
	choose_addresses
	choose_action

	local running=''
	# Not "compose ps": it needs valid Compose files, and this run may have to repair them.
	running="$(dk ps -q --filter label=com.docker.compose.project=tb-installer --filter label=com.docker.compose.service=thingsboard \
		--filter label=com.docker.compose.oneoff=False </dev/null)"
	check_ports "$running"
	[ "$ACTION" = start ] || check_resources

	stage_files
	[ "$ACTION" = start ] || pull_images
	if [ "$ACTION" = install ]; then install_db; else write_files; fi
	start_all
	say "Waiting for the web interface ..."
	wait_for_ui 300 || die "The web interface does not answer yet. Look at the logs:
  cd $(printf '%q' "$TB_DIR") && $DOCKER_COMMAND compose logs -f thingsboard"
	print_summary
	open_browser
}

{ main "$@"; }
