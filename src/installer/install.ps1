# Installs ThingsBoard on Docker: one server, PostgreSQL, in-memory queue.
#
#   irm @@SITE@@/install.ps1 | iex
#   & ([scriptblock]::Create((irm @@SITE@@/install.ps1))) -Expose network -Port 9000
#
# To read it first, open @@SITE@@/install.ps1 in a browser.
#
# Run it again to start, repair or update the installation; data and settings are kept.
# Works with Windows PowerShell 5.1. It throws and never exits: `exit` would close the user's window.

$ScriptVersion = '@@TB_VERSION@@'

function Show-InstallerHelp {
	@"
Installs or updates ThingsBoard on Docker. It asks for the settings; the options are
answers in advance.

  & ([scriptblock]::Create((irm @@SITE@@/install.ps1))) [options]

  -Expose local|network  Who can reach ThingsBoard: only this computer (default),
                         or every device in the network
  -Port <number>         Port of the web interface (default: 8080)
  -IntegrationsPort <number>
                         Port for remote integrations (default: 9090)
  -Version <x.y.z>       ThingsBoard version (default: $ScriptVersion)
  -Dir <path>            Where to keep the files (default: %USERPROFILE%\thingsboard)
  -Yes                   Do not ask; use the options and the defaults, and agree
                         to install or start Docker if needed
  -Upgrade               With -Yes: allow an update to a newer version
  -Reconfigure           Change the settings of an existing installation; without
                         -Yes the script offers it itself
  -NoOpen                Do not open the browser
  -Help                  Show this text

With `$env:TB_INSTALL_DOCKER = '1' the script installs or starts Docker without a
question, and still asks the others.

Documentation: @@SITE@@/docs/pe/installation/docker-windows/
"@
}

# --- Files with KEY=VALUE lines ---

# The value as Compose reads it, without quotes and comments.
function Read-KeyValue([string]$Path, [string]$Key) {
	if (-not (Test-Path -LiteralPath $Path)) { return '' }
	$value = ''
	foreach ($line in [IO.File]::ReadAllLines($Path)) {
		if (-not $line.StartsWith("$Key=")) { continue }
		$value = $line.Substring($Key.Length + 1)
		if ($value -match '^\s*(["''])(.*?)\1') { $value = $Matches[2] } else { $value = ($value -replace '\s#.*').Trim() }
	}
	$value
}

# UTF-8 without BOM and with LF: Docker Compose and the bash script read these files too.
function Write-TextFile([string]$Path, [string]$Text) {
	$new = "$Path.new"
	[IO.File]::WriteAllText($new, $Text.Replace("`r`n", "`n"), (New-Object Text.UTF8Encoding $false))
	Move-Item -LiteralPath $new -Destination $Path -Force
}

# Replaces or appends lines, keeps the others.
function Write-KeyValues([string]$Path, [Collections.Specialized.OrderedDictionary]$Values) {
	$lines = New-Object Collections.Generic.List[string]
	$left = New-Object Collections.Generic.List[string]
	foreach ($key in $Values.Keys) { $left.Add($key) }
	if (Test-Path -LiteralPath $Path) {
		foreach ($line in [IO.File]::ReadAllLines($Path)) {
			$key = $line.Split('=')[0]
			if ($line.Contains('=') -and $Values.Contains($key)) {
				if ($left.Remove($key)) { $lines.Add("$key=$($Values[$key])") }
			} else {
				$lines.Add($line)
			}
		}
	}
	foreach ($key in $left) { $lines.Add("$key=$($Values[$key])") }
	Write-TextFile $Path (($lines -join "`n") + "`n")
}

# --- Versions ---

function ConvertTo-FullVersion([string]$Version) {
	$parts = @($Version.Split('.')) + @('0', '0')
	[version]($parts[0..3] -join '.')
}

function Test-Version([string]$Version) { $Version -match '^\d{1,5}(\.\d{1,5}){2,3}$' }

function Get-VersionFamily([string]$Version) { ($Version.Split('.')[0..1]) -join '.' }

# Prints same, update, refuse-family or refuse-downgrade.
function Get-InstallAction([string]$Installed, [string]$Target) {
	$from = ConvertTo-FullVersion $Installed
	$to = ConvertTo-FullVersion $Target
	if ($from -eq $to) { return 'same' }
	if ($from -gt $to) { return 'refuse-downgrade' }
	if ((Get-VersionFamily $Installed) -eq (Get-VersionFamily $Target)) { return 'update' }
	'refuse-family'
}

# --- Docker ---

# Windows PowerShell 5.1 turns each stderr line of a native command into an error record, and 'Stop'
# then ends the script. Run native commands with 'Continue' and check $LASTEXITCODE instead.
function Invoke-Native([scriptblock]$Command) {
	$ErrorActionPreference = 'Continue'
	& $Command
}

# With an empty input: `compose run` would otherwise wait for the keyboard.
function Invoke-Compose([string]$Directory, [string[]]$Arguments) {
	Push-Location -LiteralPath $Directory
	try { Invoke-Native { $null | docker compose @Arguments } } finally { Pop-Location }
}

