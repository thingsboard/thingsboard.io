# CLAUDE.md

This is the thingsboard.io website: the ThingsBoard documentation, marketing pages, blog and IoT Hub, built with **Astro + Starlight**. It is English-only today; `lunaria.config.ts` and the commented-out `uk` locale wait for translations, so do not add `i18nReady` frontmatter or `src/content/nav/` files, which nothing reads.

Rules for one area of the code are in `.claude/rules/` and load when you open a matching file.

## Commands

Scripts are in `package.json`. What it does not show:

- pnpm refuses to install or run anything on a Node.js version outside `devEngines.runtime` in `package.json`.
- `pnpm build:fast` is the build to verify with: it skips OG image generation. `pnpm build:linkcheck` also skips image optimization.
- Builds render pages on worker threads, with the count picked from the machine's CPU and RAM. `PRERENDER_WORKERS=0` (or 1) turns that off, 2 or more forces that many. `LINKCHECK_WORKERS` does the same for `lint:linkcheck`.
- `pnpm generate:redirects` must be run after editing `src/data/redirects.ts`, and after adding, renaming or removing a page in a folder that is a `newPrefix` there (`edge/pe/`, `reference/rule-engine/nodes/`, …); see `.claude/rules/redirects.md`. Builds run `generate:nav-sprite` themselves.

**Build policy:** Before running any build, always ask the user: "Run `pnpm build:fast` to verify, or skip?"

**SVG policy:** When a change adds or replaces `.svg` files under `src/assets/` or `public/`, offer to run `pnpm optimize:svg <those files>` before committing. Run it before `pnpm generate:nav-sprite` when the files are mega-menu icons (`src/assets/images/landings/nav/`). The script leaves downloads (`public/resources/`), `{{…}}` templates and animated SVGs untouched. It also warns when a file draws a background grid one dot at a time; redraw that grid as a single-dot `<pattern>` filling one rect, as the schemas in `src/assets/schemas/` do.

## Checks

GitHub Actions runs `pnpm check`, `pnpm lint:eslint`, `pnpm lint:slugcheck`, `pnpm lint:steps` (lists in `<Steps>` inside JSX `{…}` blocks, where Markdown is not parsed) and `pnpm lint:redirects` (redirect chains). It also fails when the generated redirect files are out of date.

`pnpm lint:linkcheck` runs in a separate pipeline and must also pass before a PR can merge; run it when a change adds, renames or removes pages, changes redirects, or edits internal links. If this session already made a build, `pnpm lint:linkcheck:nobuild` checks that one.

These run in no pipeline, so run them by hand when the change touches what they cover. All four need a build. The defects they catch build, typecheck and lint clean.

| Command | Run it after changing |
|---|---|
| `pnpm lint:dualrender` | IoT Hub listing cards, their clone templates, or `iot-hub-listing-card-bind.ts`: checks that the server render and the client-cloned render still agree |
| `pnpm lint:landmarks` | pages or layouts, links to a Cloud or License Portal sign-up (such a page must load the `UtmTracker.astro` script), marketing comparison tables, the site-wide tags in `starlight/SkipLink.astro`, a `firstFrameAfter` id or its marker, the docs breadcrumbs (`src/util/docs-trail.ts`, `starlight/PageTitle.astro`, `starlight/DocHero.astro`) or the sidebar groups they come from. Starlight already emits the page's one `<main>`, so a page never adds its own |
| `pnpm lint:buttons` | a button that leads to Cloud sign-up or sign-in, the License Portal or Contact us (a link or a popup opener), or a contact form: each needs a fixed ID, see `.claude/rules/tracked-buttons.md` |
| `pnpm lint:css` | a component with a large `<style>`, or `starlight/Head.astro` |

Run the checks for what you changed once, not again after they pass, unless a later edit could have changed the result.

## Product names

In page text, and when talking about the site, use the names in the first column. The `Products` values, docs folders and URLs keep older names, so do not take a product's name from them: `PE` and `pe/` mean the current product, not a separate edition.

| Name | What it is | `Products` value | Docs folder |
|---|---|---|---|
| ThingsBoard | the current self-managed platform; one product since 4.4 | `PE` | `pe/` |
| ThingsBoard CE (legacy) | the old Community Edition; 4.3 is its last release line | `CE` | the docs root |
| ThingsBoard Cloud | ThingsBoard hosted by us, North America | `PAAS` | `paas/` |
| ThingsBoard Cloud (EU) | the same, in the EU region | `PAAS_EU` | `paas/eu/` |
| ThingsBoard Private Cloud | a dedicated ThingsBoard hosted by us | none | `private-cloud/` |
| ThingsBoard Edge | the current Edge; one product since 4.4 | `EDGE_PE` | `edge/pe/` |
| ThingsBoard Edge CE (legacy) | the old Community Edge; 4.3 is its last release line | `EDGE` | `edge/` |
| ThingsBoard App | the current mobile app | `MOBILE_PE` | `mobile/pe/` |
| ThingsBoard Mobile Application (legacy) | the old Community mobile app | `MOBILE` | `mobile/` |
| ThingsBoard IoT Gateway | connects devices that use other protocols | `GW` | `iot-gateway/` |
| ThingsBoard Trendz | analytics | `TRENDZ` | `trendz/` |
| ThingsBoard IoT Hub | catalog of ready-made items | `IOT_HUB` | `iot-hub/` |
| ThingsBoard CLI | command-line tool | `CLI` | `cli/` |
| ThingsBoard License Server | where customers buy and manage license keys | `LICENSE` | `license-server/` |
| TBMQ | MQTT broker; its docs are on tbmq.io (`src/models/tbmq.ts`) | `TBMQ`, `TBMQ_PE` | none here |

