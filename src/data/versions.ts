/**
 * ThingsBoard product version constants.
 * Import these in MDX or Astro files to reference Docker image tags,
 * download links, and other version-dependent content.
 *
 * Update this file when a new release is published.
 */

/** Community Edition */
export const CE_FULL_VER = '4.3.1.9';

/**
 * First release line that ships under the source-available license, as stated in
 * the notice on community docs (`@data/docsAnnouncements`).
 * A policy boundary, not a release pointer — it does not move with each release.
 */
export const SOURCE_AVAILABLE_FROM_VER = '4.4';

/**
 * Last Community Edition release line. It and every earlier release stay under Apache 2.0.
 * A policy boundary, not a release pointer — it does not move with each release.
 */
export const CE_LAST_VER = '4.3';

/**
 * First Community Edition release that can register a deployment for the Community Grant Program.
 * A policy boundary, not a release pointer — it does not move with each release.
 */
export const COMMUNITY_GRANT_FROM_VER = '4.3.1.6';

/**
 * First release whose installation packages, Docker images and jars come with an SBOM.
 * A policy boundary, not a release pointer — it does not move with each release.
 */
export const SBOM_FROM_VER = '4.4.1';

/** Day the relicensing is announced — the date every Community Grant is measured against. */
export const SOURCE_AVAILABLE_ANNOUNCEMENT_DATE = '2026-09-29';

/**
 * Client library version (Maven `rest-client`, PyPI `tb-rest-client` / `tb-*-client`) on the
 * reference pages, which CE, PE and Edge share. Follows CE until 4.4 client libraries are released.
 */
export const TB_VER = CE_FULL_VER;

/**
 * Drops the GA `.0` from artifact filenames, git tags and `thingsboard-docker-compose` branches (`4.4.0` → `4.4`).
 * Patches (`X.Y.Z`, Z>0) and GA hotfixes (`X.Y.0.P`) are returned unchanged.
 * NOT for Docker/Maven versions — those keep the full `X.Y.0`.
 */
export const artifactVersion = (v: string): string => (/^\d+\.\d+\.0$/.test(v) ? v.slice(0, -2) : v);

/**
 * CE package filename / download-tag version — {@link CE_FULL_VER} with the GA
 * `.0` dropped. For `thingsboard-${CE_PKG_VER}.deb` / `.rpm` and
 * `releases/download/v${CE_PKG_VER}/…`.
 */
export const CE_PKG_VER = artifactVersion(CE_FULL_VER);

/**
 * Community Edition release branch (X.Y format) — only for repos branched per
 * minor release: `thingsboard`, `rule-node-examples`. For k8s repos use
 * `k8sCloneCmd` from `@util/install-commands`.
 */
export const CE_BRANCH = 'release-4.3';

/**
 * Current ThingsBoard release shown on the Professional Edition docs — the Docker
 * image tag for `thingsboard/tb-*:${PE_FULL_VER}`. From 4.4 images carry neutral
 * names and plain version tags (no `tb-pe-` prefix, no `PE` suffix). Historical
 * upgrade steps below 4.4 build the old names themselves.
 */
export const PE_FULL_VER = '4.4.2.1';

/**
 * Package filename and GitHub release-tag version — {@link PE_FULL_VER} with the
 * GA `.0` dropped. For `thingsboard-${PE_PKG_VER}.deb` / `.rpm`,
 * `tb-web-report-${PE_PKG_VER}.deb`, `thingsboard-windows-${PE_PKG_VER}.zip`, etc.
 * Always download them from {@link PE_RELEASE_URL}.
 */
export const PE_PKG_VER = artifactVersion(PE_FULL_VER);

/** GitHub Releases base for current PE packages. 4.3.x and older stay on dist.thingsboard.io. */
export const PE_RELEASE_URL = `https://github.com/thingsboard/thingsboard/releases/download/v${PE_PKG_VER}`;

/**
 * Professional Edition release branch of `thingsboard/thingsboard` (X.Y format). PE source
 * is published there from {@link SOURCE_AVAILABLE_FROM_VER}, while CE stays on
 * {@link CE_BRANCH}, so PE build instructions must not reuse the CE branch.
 */
export const PE_BRANCH = 'release-4.4';

/**
 * `thingsboard-docker-compose` branch: that repo branches per release, not per minor, and skips
 * some releases. Before moving {@link PE_FULL_VER}, check the branch exists; if not, pin this to
 * the latest one that does and add the version to `PE_MISSING_MANIFEST_BRANCHES`
 * (DockerComposeUpgradeSteps.astro).
 */
export const PE_COMPOSE_BRANCH = `release-${PE_PKG_VER}`;

/** Trendz Analytics */
export const TRENDZ_VER = '1.16.1.3';

/**
 * First Trendz release whose Docker image runs as uid 799 instead of root.
 * A policy boundary, not a release pointer — it does not move with each release.
 */
export const TRENDZ_NON_ROOT_FROM_VER = '1.16.1.1';

/** Remote Agent — Docker image tag for `thingsboard/tb-remote-agent:${AGENT_VER}`. */
export const AGENT_VER = '1.0.4';

/** Edge */
export const EDGE_VER = '4.3.1.9';

/**
 * Edge package filename / download-tag version — {@link EDGE_VER} with the GA
 * `.0` dropped. For `tb-edge-${EDGE_PKG_VER}.deb` / `.rpm` and
 * `thingsboard-edge/releases/download/v${EDGE_PKG_VER}/…`.
 */
export const EDGE_PKG_VER = artifactVersion(EDGE_VER);

/** Edge release branch (for git clone, X.Y format) */
export const EDGE_BRANCH = 'release-4.3';

/**
 * Edge Professional Edition — current release, plain version (e.g. `4.3.1.1`).
 * Image, tag, package and Docker Compose names derive from it in `@models/edge-naming`
 * (`EDGE_PE_IMAGE`, `edgePePkgUrl()`, `EDGE_PE_COMPOSE_CLONE`, ...), since they depend on whether
 * the release predates {@link EDGE_NEUTRAL_NAMES_FROM_VER}.
 */
export const EDGE_PE_FULL_VER = '4.4.2.1';

/**
 * First Edge release published under CE-style names: `thingsboard/tb-edge` images tagged
 * `<ver>EDGE` and `tb-edge-<ver>.deb` / `.rpm` packages on the `thingsboard-edge` GitHub
 * releases. Older Edge PE releases keep
 * `thingsboard/tb-edge-pe`, `<ver>EDGEPE` and `*pe` packages on dist.thingsboard.io.
 * A policy boundary, not a release pointer — it does not move with each release. Edge 4.4.0 is also
 * published under the PE names for ThingsBoard 4.4.0 servers, which still use them; the docs show the
 * CE-style names from 4.4 on.
 */
export const EDGE_NEUTRAL_NAMES_FROM_VER = '4.4';

/** Edge PE release branch of `thingsboard/thingsboard-edge` (X.Y format), for building from source. */
export const EDGE_PE_BRANCH = 'release-4.4';

/**
 * Dart ThingsBoard API Client — latest pub.dev version of `thingsboard_client`, the single client for
 * ThingsBoard and ThingsBoard Cloud since 5.0.0. Patch releases don't raise the minimum server version,
 * see {@link DART_CLIENT_MIN_SERVER_VER}.
 */
export const DART_CLIENT_VER = '5.0.0';

/** Must match `tbMinServerVersion` in the Dart client package */
export const DART_CLIENT_MIN_SERVER_VER = '4.4.0';
