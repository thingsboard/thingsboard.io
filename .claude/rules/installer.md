---
paths:
  - "src/installer/**"
  - "scripts/installer/**"
  - "src/pages/install.*.ts"
  - "src/data/docker-compose.ts"
---

# One-line installer

`src/installer/` holds the templates of the scripts behind `https://thingsboard.io/install` (bash; `/install` redirects to `/install.sh`, with and without a slash) and `/install.ps1` (PowerShell). `render.ts` puts the site origin (`PUBLIC_SITE_URL` on staging), `PE_FULL_VER` and `installerYaml` into them, so a version bump in `src/data/versions.ts` is all a release needs, after its images are on Docker Hub.

- The two scripts share the files they write (`.env`, `.installer`, `docker-compose.yml`) and behave alike. Change both.
- `install.sh` must run in bash 3.2 (macOS), and everything in it is a function called on the last line, so a partly downloaded script does nothing.
- `install.ps1` must run in Windows PowerShell 5.1: ASCII only, no `??`, `?.`, ternary or `&&`, and never `exit`, which closes the user's window.
- People run a new script on old installations: a new variable in the Compose file must also be written to an existing `.env`.
- The Compose file has one template for the installer and the docs page, `src/data/docker-compose.ts`. The Kafka variant, `kafkaYaml` in the docs page below, is separate: a new variable or port usually belongs there too.
- Without `--yes` the scripts ask for every setting that a user may want to change. An option is only an answer in advance: do not add a setting that has an option and no question. `--dir` is asked for when the default directory cannot be used, `--version` never.
- No pipeline tests the scripts. After a change run `scripts/installer/e2e.sh` (real Docker, several minutes; its header says how), and `install.ps1` by hand on Windows with Docker Desktop.
- The commands are documented in the `quick-install` section of `src/content/_includes/docs/installation/docker.mdx`.
