interface Section {
	link: HTMLAnchorElement;
	heading: HTMLHeadingElement;
}

/** How far below `landing` a heading already counts as reached, in px. Must be more than `--promo-h`. */
const REACHED_BELOW = 61;

/** The sections that a contents list links to, in page order. */
export function listedSections(list: Element): Section[] {
	return [...list.querySelectorAll('a')].flatMap((link) => {
		const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
		// A tutorial's list also links to its own tab panels, which are not headings.
		return heading instanceof HTMLHeadingElement ? [{ link, heading }] : [];
	});
}

/** At the end of a page that scrolls. The last headings cannot get to the top there. */
export function atPageEnd(): boolean {
	return window.scrollY > 0 && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
}

/** The link of the section being read, or undefined above the first one. */
export function currentLink(sections: Section[]): HTMLAnchorElement | undefined {
	// Headings in a closed tab or <details> do not count.
	const tops = sections.map(({ heading }) =>
		heading.checkVisibility() ? heading.getBoundingClientRect().top : Infinity
	);
	const lastAbove = (limit: number) => sections[tops.findLastIndex((top) => top <= limit)]?.link;

	if (atPageEnd()) return lastAbove(window.innerHeight);

	// Where a click puts a heading without a scroll margin. The next heading can be right under it.
	const landing = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
	const reached = tops.findIndex((top) => top >= landing - 1 && top <= landing + REACHED_BELOW);
	return reached < 0 ? lastAbove(landing) : sections[reached].link;
}

/** Runs `update` at most once a frame: at the start, on scroll and resize, and when the content changes its height. */
export function onViewChange(update: () => void): void {
	let frame = 0;
	const schedule = () => {
		frame ||= requestAnimationFrame(() => {
			frame = 0;
			update();
		});
	};
	window.addEventListener('scroll', schedule, { passive: true });
	window.addEventListener('resize', schedule);
	// Its report of the starting size makes the first run.
	new ResizeObserver(schedule).observe(document.querySelector('main')!);
}