# "Unknown" must not look like "no".
function Test-DockerVolume([string]$Name) {
	$names = @(Invoke-Native { docker volume ls -q --filter name=tb-installer- })
	if ($LASTEXITCODE -ne 0) { throw 'Docker cannot list its volumes. Nothing was changed.' }
	$names -contains $Name
}

# An unfinished installation: did the setup go on without the script, and is the database in use?
# Prints yes, no, or unknown when PostgreSQL does not answer.
function Get-DatabaseUse([string]$Directory) {
	$null = Invoke-Compose $Directory @('up', '-d', '--wait', 'postgres') 2>&1
	if ($LASTEXITCODE -ne 0) { return 'unknown' }
	$query = @('exec', '-T', 'postgres', 'psql', '-U', 'postgres', '-d', 'thingsboard', '-Atc', 'SELECT count(*) FROM tb_user')
	$users = ((Invoke-Compose $Directory $query 2>&1 | ForEach-Object { "$_" }) -join "`n").Trim()
	if ($users -eq '0' -or $users -match 'tb_user\W+does not exist') { return 'no' }
	if ($users -match '^\d+$') { return 'yes' }
	'unknown'
}

function Test-DockerRunning {
	$null = Invoke-Native { docker version --format '{{.Server.Version}}' 2>$null }
	$LASTEXITCODE -eq 0
}

# Docker Desktop needs WSL but does not install it, and a new Windows has only a stub of wsl.exe.
function Get-WslAdvice {
	if (-not (Get-Command wsl.exe -ErrorAction SilentlyContinue)) { return '' }
	$null = Invoke-Native { wsl.exe --status 2>$null }
	if ($LASTEXITCODE -eq 0) { return '' }
	"`nDocker Desktop needs WSL, which is not installed. In PowerShell opened as administrator, run`n  wsl --install --no-distribution`nand restart Windows."
}

# Returns $true when Docker can be used now, and $false after installing it, when Windows must restart.
function Initialize-Docker([scriptblock]$Ask, [bool]$AssumeYes) {
	$link = 'https://docs.docker.com/desktop/setup/install/windows-install/'
	$desktop = Join-Path $env:ProgramFiles 'Docker\Docker\Docker Desktop.exe'
	if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
		if (Test-Path -LiteralPath $desktop) {
			throw 'Docker Desktop is installed, but this window does not know it yet. Open a new PowerShell window and run this command again.'
		}
		if (-not (Get-Command winget -ErrorAction SilentlyContinue) -or -not (& $Ask 'Docker is not installed. Install Docker Desktop with winget?')) {
			throw "Docker is not installed. Install Docker Desktop, start it, and run this command again: $link"
		}
		$options = @('install', '--exact', '--id', 'Docker.DockerDesktop', '--source', 'winget')
		if ($AssumeYes) { $options += @('--accept-package-agreements', '--accept-source-agreements') }
		# Not in a pipeline: there every step of its progress bar is a new line.
		$winget = Start-Process -FilePath 'winget' -ArgumentList $options -NoNewWindow -Wait -PassThru
		if ($winget.ExitCode -ne 0) { throw "winget could not install Docker Desktop. Install it from $link" }
		Write-Host ''
		Write-Host "Docker Desktop is installed. Restart Windows, start Docker Desktop, and run this command again.$(Get-WslAdvice)"
		return $false
	}
	if (-not (Test-DockerRunning) -and (Test-Path -LiteralPath $desktop) -and (& $Ask 'Docker is not running. Start Docker Desktop?')) {
		Start-Process $desktop
		Write-Host 'Waiting for Docker ...'
		# By the clock: while Docker Desktop is down, one check can take several seconds.
		$deadline = (Get-Date).AddMinutes(2)
		while ((Get-Date) -lt $deadline -and -not (Test-DockerRunning)) { Start-Sleep -Seconds 2 }
	}
	if (-not (Test-DockerRunning)) {
		throw "Docker is not running. Start Docker Desktop, wait until it is ready, and run this command again.$(Get-WslAdvice)"
	}
	if ("$(Invoke-Native { docker version --format '{{.Server.Os}}' 2>$null })" -eq 'windows') {
		throw 'Docker runs Windows containers. Choose "Switch to Linux containers" in the Docker Desktop menu and run this command again.'
	}
	$null = Invoke-Native { docker compose version 2>$null }
	if ($LASTEXITCODE -ne 0) { throw 'Docker Compose v2 is missing. Update Docker Desktop.' }
	$true
}

# --- Questions ---

# Says why this port cannot be chosen, or nothing.
function Get-PortProblem([string]$Port) {
	if ($Port -notmatch '^[1-9]\d{0,4}$' -or [int]$Port -gt 65535) { return 'A port is a number from 1 to 65535.' }
	if (@('1883', '8883', '7070') -contains $Port) { return "ThingsBoard already uses port $Port. Choose another one." }
}