Legacy docs stay published. Do not rename identifiers, folders or URLs to match this table. Keep the edition names where the difference is the subject: upgrades from a legacy product, releases before 4.4, and legal text. Page titles and labels the site already generates stay as they are.

## Where things are

- `src/content/docs/docs/` holds the docs pages, with one directory per product prefix (`pe/`, `paas/`, `edge/`, …) and ThingsBoard CE (legacy) at the root. The prefixes are in `productDocsPrefix` in `src/models/site.models.ts`. `private-cloud/` has no product and resolves as CE; TBMQ has a prefix but no content directory yet.
- Most docs pages are thin stubs whose text is in `src/content/_includes/docs/`, shared between products. The rest hold their text themselves.
- `src/pages/docs/` holds the data-driven docs routes the collection can't express: the per-family releases tables and upgrade instructions.
- A new marketing landing gets its own social card only if `MARKETING_ALLOWLIST` (`src/util/ogContext.ts`) covers its pathname; add it if no `/*` entry does.
- The sidebar is `astro.sidebar.ts`; `sidebarTabLinksByPrefix` there sets each product's tabs. It concatenates every product's items, and `src/routeData.ts` filters them per request. The breadcrumbs above a docs title, and their structured data, take their names from it.
- `src/components/starlight/` replaces Starlight's own components. `src/components/IotHub/IotHubMarkdown.astro` carries a copy of the `LinkButton` styles, because importing that component puts them on every page; compare the copy with the original when updating Starlight.
- `config/integrations/llms-txt.ts` writes the `llms.txt` files after a build; `pnpm dev` does not serve them. A key page listed there that stops being indexable fails the build.

Skills in the `docs` plugin cover whole tasks: `edit-doc`, `style-check`, `redirect`, `typography`, `use-case-pages`, `case-study-pages`, `clients-feedback`, `release`. Where a skill and these files differ, these files are right.

## Code style

- Import through the `@` aliases in `tsconfig.json`, picking the most specific one; `@root/*` is the fallback. In code files under `src/`, ESLint rejects the older `~/*` alias and `../` paths that stay inside `src/`; do not use them in new `.mdx` files either. SCSS `@use` takes relative paths.
- **Exception:** a `src/` file that `scripts/*.ts` imports, directly or through other imports (`src/data/redirects.ts`, `src/util/sign-up-links.ts`, …), uses relative imports with the extension, e.g. `'./cloud-regions.ts'`, because those scripts run in plain Node, which resolves no aliases. Such a file must also not read `window` while it loads. Files that `astro.config.ts` loads, directly or through other imports (`src/models/upgrade-instructions.ts`, `src/models/edge-upgrade-instructions.ts`, …), use relative imports too, because the config loads before the aliases apply.
- In code files under `src/`, import Starlight's components one by one (`@starlight/components/Badge.astro`); the ESLint message names the right import. `.mdx` pages may use `@astrojs/starlight/components`, except for `Tabs`, `TabItem` and `Icon`: import `@components/Tabs.astro`, `@components/TabItem.astro` and `@components/starlight/Icon.astro`. In code files `Code` comes from `astro-expressive-code/components`; update that package together with Starlight, so that both use one version.
- An `<a>` that opens in a new tab spreads a helper from `@util/external-links` after its other attributes: `newTabAttrs(true)` when it always does, `externalLinkAttrs(href)` when only off-site addresses should. ESLint does not see a `target` in an attribute object or an HTML string.
- Current ThingsBoard product versions in image tags, URLs and commands come from `@data/versions` (upgrade steps use the version lists in `src/models/`), and Edge PE names from `@models/edge-naming`; never type them by hand.
- Tabs in code files; spaces in JSON, Markdown, MDX, YAML and TOML. Prettier settings are in `.prettierrc`; many existing files are not formatted with it, so format only what you change.
- Do not mention Figma or its node IDs in comments: most readers cannot open the file, and IDs go stale. Say "the design" and describe what is implemented. ESLint checks script and `{/* */}` comments, not styles or HTML comments.
- `window` globals set by `is:inline` or plain scripts and used site-wide (`dataLayer`, `gtag`, `tbConsent`, `tbCloudRegion`) are typed in `src/global.d.ts`. It stays ambient, with no imports or exports; reference a module's type inline as `import('@util/…').Type`. A global only one component or module uses keeps a `declare global` next to its owner. Fields on `App.Locals` are always declared in `src/global.d.ts`.
- `<script is:inline>`, files inlined with `?raw` (e.g. `src/scripts/cloud-region.js`) and HTML `<!-- -->` comments reach visitors as written (`compressHTML: false`). Put explanations in an Astro `{/* */}` comment or in the `.ts` that wraps the script.

## Pull requests

- Pick the base branch and labels by the table in [Which branch and label](CONTRIBUTING.md#which-branch-and-label).
- Before opening a PR and before every push to an open one, fetch the base branch from the `thingsboard/thingsboard.io` remote and check whether it has moved (`git rev-list --count HEAD..<remote>/<base>` is not 0). Only then merge it into the PR branch; otherwise push as is. A branch that is behind its base still merges cleanly, but it breaks the CI build caches. In a fork that remote is usually `upstream`; `origin` is the fork, which can be behind.
- A renamed or removed page needs a redirect in `src/data/redirects.ts`.
