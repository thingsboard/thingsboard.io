import './scroll-lock.css';

// Shared document scroll-lock for modal layers (dialogs, drawers, lightboxes).
// Hides the page scrollbar while a layer is open and compensates the freed
// scrollbar width on the document, the fixed promo banner, the fixed site
// header, the chat widget and the cookie card so none of them jump.
//
// Locks are per owner; the page unlocks when the last owner releases.

const HTML_LOCK_CLASS = 'tb-scroll-locked';
// Set while the lock pads the page for a classic (non-overlay) scrollbar; `SiteMenu` reads it.
const HTML_COMP_CLASS = 'tb-scroll-compensated';
// Full-width fixed bars padded from the inside to absorb the freed scrollbar
// width. The promo banner sits above the site header; both compensate the same.
const BAR_SELECTORS = ['#promo-banner', 'header.header'];
// Pinned to the right edge by the YourGPT window's variable: that window once loaded, our launcher
// (`YourGptWidget.astro`) and the cookie card (`CookieConsent.astro`).
const PINNED_SELECTOR = '.ygpt-chatbot, #chat-launcher, #cc-main .cm';
const PINNED_POSITION_VAR = '--yourgptChatbotPositionX';

const owners = new Set<string>();
let htmlOriginalPadding = '';
// The pinned elements compensated by the active lock + their pre-lock inline offset. Drained on unlock.
const compensatedPinned: { el: HTMLElement; original: string }[] = [];
// Bars compensated by the active lock + their pre-lock inline padding, so
// unlockScroll restores each exactly. Drained on unlock.
const compensatedBars: { selector: string; original: string }[] = [];
// Callbacks waiting for the page to scroll again. Drained on unlock.
const unlockWaiters: (() => void)[] = [];

// Toggle the transition off around a padding change so the compensation
// applies instantly instead of animating.
function setPaddingInstant(el: HTMLElement, value: string): void {
	el.style.transition = 'none';
	el.style.paddingRight = value;
	requestAnimationFrame(() =>
		requestAnimationFrame(() => {
			el.style.transition = '';
		})
	);
}

// Full-width fixed bar: pad from the inside by the freed scrollbar width so its
// centred/edge content stays put when the page scrollbar disappears. The width
// is also set as `--tb-scrollbar-comp`, for window-wide fixed children that
// don't get this padding (`SiteMenu`). Returns null if the bar is absent.
function compensateBar(selector: string, sw: number): { selector: string; original: string } | null {
	const el = document.querySelector<HTMLElement>(selector);
	if (!el) return null;
	const original = el.style.paddingRight;
	const cur = parseFloat(getComputedStyle(el).paddingRight) || 0;
	setPaddingInstant(el, `${cur + sw}px`);
	el.style.setProperty('--tb-scrollbar-comp', `${sw}px`);
	return { selector, original };
}

function restoreBar(selector: string, original: string): void {
	const el = document.querySelector<HTMLElement>(selector);
	if (!el) return;
	el.style.removeProperty('--tb-scrollbar-comp');
	setPaddingInstant(el, original);
}

export function lockScroll(owner: string): void {
	const alreadyLocked = owners.size > 0;
	owners.add(owner);
	if (alreadyLocked) return;

	const html = document.documentElement;
	const sw = window.innerWidth - html.clientWidth;
	htmlOriginalPadding = html.style.paddingRight;

	// Padding and overflow change together, before the bars below read computed styles: a layout
	// between the two lays the page out a scrollbar narrower and scroll anchoring shifts it.
	html.classList.add(HTML_LOCK_CLASS);

	if (sw > 0) {
		html.style.paddingRight = `${sw}px`;
		html.classList.add(HTML_COMP_CLASS);

		// Full-width fixed bars (promo banner + site header): pad each from the
		// inside; remember the original padding to restore on unlock.
		for (const selector of BAR_SELECTORS) {
			const bar = compensateBar(selector, sw);
			if (bar) compensatedBars.push(bar);
		}

		// The pinned ones sit by a CSS-variable offset — shift that too.
		for (const el of document.querySelectorAll<HTMLElement>(PINNED_SELECTOR)) {
			const original = el.style.getPropertyValue(PINNED_POSITION_VAR);
			const cur = parseFloat(getComputedStyle(el).getPropertyValue(PINNED_POSITION_VAR)) || 0;
			el.style.setProperty(PINNED_POSITION_VAR, `${cur + sw}px`);
			compensatedPinned.push({ el, original });
		}
	}
}

/** Whether an owner not listed in `mine` holds the lock, meaning another layer already covers the page. */
export function lockedByOther(...mine: string[]): boolean {
	for (const owner of owners) if (!mine.includes(owner)) return true;
	return false;
}

export function unlockScroll(owner: string): void {
	if (!owners.delete(owner) || owners.size > 0) return;

	const html = document.documentElement;
	html.classList.remove(HTML_LOCK_CLASS, HTML_COMP_CLASS);
	html.style.paddingRight = htmlOriginalPadding;

	// Restore every bar this lock compensated (drain the list).
	for (const { selector, original } of compensatedBars.splice(0)) {
		restoreBar(selector, original);
	}

	for (const { el, original } of compensatedPinned.splice(0)) {
		if (original) el.style.setProperty(PINNED_POSITION_VAR, original);
		else el.style.removeProperty(PINNED_POSITION_VAR);
	}

	for (const fn of unlockWaiters.splice(0)) fn();
}

/**
 * Runs `fn` once the page scrolls again: now if nothing holds the lock, otherwise on the last unlock.
 * For a smooth scroll after a layer closes, which unlocking mid-scroll would cancel.
 */
export function whenScrollUnlocked(fn: () => void): void {
	if (owners.size === 0) fn();
	else unlockWaiters.push(fn);
}