# The default answer is no.
function Read-Yes([string]$Question) { "$(Read-Host "$Question [y/N]")".Trim() -match '^y(es)?$' }

function Read-Expose([string]$Current) {
	$number = '1'
	if ($Current -eq 'network') { $number = '2' }
	Write-Host 'Who should be able to reach ThingsBoard?'
	Write-Host '  1) Only this computer'
	Write-Host '  2) Other computers and devices in the network'
	while ($true) {
		$answer = "$(Read-Host "Choose 1 or 2 [$number]")".Trim()
		if (-not $answer) { $answer = $number }
		if ($answer -eq '1') { return 'local' }
		if ($answer -eq '2') { return 'network' }
	}
}

# Returns a port that is not $Other.
function Read-Port([string]$Question, [string]$Default, [string]$Other) {
	if ($Default -eq $Other) { $Default = Get-NextPort $Default @() }
	while ($true) {
		$port = "$(Read-Host "$Question [$Default]")".Trim()
		if (-not $port) { $port = $Default }
		$problem = Get-PortProblem $port
		if ($port -eq $Other) { $problem = "Port $port is already chosen for ThingsBoard. Choose another one." }
		if (-not $problem) { return $port }
		Write-Host $problem
	}
}

# --- Checks ---

# The next port that ThingsBoard does not use itself.
function Get-NextPort([int]$Port, [int[]]$Used) {
	do {
		$Port++
		if ($Port -gt 65535) { $Port = 8081 }
	} while (@(1883, 8883, 7070) + $Used -contains $Port)
	$Port
}

function Get-BusyPorts([string]$UiBind, [string]$DeviceBind, [int]$UiPort, [int]$IntegrationsPort) {
	$needed = @("$UiPort/tcp", "$IntegrationsPort/tcp", '1883/tcp', '8883/tcp', '7070/tcp') + (5683..5688 | ForEach-Object { "$_/udp" })
	$listeners = @()
	if (Get-Command Get-NetTCPConnection -ErrorAction SilentlyContinue) {
		$listeners += @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Select-Object *, @{ n = 'Kind'; e = { 'tcp' } })
		$listeners += @(Get-NetUDPEndpoint -ErrorAction SilentlyContinue | Select-Object *, @{ n = 'Kind'; e = { 'udp' } })
	}
	foreach ($port in $needed) {
		$bind = $DeviceBind
		if ($port -eq "$UiPort/tcp") { $bind = $UiBind }
		$found = $listeners | Where-Object {
			"$($_.LocalPort)/$($_.Kind)" -eq $port -and ($bind -eq '0.0.0.0' -or @('0.0.0.0', '::', $bind) -contains $_.LocalAddress)
		} | Select-Object -First 1
		if ($found) {
			$process = Get-Process -Id $found.OwningProcess -ErrorAction SilentlyContinue
			"$port $($process.ProcessName)".Trim()
		}
	}
}

function Show-ResourceWarnings {
	$memory = "$(Invoke-Native { docker info --format '{{.MemTotal}}' 2>$null })"
	if ($memory -match '^\d+$' -and [long]$memory -lt 3700000000) {
		Write-Warning 'Docker has less than 4 GB of memory; ThingsBoard may be slow or stop.'
	}
	if ($env:SystemDrive) {
		$drive = Get-PSDrive -Name $env:SystemDrive.Substring(0, 1) -ErrorAction SilentlyContinue
		if ($drive -and $drive.Free -lt 10GB) { Write-Warning 'Less than 10 GB of disk space is free.' }
	}
}

function Get-ServerAddress {
	if (Get-Command Get-NetIPConfiguration -ErrorAction SilentlyContinue) {
		$config = Get-NetIPConfiguration -ErrorAction SilentlyContinue | Where-Object { $_.IPv4DefaultGateway } | Select-Object -First 1
		if ($config) { return @($config.IPv4Address)[0].IPAddress }
	}
	'<server address>'
}

# --- Files of the installation ---

function Get-ComposeFile {
	@'
@@COMPOSE@@
'@
}

function New-RandomPassword {
	$bytes = New-Object byte[] 24
	$random = [Security.Cryptography.RandomNumberGenerator]::Create()
	try { $random.GetBytes($bytes) } finally { $random.Dispose() }
	-join ($bytes | ForEach-Object { $_.ToString('x2') })
}

# .env has the database password: only the current user may read it.
function Protect-File([string]$Path) {
	$user = [Security.Principal.WindowsIdentity]::GetCurrent().User.Value
	$null = Invoke-Native { icacls $Path /inheritance:r /grant:r "*${user}:F" 2>$null }
	if ($LASTEXITCODE -ne 0) { Write-Warning "Access to $Path could not be limited to your user." }
}

