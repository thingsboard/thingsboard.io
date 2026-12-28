/** How far below `landing` a heading already counts as reached, in px. Must be more than `--promo-h`. */
const REACHED_BELOW = 61;

/**
 * Starlight's `starlight-toc` element, except that the current section comes from the positions
 * of the headings, so it is right after any scroll or jump.
 */
export class StarlightTOC extends HTMLElement {
	private _current = this.querySelector<HTMLAnchorElement>('a[aria-current="true"]');

	protected set current(link: HTMLAnchorElement) {
		this._current?.removeAttribute('aria-current');
		link.setAttribute('aria-current', 'true');
		this._current = link;
	}

	constructor() {
		super();

		// A tutorial's list also links to its own tab panels, which are not headings.
		const sections = [...this.querySelectorAll('a')].flatMap((link) => {
			const heading = document.getElementById(decodeURIComponent(link.hash.slice(1)));
			return heading instanceof HTMLHeadingElement ? [{ link, heading }] : [];
		});
		// Marked until a heading is reached. In a tutorial's list it is the open lesson.
		const first = this._current ?? sections[0]?.link;

		const markCurrent = () => {
			// Only one of the two lists, for wide and for narrow screens, is shown.
			if (!this.checkVisibility()) return;

			// Headings in a closed tab or <details> do not count.
			const tops = sections.map(({ heading }) =>
				heading.checkVisibility() ? heading.getBoundingClientRect().top : Infinity
			);
			const lastAbove = (limit: number) => tops.findLastIndex((top) => top <= limit);

			const root = document.documentElement;
			let index: number;
			if (window.scrollY > 0 && window.innerHeight + window.scrollY >= root.scrollHeight - 2) {
				// The end of a page that scrolls. The last headings cannot get to the top.
				index = lastAbove(window.innerHeight);
			} else {
				// Where a click on an entry puts its heading. The next heading can be right under it.
				const landing = parseFloat(getComputedStyle(root).scrollPaddingTop);
				index = tops.findIndex((top) => top >= landing - 1 && top <= landing + REACHED_BELOW);
				if (index < 0) index = lastAbove(landing);
			}

			const link = sections[index]?.link ?? first;
			if (link && link !== this._current) this.current = link;
		};

		let frame = 0;
		const schedule = () => {
			frame ||= requestAnimationFrame(() => {
				frame = 0;
				markCurrent();
			});
		};
		window.addEventListener('scroll', schedule, { passive: true });
		window.addEventListener('resize', schedule);
		// Runs once at the start, then when a tab or a late picture moves the headings.
		new ResizeObserver(schedule).observe(document.querySelector('main')!);
	}
}

customElements.define('starlight-toc', StarlightTOC);
