// Fired by `CookieConsent.astro` after a choice is saved; `window.tbConsent` already holds it.
const CONSENT_CHANGE_EVENT = 'tb:consent-change';

export const notifyConsentChange = () => window.dispatchEvent(new Event(CONSENT_CHANGE_EVENT));

// `GtmHead.astro` accepts this version and the one before it.
export const CONSENT_VERSION = 3;

export const hasAnalyticsConsent = () => window.tbConsent?.analytics === true;

export const hasMarketingConsent = () => window.tbConsent?.marketing === true;

// Version 2 was saved under banner texts that did not name the page and button of a click.
export const hasClickSourceConsent = () => hasMarketingConsent() && window.tbConsent!.v >= 3;

export const onConsentChange = (callback: () => void) => window.addEventListener(CONSENT_CHANGE_EVENT, callback);