# Says who can reach ThingsBoard.
function Get-Reach([string]$Expose, [string]$UiBind, [string]$DeviceBind) {
	if (-not $Expose) { $Expose = 'local' }
	switch ("$Expose $UiBind $DeviceBind") {
		{ @('local  ', 'local 127.0.0.1 127.0.0.1') -contains $_ } { return 'only this computer' }
		{ @('network  ', 'network 0.0.0.0 0.0.0.0') -contains $_ } { return 'other computers and devices in the network' }
	}
	"addresses from .env: web interface $UiBind, devices $DeviceBind"
}

# Directory of the installation that the containers belong to, if they are still there.
function Get-KnownDirectory {
	# Backticks in the format: Windows PowerShell 5.1 drops double quotes from arguments.
	$format = '{{.Label `com.docker.compose.project.working_dir`}}'
	$path = @(Invoke-Native { docker ps -a --filter label=com.docker.compose.project=tb-installer --format $format 2>$null })[0]
	if ($path -and (Test-Path -LiteralPath (Join-Path $path '.installer'))) { $path }
}

function Write-InstallFiles([string]$Directory, [Collections.Specialized.OrderedDictionary]$Settings) {
	Write-TextFile (Join-Path $Directory 'docker-compose.yml') ((Get-ComposeFile) + "`n")
	$path = Join-Path $Directory '.env'
	Write-KeyValues $path $Settings
	Protect-File $path
}

