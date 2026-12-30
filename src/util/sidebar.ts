import type { StarlightRouteData } from '@astrojs/starlight/route-data';
// No alias covers the repository root; relative import is the only option here.
import { sidebarTabLinksByPrefix, type SidebarTabLinks } from '../../astro.sidebar';

export type SidebarEntry = StarlightRouteData['sidebar'][number];
export type SidebarGroup = Extract<SidebarEntry, { type: 'group' }>;
export type SidebarLink = Extract<SidebarEntry, { type: 'link' }>;

/** True when any link in `entries`, at any depth, is the current page. */
export const hasCurrentEntry = (entries: SidebarEntry[]): boolean =>
	entries.some((entry) => (entry.type === 'link' ? entry.isCurrent : hasCurrentEntry(entry.entries)));

/** The sidebar tab links of the product whose docs `pathname` belongs to. */
export const getSidebarTabLinks = (pathname: string): SidebarTabLinks =>
	sidebarTabLinksByPrefix.find(([prefix]) => pathname.startsWith(prefix))?.[1] ?? {};
