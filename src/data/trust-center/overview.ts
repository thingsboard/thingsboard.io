import { NDA_TURNAROUND } from '@data/trust-center/nav';
import { pageFor } from '@data/trust-center/pages';

/** The hub's lede, topic tiles and documents intro. */

export const OVERVIEW_LEDE =
	'Security is built into every layer of ThingsBoard, from device connections to the way we develop and run the platform. Your data stays isolated, encrypted in transit and under your control.';

/** A topic tile: its page's title, line (without the full stop), icon and address, and its points. */
const tile = (path: string, points: string[], title?: string) => {
	const p = pageFor(path);
	return { title: title ?? p.title, subtitle: p.line.replace(/\.$/, ''), icon: p.icon, href: p.href, points };
};

export const TILES = [
	tile('compliance', ['ISO/IEC 27001:2022 — certified', 'ISO 9001:2015 — certified', 'Annual surveillance audits']),
	tile('data', [
		'Tenant isolation by architecture',
		'Encrypted in transit with TLS',
		'Region of your choice: North America or EU (Cloud), plus APAC (Private Cloud)',
		'Export anytime via API, no lock-in',
	]),
	tile('product', [
		'Encrypted device connections',
		'X.509 device credentials and mutual TLS',
		'AES-256 encrypted secrets storage',
	]),
	tile('access', [
		'2FA enforceable for all users',
		'SSO with OAuth 2.0 and OpenID Connect',
		'Role-based access with entity groups',
	]),
	tile('appsec', [
		'Mandatory code review before merge',
		'Weekly code and dependency scanning',
		'Annual external penetration test',
	]),
	tile(
		'commitments',
		[
			`NDA documents within ${NDA_TURNAROUND}`,
			'Support response times for every plan',
			'Private Cloud uptime SLA up to 99.95%',
		],
		'Our commitments'
	),
];

export const HUB_DOCUMENTS_INTRO = `Public documents are open to everyone. Documents that describe our weak spots, such as the Statement of Applicability and the pentest summary, are shared under a mutual NDA.`;
