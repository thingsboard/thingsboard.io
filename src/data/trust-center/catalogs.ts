import { link, text, type ComparisonGroup } from '@models/product-comparison';
import { TB, row } from '@data/trust-center/deployment';
import { PRIVACY_POLICY_HREF } from '@data/trust-center/nav';
import { SBOM_FROM_VER } from '@data/versions';

/** The security topic pages' control lists and tables, and Commitments' rows (`Catalog` renders the lists). */

/** A line of a row's list, opening on a label: a protocol, or a deployment (which takes its icon). */
export interface CatalogLine {
	label?: string;
	text: string;
}

export interface CatalogRow {
	title: string;
	/** Shows the "Configurable" chip: the platform has it, you decide how. */
	configurable?: true;
	/** The row's text (may hold `<b>`), or its lines instead. */
	html?: string;
	lines?: CatalogLine[];
	docs?: string;
}

const CAT_ACCESS: CatalogRow[] = [
	{
		title: 'Two-factor authentication',
		html: 'TOTP authenticator apps, email, SMS and backup codes. System administrators set the platform policy, and tenant administrators can apply their own. From version 4.3, you can require 2FA for all users, for system administrators only, or for tenant administrators of selected tenants. Code lifetime, resend limits and lockout after failed attempts are configurable.',
		docs: '/docs/pe/user-guide/security/two-factor-authentication/',
	},
	{
		title: 'Single sign-on',
		html: 'OAuth 2.0 and OpenID Connect with Google, Auth0, Keycloak, Okta, Azure AD and other identity providers, so account lifecycle stays in your directory. SAML and LDAP are not supported.',
		docs: '/docs/pe/user-guide/security/oauth-2-support/',
	},
	{
		title: 'API keys',
		html: "Long-lived credentials for integrations, scripts and automation, so you don't share a user's password.",
		docs: '/docs/pe/user-guide/security/api-keys/',
	},
	{
		title: 'Role-based access control',
		html: 'Roles and entity groups scope each user to their own devices, assets and dashboards: a customer, an operator and an analyst each see only what belongs to them.',
	},
	{
		title: 'Session lifetimes',
		configurable: true,
		html: 'You set how long access and refresh tokens (JWT) stay valid. The defaults are 2.5 hours and 7 days; we recommend shortening both.',
		docs: '/docs/pe/user-guide/security/',
	},
	{
		title: 'Audit log',
		html: 'The platform records user actions in an audit log. On-premises you can forward it to Elasticsearch; in every deployment you can read it through the REST API.',
		docs: '/docs/pe/user-guide/security/audit-log/',
	},
	{
		title: 'Password and lockout policy',
		configurable: true,
		html: 'Minimum length, complexity and lockout after failed attempts, set by the administrator.',
		docs: '/docs/pe/user-guide/security/',
	},
	{
		title: 'Password expiration',
		configurable: true,
		html: 'You can make passwords expire after a set period if your policy requires it. NIST SP 800-63B advises against scheduled rotation, so we recommend it only where a regulator asks for it.',
		docs: '/docs/pe/user-guide/security/',
	},
];

const CAT_APPSEC: CatalogRow[] = [
	{
		title: 'Code review and protected branches',
		html: 'Every change is reviewed before merge, and branch protection keeps unreviewed code out.',
	},
	{
		title: 'Separate environments',
		html: 'Development, test and production run separately, and production data is never used in tests.',
	},
	{ title: 'Code analysis (SAST)', html: 'Snyk Code scans LTS branches every week.' },
	{
		title: 'Dependency scanning',
		html: 'Snyk Open Source checks third-party dependencies every week.',
	},
	{
		title: 'Container scanning',
		html: 'Docker Scout and Snyk Container scan our container images.',
	},
	{
		title: 'Software bill of materials (SBOM)',
		html: `From version ${SBOM_FROM_VER}, every release comes with a CycloneDX SBOM for each installation package, Docker image and jar.`,
		docs: '/docs/pe/releases/sbom/',
	},
	{
		title: 'Change management',
		html: 'Changes are requested, assessed and approved and tracked in Jira; minor changes follow a shortened path.',
	},
	{
		title: 'Independent penetration testing',
		html: 'An external tester checks the platform every year, following OWASP, OSSTMM and NIST SP 800-115. The latest test, by DataArt, ran in February 2026, with a retest in March 2026.',
	},
	{
		title: 'Security fixes and CVEs',
		html: 'Security fixes ship in maintenance and patch releases, which need no upgrade script. Fixed CVE IDs are listed in the Security section of the release notes.',
		docs: '/docs/pe/releases/releases-table/',
	},
	{
		title: 'Release support',
		html: 'LTS releases are supported for 18 months, standard releases for 6 months.',
		docs: '/docs/pe/releases/release-policy/',
	},
];

