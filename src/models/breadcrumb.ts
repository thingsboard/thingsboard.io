/** One step of a breadcrumb row (`Breadcrumbs.astro`). */
export interface Crumb {
	label: string;
	/** Render as `<a href>` when set; otherwise the last crumb is the current page and any other is plain text. */
	href?: string;
	/** Emitted as `data-crumb-id` on the link, so a page script can retarget it. */
	dataId?: string;
}
