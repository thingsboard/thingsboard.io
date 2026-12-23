---
paths:
  - "src/installer/**"
  - "scripts/installer/**"
  - "src/pages/install.*.ts"
---

# One-line installer

`src/installer/` holds the templates of the scripts behind `https://thingsboard.io/install` (bash; `/install/` redirects to `/install.sh`) and `/install.ps1` (PowerShell). `render.ts` puts `PE_FULL_VER` and `docker-compose.yml` into them, so a version bump in `src/data/versions.ts` is all a release needs, after its images are on Docker Hub.

- The two scripts share the files they write (`.env`, `.installer`, `docker-compose.yml`) and behave alike. Change both.
- `install.sh` must run in bash 3.2 (macOS), and everything in it is a function called on the last line, so a partly downloaded script does nothing.
- `install.ps1` must run in Windows PowerShell 5.1: ASCII only, no `??`, `?.`, ternary or `&&`, and never `exit`, which closes the user's window.
- People run a new script on old installations: a new variable in `docker-compose.yml` must also be written to an existing `.env`.
- `docker-compose.yml` here is close to `inMemoryYaml` in the docs page below, on purpose with other names, ports and password. A new variable or port usually belongs in both.
- `pnpm test:installer` tests both with a fake Docker; the PowerShell part is skipped without `pwsh` (`TB_TEST_PWSH` and `TB_TEST_BASH` choose other shells). `scripts/installer/e2e.sh` uses real Docker and takes several minutes.
- The commands are documented in the `quick-install` section of `src/content/_includes/docs/installation/docker.mdx`.