function Install-ThingsBoard {
	[CmdletBinding()]
	param(
		[string]$Expose,
		[string]$Port,
		[string]$IntegrationsPort,
		[string]$Version,
		[string]$Dir,
		[switch]$Yes,
		[switch]$Upgrade,
		[switch]$Reconfigure,
		[switch]$NoOpen,
		[switch]$Help
	)

	$ErrorActionPreference = 'Stop'
	$docs = '@@SITE@@/docs/pe'
	$databaseVolume = 'tb-installer-postgres-data'
	if ($Help) { return Show-InstallerHelp }

	# --- Options ---

	if ($Expose -and @('local', 'network') -notcontains $Expose) { throw '-Expose must be local or network.' }
	$Expose = $Expose.ToLowerInvariant()
	foreach ($option in @(@('-Port', $Port), @('-IntegrationsPort', $IntegrationsPort))) {
		$name, $value = $option
		if (-not $value) { continue }
		$problem = Get-PortProblem $value
		if ($problem) { throw "$name ${value}: $problem" }
	}
	$samePort = 'The web interface and remote integrations cannot have the same port. Choose different ones with -Port and -IntegrationsPort.'
	$family = Get-VersionFamily $ScriptVersion
	if ($Version -and (-not (Test-Version $Version) -or (Get-VersionFamily $Version) -ne $family)) {
		throw "This script installs ThingsBoard $family.x, for example -Version $ScriptVersion."
	}
	$defaultDir = Join-Path $env:USERPROFILE 'thingsboard'
	if (-not $Dir) { $Dir = $defaultDir }
	$Dir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Dir)
	$ports = @($Port, $IntegrationsPort)
	if ($Yes -and -not (Test-Path -LiteralPath (Join-Path $Dir '.env'))) {
		# Both ports are known already, so a mistake shows before Docker is installed.
		if (-not $Port) { $ports[0] = '8080' }
		if (-not $IntegrationsPort) { $ports[1] = '9090' }
	}
	if ($ports[0] -and $ports[0] -eq $ports[1]) { throw $samePort }

	# The whole command for another run: a script from a pipe has no file to run again.
	$commandEnd = ''
	$commandStart = '& ([scriptblock]::Create((irm @@SITE@@/install.ps1)))'

	$interactive = [Environment]::UserInteractive -and -not [Console]::IsInputRedirected
	if (-not $Yes -and -not $interactive) {
		throw 'There is no console to ask questions in. Add -Yes to use the options and the defaults, and to agree to install Docker if needed.'
	}
	$confirm = { param($Question) $Yes -or $env:TB_INSTALL_DOCKER -eq '1' -or (Read-Yes $Question) }
	if (-not [Environment]::Is64BitOperatingSystem) { throw 'ThingsBoard images need a 64-bit system.' }

	# Compose prefers variables of the session to .env, so hide those that could leak in.
	$hidden = @{}
	$names = 'TB_VERSION', 'TB_EXPOSE', 'TB_UI_BIND', 'TB_UI_PORT', 'TB_DEVICE_BIND', 'TB_INTEGRATIONS_PORT', 'TB_POSTGRES_PASSWORD',
		'COMPOSE_FILE', 'COMPOSE_PROJECT_NAME', 'COMPOSE_PROFILES', 'COMPOSE_ENV_FILES'
	foreach ($name in $names) {
		$value = [Environment]::GetEnvironmentVariable($name)
		if ($null -ne $value) {
			$hidden[$name] = $value
			# Not SetEnvironmentVariable with $null: from PowerShell 7.5 on it leaves an empty variable.
			Remove-Item -LiteralPath "Env:$name"
		}
	}
	$stage = $null
	try {
		if (-not (Initialize-Docker $confirm $Yes)) { return }

		# --- What is already there ---

		$state = 'new'
		$installed = ''
		$hasDatabase = Test-DockerVolume $databaseVolume
		# Asks for another directory while this one belongs to something else.
		while (-not (Test-Path -LiteralPath (Join-Path $Dir '.installer'))) {
			if ($hasDatabase) {
				$problem = "This computer already has a ThingsBoard database from this installer, but not in $Dir. Only one installation per computer is supported."
				$question = 'Directory of that installation'
				$suggestion = Get-KnownDirectory
			} elseif ((Test-Path -LiteralPath $Dir) -and (Get-ChildItem -LiteralPath $Dir -Force)) {
				$problem = "$Dir already has files that this installer did not create."
				$question = 'Another directory for ThingsBoard'
				$suggestion = "$($Dir.TrimEnd('\', '/'))-docker"
			} else {
				break
			}
			if ($Yes) { throw "$problem Nothing was changed. Name the right directory with -Dir." }
			Write-Host $problem
			if ($suggestion) { $question += " [$suggestion]" }
			$answer = "$(Read-Host $question)".Trim().Trim('"')
			if (-not $answer) { $answer = $suggestion }
			if ($answer) { $Dir = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($answer) }
		}
		if ($Dir -ne $defaultDir) { $commandEnd = " -Dir '$($Dir.Replace("'", "''"))'" }
		$envFile = Join-Path $Dir '.env'
		$stateFile = Join-Path $Dir '.installer'
		if (-not (Test-Path -LiteralPath $stateFile)) {
			# A new installation in an empty directory.
		} elseif ((Read-KeyValue $stateFile 'FORMAT') -ne '1') {
			throw "$Dir was created by a newer installer."
		} elseif (-not (Test-Path -LiteralPath $envFile)) {
			if ($hasDatabase) { throw "$envFile is missing. It has the database password; restore it from a copy." }
		} elseif (-not $hasDatabase) {
			# Removed by the user, or this is another Docker (context) than the one with the data.
			if ((Read-KeyValue $stateFile 'DB_INITIALIZED') -eq '1') {
				$missing = "The database of $Dir does not exist in this Docker."
				if ($Yes) { throw "$missing To create a new one, run this command without -Yes." }
				if (-not (Read-Yes "$missing Create a new, empty one?")) { throw 'Nothing was changed.' }
			}
		} else {
			if (-not (Read-KeyValue $envFile 'TB_POSTGRES_PASSWORD')) {
				throw "TB_POSTGRES_PASSWORD is missing in $envFile. It is the password of the existing database; restore it from a copy."
			}
			$installed = Read-KeyValue $envFile 'TB_VERSION'
			if (-not (Test-Version $installed)) { throw "TB_VERSION in $envFile is not a version: `"$installed`"." }
			$state = 'installed'
			if ((Read-KeyValue $stateFile 'DB_INITIALIZED') -ne '1') {
				switch (Get-DatabaseUse $Dir) {
					'yes' { Write-KeyValues $stateFile ([ordered]@{ DB_INITIALIZED = '1' }) }
					'no' { $state = 'unfinished' }
					default { throw "The previous installation in $Dir was not finished, and its database does not answer, so it may have data. Nothing was removed." }
				}
			}
		}

		# --- Can the installed version be replaced? ---

		$target = $Version
		if (-not $target) { $target = $ScriptVersion }
		$decision = ''
		if ($state -eq 'installed') {
			$decision = Get-InstallAction $installed $target
			# The installed version is newer than the default one, and nobody asked for another.
			if (-not $Version -and $decision -eq 'refuse-downgrade' -and (Get-VersionFamily $installed) -eq $family) { $decision = 'same' }
			if ($decision -eq 'refuse-downgrade') { throw "ThingsBoard $installed is installed; it cannot be replaced by the older $target." }
			if ($decision -eq 'refuse-family') {
				throw "ThingsBoard $installed is installed. This script cannot update it to $target; nothing was changed. See $docs/installation/upgrade-instructions/"
			}
		}

		# --- Settings: options, then questions, then earlier settings or the defaults ---

		$oldExpose = (Read-KeyValue $envFile 'TB_EXPOSE').ToLowerInvariant()
		$oldUiBind = Read-KeyValue $envFile 'TB_UI_BIND'
		$oldDeviceBind = Read-KeyValue $envFile 'TB_DEVICE_BIND'
		$oldPort = Read-KeyValue $envFile 'TB_UI_PORT'
		$oldIntegrationsPort = Read-KeyValue $envFile 'TB_INTEGRATIONS_PORT'
		if (-not $oldIntegrationsPort) { $oldIntegrationsPort = '9090' }
		# .env may have been edited by hand.
		foreach ($entry in @(@('TB_UI_PORT', $oldPort), @('TB_INTEGRATIONS_PORT', $oldIntegrationsPort))) {
			$name, $value = $entry
			if (-not $value) { continue }
			$problem = Get-PortProblem $value
			if ($problem) { throw "$name in ${envFile}: $problem" }
		}
		if ($oldExpose -and @('local', 'network') -notcontains $oldExpose) { throw "TB_EXPOSE in ${envFile}: it must be local or network." }
		if ($state -ne 'new' -and -not $Reconfigure) {
			$other = ($Expose -and $Expose -ne $oldExpose) -or ($Port -and $Port -ne $oldPort) -or
				($IntegrationsPort -and $IntegrationsPort -ne $oldIntegrationsPort)
			if ($Yes) {
				if ($other) {
					throw "ThingsBoard in $Dir has other settings (-Expose $oldExpose -Port $oldPort -IntegrationsPort $oldIntegrationsPort). To change them, add -Reconfigure."
				}
			} elseif ($state -eq 'installed' -or $other) {
				Write-Host "ThingsBoard is already in ${Dir}:"
				Write-Host "  Reachable from:      $(Get-Reach $oldExpose $oldUiBind $oldDeviceBind)"
				Write-Host "  Web interface:       port $oldPort"
				Write-Host "  Remote integrations: port $oldIntegrationsPort"
				if (Read-Yes 'Change these settings?') {
					$Reconfigure = $true
				} elseif ($other) {
					throw 'Nothing was changed. The options ask for other settings.'
				}
			}
		}
		if (-not $Yes -and ($state -eq 'new' -or $Reconfigure)) {
			if (-not $Expose) { $Expose = Read-Expose $oldExpose }
			if (-not $Port) {
				$default = $oldPort
				if (-not $default) { $default = '8080' }
				$Port = Read-Port 'Port of the web interface' $default $IntegrationsPort
			}
			if (-not $IntegrationsPort) {
				$IntegrationsPort = Read-Port 'Port for remote integrations' $oldIntegrationsPort $Port
			}
		}
		$chosenExpose = $Expose
		if (-not $Expose) { $Expose = $oldExpose }
		if (-not $Expose) { $Expose = 'local' }
		if (-not $Port) { $Port = $oldPort }
		if (-not $Port) { $Port = '8080' }
		if (-not $IntegrationsPort) { $IntegrationsPort = $oldIntegrationsPort }
		if ($Port -eq $IntegrationsPort) { throw $samePort }

		# --- Addresses on which the ports are open ---

		$uiBind = '127.0.0.1'
		if ($Expose -eq 'network') { $uiBind = '0.0.0.0' }
		$deviceBind = $uiBind
		$change = $state -eq 'new' -or $Reconfigure
		# The user may have chosen other addresses in .env, for example behind a proxy.
		if (-not $change -or $Expose -eq $oldExpose) {
			# After the answer "only this computer", no port may stay open to everyone.
			$dropped = ''
			if ($change -and $chosenExpose -eq 'local') { $dropped = '0.0.0.0' }
			if ($oldUiBind -and $oldUiBind -ne $dropped) { $uiBind = $oldUiBind }
			if ($oldDeviceBind -and $oldDeviceBind -ne $dropped) { $deviceBind = $oldDeviceBind }
		}
		$uiHost = $uiBind
		if ($uiBind -eq '0.0.0.0') { $uiHost = '127.0.0.1' }

		# --- What to do: install, update or start ---

		$action = 'install'
		if ($state -eq 'unfinished') {
			if ($Yes) { throw 'The previous installation was not finished. Run this command without -Yes to start over.' }
			Write-Host "The previous installation in $Dir was not finished, and its database cannot be used."
			if (-not (Read-Yes 'Remove the unfinished database and start over?')) { throw 'Nothing was changed.' }
		} elseif ($state -eq 'installed') {
			$action = 'start'
			if ($decision -eq 'update') {
				if ($Upgrade) {
					$action = 'update'
				} elseif ($Yes) {
					Write-Host "ThingsBoard $target is available; $installed stays. To update, add -Upgrade."
				} elseif (Read-Yes "Update ThingsBoard from $installed to ${target}?") {
					$action = 'update'
				}
			}
			if ($action -ne 'update') { $target = $installed }
		}

		# --- Checks: our own running containers hold the ports, except newly chosen ones ---

		# Not "compose ps": it needs valid Compose files, and this run may have to repair them.
		$labels = 'project=tb-installer', 'service=thingsboard', 'oneoff=False' | ForEach-Object { '--filter', "label=com.docker.compose.$_" }
		$running = "$(Invoke-Native { docker ps -q @labels })".Trim()
		while ($true) {
			$busy = @(Get-BusyPorts $uiBind $deviceBind ([int]$Port) ([int]$IntegrationsPort))
			if ($running) {
				$busy = @($busy | Where-Object {
						$number = $_.Split('/')[0]
						@($Port, $IntegrationsPort) -contains $number -and @($oldPort, $oldIntegrationsPort) -notcontains $number
					})
			}
			if (-not $busy.Count) { break }
			# Name the container, not the Docker process that holds its port.
			$busy = @($busy | ForEach-Object {
					$published = $_.Split(' ')[0]
					$container = @(Invoke-Native { docker ps --filter "publish=$published" --format '{{.Names}}' 2>$null })[0]
					if ($container) { "$published Docker container $container" } else { $_ }
				})
			$taken = @($Port, $IntegrationsPort | Where-Object { "$busy" -match "(^| )$_/" })
			$fixed = @($busy | Where-Object { -not $_.StartsWith("$Port/") -and -not $_.StartsWith("$IntegrationsPort/") })
			$ui = [int]$Port
			$integrations = [int]$IntegrationsPort
			if ($taken -contains $Port) { $ui = Get-NextPort $ui @($ui, $integrations) }
			if ($taken -contains $IntegrationsPort) { $integrations = Get-NextPort $integrations @([int]$Port, $integrations, $ui) }
			# The other ports cannot be changed, so with one of them busy there is nothing to ask.
			if (-not $Yes -and -not $fixed.Count) {
				Write-Host "These ports are already in use: $($busy -join ', ')."
				if ($taken -contains $Port) { $Port = Read-Port 'Another port for the web interface' $ui $IntegrationsPort }
				if ($taken -contains $IntegrationsPort) {
					$IntegrationsPort = Read-Port 'Another port for remote integrations' $integrations $Port
				}
				continue
			}
			$advice = 'Stop those programs or containers and run this command again.'
			if ($taken.Count -and $Yes) {
				# Without earlier settings in .env the defaults apply, and the command can stay short.
				$options = ''
				if ($state -ne 'new') { $options += ' -Reconfigure' }
				if ($chosenExpose) { $options += " -Expose $chosenExpose" }
				if ($oldPort -or $ui -ne 8080) { $options += " -Port $ui" }
				if ($oldPort -or $integrations -ne 9090) { $options += " -IntegrationsPort $integrations" }
				if ($Version) { $options += " -Version $Version" }
				if ($Upgrade) { $options += ' -Upgrade' }
				$advice += "`nTo use another port instead of $($taken -join ' and '), run`n  $commandStart$options$commandEnd -Yes"
			}
			throw "These ports are already in use: $($busy -join ', '). $advice"
		}
		if ($action -ne 'start') { Show-ResourceWarnings }

		# --- Files are prepared in a temporary directory; nothing in $Dir changes before the download succeeded ---

		$settings = [ordered]@{
			TB_VERSION = $target
			TB_EXPOSE = $Expose
			TB_UI_BIND = $uiBind
			TB_UI_PORT = $Port
			TB_DEVICE_BIND = $deviceBind
			TB_INTEGRATIONS_PORT = $IntegrationsPort
		}
		# A password that is there stays exactly as it is written.
		if (-not (Read-KeyValue $envFile 'TB_POSTGRES_PASSWORD')) { $settings['TB_POSTGRES_PASSWORD'] = New-RandomPassword }
		$stageSettings = [ordered]@{}
		foreach ($key in $settings.Keys) { $stageSettings[$key] = $settings[$key] }
		if (-not $stageSettings.Contains('TB_POSTGRES_PASSWORD')) { $stageSettings['TB_POSTGRES_PASSWORD'] = 'unused' }
		if ($action -ne 'start') {
			$stage = Join-Path ([IO.Path]::GetTempPath()) "tb-installer-$([guid]::NewGuid().ToString('N'))"
			$null = New-Item -ItemType Directory -Path $stage
			Write-InstallFiles $stage $stageSettings
			Write-Host "Downloading ThingsBoard $target ..."
			Invoke-Compose $stage @('pull') | Out-Host
			if ($LASTEXITCODE -ne 0) {
				# Once more: a broken connection may be over, and if not, this time the message is kept.
				$problem = (Invoke-Compose $stage @('pull', '--quiet') 2>&1 | ForEach-Object { "$_" }) -join "`n"
				if ($LASTEXITCODE -ne 0) {
					if ($problem -match 'toomanyrequests|rate limit') {
						throw 'Docker Hub limits the number of downloads. Wait an hour or sign in with "docker login", then run this command again.'
					}
					throw "The images could not be downloaded; nothing was changed.`n$problem"
				}
			}
		}

		# --- Install, update or start ---

		if ($action -eq 'install') {
			if ($state -eq 'unfinished') {
				Invoke-Compose $Dir @('down', '--remove-orphans') | Out-Host
				if ($LASTEXITCODE -ne 0) { throw 'The unfinished installation could not be stopped.' }
				$null = Invoke-Native { docker volume rm $databaseVolume }
				if ($LASTEXITCODE -ne 0) { throw 'The unfinished database could not be removed.' }
			}
			# .installer comes first: it marks the directory as ours if the script stops halfway.
			$null = [IO.Directory]::CreateDirectory($Dir)
			Write-KeyValues $stateFile ([ordered]@{ FORMAT = '1'; DB_INITIALIZED = '0' })
			Write-InstallFiles $Dir $settings
			Write-Host 'Creating the database (about 2 minutes) ...'
			Invoke-Compose $Dir @('up', '-d', 'postgres') | Out-Host
			if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL did not start. See the message above.' }
			# INSTALL_TB works only on an empty database, so remember that it finished.
			$log = Join-Path $Dir 'install.log'
			$output = @(Invoke-Compose $Dir @('run', '--rm', '-T', '-e', 'INSTALL_TB=true', 'thingsboard') 2>&1 | ForEach-Object { "$_" })
			$failed = $LASTEXITCODE -ne 0
			Write-TextFile $log (($output -join "`n") + "`n")
			if ($failed) {
				$output | Select-Object -Last 15 | Out-Host
				throw "The database could not be created. The whole output is in $log. Run this command again, without -Yes, to start over."
			}
			Write-KeyValues $stateFile ([ordered]@{ DB_INITIALIZED = '1' })
		} else {
			Write-InstallFiles $Dir $settings
		}
		Write-Host 'Starting ThingsBoard ...'
		Invoke-Compose $Dir @('up', '-d') | Out-Host
		if ($LASTEXITCODE -ne 0) { throw 'ThingsBoard did not start. See the message above.' }

		# --- Wait for the web interface ---

		# -ErrorAction Stop: after a failed cd, the command must not run in another folder.
		$prefix = "cd '$($Dir.Replace("'", "''"))' -ErrorAction Stop; docker compose"
		if ($Dir -match '[\[\]*?]') { $prefix = $prefix -replace '^cd ', 'cd -LiteralPath ' }
		Write-Host 'Waiting for the web interface ...'
		$setup = ''
		for ($i = 0; $i -lt 100 -and -not $setup; $i++) {
			try {
				$setup = (Invoke-RestMethod -UseBasicParsing -TimeoutSec 5 "http://${uiHost}:$Port/api/noauth/setup/state").status
			} catch {
				$setup = ''
			}
			if (-not $setup) { Start-Sleep -Seconds 3 }
		}
		if (-not $setup) { throw "The web interface does not answer yet. Look at the logs: $prefix logs -f thingsboard" }

		# --- Final message ---

		$needsSetup = @('LICENSE_REQUIRED', 'ACCOUNT_REQUIRED') -contains $setup
		$url = "http://localhost:$Port"
		if ($uiBind -eq '0.0.0.0' -and $Expose -eq 'network') {
			$url = "http://$(Get-ServerAddress):$Port"
		} elseif (@('0.0.0.0', '127.0.0.1') -notcontains $uiBind) {
			$url = "http://${uiBind}:$Port"
		}
		$lines = @('', "ThingsBoard $target is running: $url")
		if ($needsSetup) {
			$lines += '', 'Open this address to get a license and create the administrator account.'
			if ($Expose -eq 'network') {
				$lines += 'Do it right away: until then, anyone who can open the address can create that account.'
				$lines += 'On a server with a public address, first allow only your own IP address in the firewall.'
			}
		}
		$addressChanged = $state -ne 'new' -and ($Expose -ne $oldExpose -or $Port -ne $oldPort)
		# With the web interface on localhost only, the network reaches it through a proxy whose address is not known here.
		$behindProxy = $Expose -eq 'network' -and $uiBind -eq '127.0.0.1'
		if (-not $behindProxy -and ($addressChanged -or ($needsSetup -and $url -ne 'http://localhost:8080'))) {
			$lines += '', "In Settings, set the base URL to $url. ThingsBoard uses it in the links it creates itself."
		}
		$lines += ''
		if ("$Expose $uiBind $deviceBind" -eq 'network 0.0.0.0 0.0.0.0') {
			$lines += 'The connection is plain HTTP; use it in a network you trust.'
			$lines += "Open TCP $Port, 1883, 8883, 7070, $IntegrationsPort and UDP 5683-5688 in the Windows firewall and, on a cloud"
			$lines += "server, in the provider's firewall."
		} elseif ("$Expose $uiBind $deviceBind" -ne 'local 127.0.0.1 127.0.0.1') {
			$lines += "The addresses from .env decide who can reach it: web interface $uiBind, devices $deviceBind."
		} else {
			$lines += 'Only this computer can reach it. To connect devices, run this and change the settings:'
			if ($Yes) {
				$lines += "  $commandStart -Reconfigure -Expose network$commandEnd -Yes"
			} elseif ($commandEnd) {
				$lines += "  $commandStart$commandEnd"
			} else {
				$lines += '  irm @@SITE@@/install.ps1 | iex'
			}
		}
		$lines += '', "Logs:              $prefix logs -f", "Stop:              $prefix stop", "Start:             $prefix up -d"
		$lines += "Remove containers: $prefix down", 'Remove all data, including the license activation:', "                   $prefix down --volumes"
		$lines | ForEach-Object { Write-Host $_ }

		if ($needsSetup -and $Expose -eq 'local' -and -not $Yes -and -not $NoOpen) { Start-Process $url }
	} finally {
		if ($stage) { Remove-Item -LiteralPath $stage -Recurse -Force -ErrorAction SilentlyContinue }
		foreach ($name in $hidden.Keys) { [Environment]::SetEnvironmentVariable($name, $hidden[$name]) }
	}
}

Install-ThingsBoard @args
