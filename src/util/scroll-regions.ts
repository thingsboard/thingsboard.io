/**
 * Keeps scrollable regions honest. The markup ships tabindex="0" and
 * role="region" so a keyboard user can scroll the region even without JS; this
 * removes both whenever the region does not actually overflow — a region that
 * cannot scroll is a needless tab stop, and with an accessible name it also
 * clutters the landmark list. Watches both the region and its content, since a
 * font swap can change scrollWidth without moving the region's own box.
 *
 * Also keeps a keyboard-focused link clear of a pinned (sticky) first column.
 *
 * The `role` of a `[data-scroll-region]` element belongs to this function: it sets
 * `region` and removes it again, so a consumer ships `role="region"` in the markup
 * and never any other role — one placed here would be stripped on the first layout
 * where the region fits.
 */
// Several components on a page call this; each region is set up once.
const handled = new WeakSet<HTMLElement>();

export function initScrollRegions(): void {
	const regions = document.querySelectorAll<HTMLElement>('[data-scroll-region]');
	if (regions.length === 0) return;

	const sync = (el: HTMLElement): void => {
		const pinned = el.querySelector<HTMLElement>('thead th:first-child');
		const sticky = pinned && getComputedStyle(pinned).position === 'sticky';
		el.style.scrollPaddingInlineStart = sticky ? `${Math.ceil(pinned.getBoundingClientRect().width)}px` : '';

		if (el.scrollWidth > el.clientWidth) {
			el.setAttribute('tabindex', '0');
			el.setAttribute('role', 'region');
		} else {
			el.removeAttribute('tabindex');
			el.removeAttribute('role');
		}
	};

	// Focus alone leaves a link that sits under the pinned column where it is.
	const revealFocused = (event: FocusEvent): void => {
		const region = event.currentTarget as HTMLElement;
		const target = event.target as HTMLElement;
		const pinnedWidth = parseFloat(region.style.scrollPaddingInlineStart);
		if (target === region || !pinnedWidth || !target.matches(':focus-visible')) return;
		// A link inside the pinned column never needs moving.
		const cell = target.closest('th, td');
		if (cell && getComputedStyle(cell).position === 'sticky') return;
		// Own maths: without `container: 'nearest'` support scrollIntoView scrolls ancestors too.
		const box = region.getBoundingClientRect();
		const link = target.getBoundingClientRect();
		const { outlineWidth, outlineOffset } = getComputedStyle(target);
		// Room for the focus ring plus 1px, so the pinned column and the region's edge do not cut it.
		const ring = parseFloat(outlineWidth) + Math.max(0, parseFloat(outlineOffset)) + 1;
		const start = box.left + region.clientLeft + pinnedWidth + ring;
		const end = box.left + region.clientLeft + region.clientWidth - ring;
		// A link too wide to fit shows its start, not its end.
		if (link.left < start) region.scrollLeft += link.left - start;
		else if (link.right > end && link.width <= end - start) region.scrollLeft += link.right - end;
	};

	const observer = new ResizeObserver((entries) => {
		for (const entry of entries) {
			const region = (entry.target as HTMLElement).closest<HTMLElement>('[data-scroll-region]');
			if (region) sync(region);
		}
	});

	for (const el of regions) {
		if (handled.has(el)) continue;
		handled.add(el);
		sync(el);
		observer.observe(el);
		if (el.firstElementChild) observer.observe(el.firstElementChild);
		el.addEventListener('focusin', revealFocused);
	}
}
