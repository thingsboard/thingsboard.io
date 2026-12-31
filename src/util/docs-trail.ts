import type { StarlightRouteData } from '@astrojs/starlight/route-data';
import type { Crumb } from '@models/breadcrumb';
import { DOCS_SUFFIX } from '@root/consts';
import { getProductDocsTitle, getProductTitleName, getVersionBaseURL, getVersionFromSlug } from '@util/path-utils';
import { getSidebarTabLinks, type SidebarEntry, type SidebarGroup, type SidebarLink } from '@util/sidebar';

/** The current sidebar link and the groups around it, outermost first. */
function findCurrent(
	entries: SidebarEntry[],
	groups: SidebarGroup[] = []
): { link: SidebarLink; groups: SidebarGroup[] } | undefined {
	for (const entry of entries) {
		if (entry.type === 'link') {
			if (entry.isCurrent) return { link: entry, groups };
		} else {
			const found = findCurrent(entry.entries, [...groups, entry]);
			if (found) return found;
		}
	}
	return undefined;
}

/** The link that stands for its whole group: "Overview", or one named like the group. */
const findOwnPage = ({ label, entries }: SidebarGroup): SidebarLink | undefined =>
	entries.find(
		(entry): entry is SidebarLink =>
			entry.type === 'link' && (entry.label === 'Overview' || entry.label.toLowerCase() === label.toLowerCase())
	);

/**
 * Breadcrumbs of a docs page, taken from the sidebar: the product's docs home, the groups around the page, the page.
 * Empty on a docs home and on a page without a sidebar.
 */
export function getDocsTrail(route: StarlightRouteData, pathname: string): Crumb[] {
	const version = getVersionFromSlug(route.id);
	const home = getVersionBaseURL(version);
	if (!route.hasSidebar || pathname === home) return [];

	const tabLinks = getSidebarTabLinks(pathname);
	const current = findCurrent(route.sidebar);
	// On a page the sidebar does not list, the current link is the closest listed page above it.
	let closest = current?.link.href ?? home;
	// A tab opens a page of its own, which the sidebar may not list either.
	let tab: Crumb | undefined;
	for (const [label, href] of Object.entries(tabLinks)) {
		if (href && href.length > closest.length && pathname.startsWith(href)) {
			closest = href;
			tab = { label, href };
		}
	}

	const trail: Crumb[] = [];
	if (tab) {
		trail.push(tab);
	} else if (current && closest !== home) {
		const { link, groups } = current;
		const ownPages = groups.map(findOwnPage);
		groups.forEach(({ label }, i) =>
			trail.push({ label, href: ownPages[i]?.href ?? (i === 0 ? tabLinks[label] : undefined) })
		);
		if (ownPages.at(-1) !== link) trail.push({ label: link.label, href: link.href });
	}
	if (trail.at(-1)?.href !== pathname) trail.push({ label: route.entry.data.title });

	return [
		{ label: getProductDocsTitle(version) ?? `${getProductTitleName(version)} ${DOCS_SUFFIX}`, href: home },
		...trail.map(({ label, href }) => ({ label, href: href === home || href === pathname ? undefined : href })),
	];
}
