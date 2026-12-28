import { currentSection, listedSections, onViewChange } from '@util/scroll-spy';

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

		const sections = listedSections(this);
		// Marked until a heading is reached. In a tutorial's list it is the open lesson.
		const first = this._current ?? sections[0]?.link;

		onViewChange(() => {
			// Only one of the two lists, for wide and for narrow screens, is shown.
			if (!this.checkVisibility()) return;

			const link = currentSection(sections)?.link ?? first;
			if (link && link !== this._current) this.current = link;
		});
	}
}

customElements.define('starlight-toc', StarlightTOC);