/** A topic page's table: what ThingsBoard handles in each deployment model (`RESPONSIBILITY_COLUMNS`). */
export interface TopicTable {
	caption: string;
	groups: ComparisonGroup[];
}

const EXPORT_API = 'Telemetry, entities and dashboards through the REST API at any time.';

const TABLE_PRODUCT: TopicTable = {
	caption: 'Product safety in ThingsBoard Cloud, Private Cloud and on-premises',
	groups: [
		{
			rows: [
				row('Secrets storage', Array(3).fill('AES-256 encrypted vault.')),
				row('Certificate-based device authentication', Array(3).fill('Supported.')),
				row('Data in transit encryption', ['Preconfigured.', 'Preconfigured.', 'Configurable.']),
				row('TLS versions', [
					...Array(2).fill('TLS 1.2 and 1.3 only. Post-quantum key exchange is supported.'),
					'Configured by you.',
				]),
				row('Up-to-date dependencies', [TB, TB, `${TB}, installed by you`]),
			],
		},
	],
};

const TABLE_DATA: TopicTable = {
	caption: 'Data security in ThingsBoard Cloud, Private Cloud and on-premises',
	groups: [
		{
			rows: [
				row('Data ownership', [
					...Array(2).fill(
						"Your data belongs to you. We process it under the DPA and don't use it to train our own AI models."
					),
					'Your data stays in your installation.',
				]),
				row('Data isolation per tenant and its downstream hierarchy', Array(3).fill('By design.')),
				row('Data sovereignty', Array(3).fill('By design.')),
				row('Encryption in transit', ['Preconfigured.', 'Preconfigured.', 'Configurable.']),
				row('Encryption at rest', [...Array(2).fill('AES-256 or stronger.'), 'Managed by you.']),
				row('Secrets and credentials', Array(3).fill('Encrypted with AES-256.')),
				row('User passwords', Array(3).fill('Salted hash.')),
				row('Backups', [...Array(2).fill('Daily, weekly and monthly.'), 'Managed by you.']),
				{
					label: 'Telemetry data retention',
					values: [
						link('As per your plan.', '/docs/paas/reference/subscriptions/#storage-retention'),
						link('As per your plan.', '/docs/private-cloud/subscription/#api-limits'),
						text('Managed by you.'),
					],
				},
				row('Export', [
					EXPORT_API,
					`${EXPORT_API} When you leave, we prepare a full encrypted PostgreSQL/Cassandra dump.`,
					EXPORT_API,
				]),
				{
					label: 'Deletion',
					values: [
						link('As per our privacy policy.', PRIVACY_POLICY_HREF),
						link(
							'Within 60 days of leaving.',
							'/pricing/?product=thingsboard-private-cloud#tb-private-cloud-if-i-cancel-will-you-return-my-data'
						),
						text('Managed by you.'),
					],
				},
			],
		},
	],
};

/** The four security topic pages (`[topic].astro`): each one's lede, description, and its control list or table. */
export const TOPIC_PAGES: Record<
	string,
	{ lede: string; description: string } & ({ label: string; rows: CatalogRow[] } | { table: TopicTable })
> = {
	product: {
		lede: "How the platform protects device connections, credentials and secrets, so you don't have to build this layer yourself.",
		description:
			'How ThingsBoard protects device connections, credentials and secrets: secrets storage, certificate-based device authentication, encryption in transit, TLS versions and up-to-date dependencies.',
		table: TABLE_PRODUCT,
	},
	data: {
		lede: 'What happens to the data your devices send to the platform, from the moment it arrives until you delete it.',
		description:
			'What happens to the data your devices send to ThingsBoard: ownership, isolation, encryption, storage region, backups, retention, export and deletion.',
		table: TABLE_DATA,
	},
	access: {
		lede: 'Who can sign in, what each user can see, and a record of what they did. We built these controls into the platform; you decide how strictly to apply them in your tenant.',
		description:
			'Access control in ThingsBoard: two-factor authentication, single sign-on, API keys, role-based access, session lifetimes, the audit log and password policies.',
		label: 'Access controls',
		rows: CAT_ACCESS,
	},
	appsec: {
		lede: 'How we build, test and release the software you run. These practices come from years of delivering production IoT solutions on our own platform.',
		description:
			'How ThingsBoard builds, tests and releases its software: code review, separate environments, scanning, change management, penetration testing, security fixes and release support.',
		label: 'Development security practices',
		rows: CAT_APPSEC,
	},
};
