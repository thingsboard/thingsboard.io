import type { FaqCategory } from '@data/pricing/types';

/** The service's name on the pricing cards, calculators, FAQ and links. */
export const MOBILE_APP_SERVICE_NAME = 'Mobile App as a Service';

/**
 * The Mobile App as a Service offer: what the setup fee and the monthly subscription pay for, what is not
 * included, and what happens without a subscription. One source for the section on /products/mobile/ and the
 * answer in the three pricing FAQs (Cloud, Self-managed, Private Cloud), so the wording cannot drift apart.
 *
 * The add-on cards, the calculators and the Private Cloud plan FAQ read the prices from here too.
 */
const LEAD_WEEKS = '2–3 weeks';

export const MOBILE_APP_SERVICE = {
	monthlyUsd: 99,
	setupFeeUsd: 1000,
	/** The EU Cloud add-on card's prices, in euros. */
	monthlyEur: 95,
	setupFeeEur: 969,
	/** Typical time from kick-off to the first store release. */
	leadWeeks: LEAD_WEEKS,
	leadTime: `${LEAD_WEEKS} after we receive your branding assets and access to your developer accounts`,
	/** Oldest ThingsBoard version a new build supports. The 2.x app needs 4.4. */
	minTbVersion: '4.4',
} as const;

const s = MOBILE_APP_SERVICE;

/** "$1 000": a no-break space between thousands, like the plan cards and calculators. */
export const usd = (amount: number) => `$${amount.toLocaleString('en-US').replace(/,/g, '\u00A0')}`;
export const eur = (amount: number) => `\u20AC${amount.toLocaleString('en-US').replace(/,/g, '\u00A0')}`;

export const MOBILE_APP_SERVICE_CARD_DESCRIPTION = 'Native app built and maintained for you';
export const MOBILE_APP_SERVICE_CARD_TOOLTIP =
	'The ThingsBoard team launches a client-ready mobile app under your brand \u2014 your name, logo, colors, and a fully polished look & feel \u2014 so customers experience your product, not a third-party app.';
export const MOBILE_APP_SERVICE_CALC_TOOLTIP =
	'Native app maintained by the ThingsBoard team for you. Published under your App Store and Google Play accounts and updated for each ThingsBoard release.';

export const MOBILE_APP_SERVICE_PRICE = `${usd(s.monthlyUsd)} per month plus a one-time ${usd(s.setupFeeUsd)} setup fee`;

export const MOBILE_APP_SERVICE_SETUP = [
	'Branding: app name, icon, splash screen, colors and logo',
	'Connection to your ThingsBoard instance: Cloud, Private Cloud or self-managed',
	'Sign-in options: OAuth 2.0, two-factor authentication and QR code login',
	'Push notifications',
	'Publishing to the App Store and Google Play under your own developer accounts',
];

export const MOBILE_APP_SERVICE_SUBSCRIPTION = [
	'New builds for each ThingsBoard release',
	'Updates for the yearly App Store and Google Play requirements, such as the target Android API level and the iOS SDK',
	'Security fixes, released as soon as they are ready',
];

/** Shown after the Custom Development item, which each page renders itself because it carries a link. */
export const MOBILE_APP_SERVICE_NOT_INCLUDED = [
	'Branding changes or other releases you request. We quote them separately.',
	'Developer account fees, paid by you: Apple $99 per year, Google $25 once.',
];

export const MOBILE_APP_SERVICE_WITHOUT_SUBSCRIPTION =
	'The app already installed on your users’ phones keeps working, but we stop publishing new builds. ' +
	'A later ThingsBoard, iOS or Android release can break an old build, and once it falls behind the yearly store ' +
	'requirements, new users may not be able to install it. ' +
	// A one-off update costs the same as the setup fee: one build for the current versions, published once.
	`To bring it up to date, order a one-off update for ${usd(s.setupFeeUsd)}: we update the app for the current ` +
	'ThingsBoard version and store requirements and publish it once to both stores. ' +
	'To keep it working after that, add the monthly subscription.';

/* Short copy for the /products/mobile/ section. The FAQ keeps the full wording above. */

/** "$1 000 setup + $99 /month", for the two-path band and the section's price pill. */
export const MOBILE_APP_SERVICE_PRICE_SHORT = `${usd(s.setupFeeUsd)} setup + ${usd(s.monthlyUsd)} /month`;

export const MOBILE_APP_SERVICE_STEPS = [
	{ title: 'You send', text: 'your branding and access to your developer accounts' },
	{ title: 'We build and publish', text: `first release in ${s.leadWeeks}` },
	{ title: 'We keep it current', text: 'with every ThingsBoard release, store requirement and security fix' },
];

export const MOBILE_APP_SERVICE_WITHOUT_SUBSCRIPTION_SHORT = `The installed app keeps working, but we stop publishing new builds, so a later ThingsBoard, iOS or Android release can break it. A one-off update costs ${usd(s.setupFeeUsd)}.`;

const REQUIREMENTS = [
	{ text: `ThingsBoard ${s.minTbVersion} or later, with the mobile app configured in Mobile Center` },
	{ text: 'On ThingsBoard Cloud, a plan that includes white-labeling: Pilot or higher', cloudOnly: true },
	{ text: 'Your own Apple Developer and Google Play developer accounts' },
];

/** All requirements, for /products/mobile/. The FAQ drops the Cloud-only line outside the Cloud tab. */
export const MOBILE_APP_SERVICE_REQUIREMENTS = REQUIREMENTS.map((r) => r.text);

export const MOBILE_APP_SERVICE_PAGE = '/products/mobile/#white-labeled-app-service';

export type FaqProduct = 'cloud' | 'self-managed' | 'private-cloud';

const FAQ_ID_PREFIX: Record<FaqProduct, string> = {
	cloud: 'tb-cloud',
	'self-managed': 'pe-pay-as-you-go',
	'private-cloud': 'tb-private-cloud',
};

/** FAQ item slugs. The first keeps the id that is live on main, so old links still open it. */
const FAQ_SLUGS = {
	included: 'what-is-included-in-the-white-labeled-mobile-app-add-on',
	setupFee: 'mobile-app-setup-fee',
	subscription: 'mobile-app-subscription',
	notIncluded: 'mobile-app-not-included',
	severalApps: 'mobile-app-several-apps',
	withoutSubscription: 'mobile-app-without-subscription',
	requirements: 'mobile-app-requirements',
	buildYourself: 'mobile-app-build-yourself',
} as const;

/** The id of a FAQ item on a pricing tab, for links from the add-on cards, calculators and other pages. */
export const mobileAppServiceFaqId = (product: FaqProduct, item: keyof typeof FAQ_SLUGS) =>
	`${FAQ_ID_PREFIX[product]}-${FAQ_SLUGS[item]}`;

const list = (items: string[]) => `<ul>${items.map((item) => `<li>${item}</li>`).join('')}</ul>`;

/**
 * The "Mobile App" FAQ category for each pricing tab, next to Trendz and Edge. The first question keeps the id
 * the add-on card's tooltip links to (`faqId` in add-ons.ts).
 */
export function mobileAppServiceFaqCategory(product: FaqProduct): FaqCategory {
	const id = (item: keyof typeof FAQ_SLUGS) => mobileAppServiceFaqId(product, item);
	const requirements = REQUIREMENTS.filter((r) => product === 'cloud' || !r.cloudOnly).map((r) => r.text);
	// The Cloud tab's EU region shows the add-on card in euros; the other amounts stay in US dollars.
	const euPrice =
		product === 'cloud'
			? `<p>With the EU region selected, the add-on is priced in euros: ${eur(s.monthlyEur)} per month plus a one-time ${eur(s.setupFeeEur)} setup fee. Other amounts in this section are in US dollars.</p>`
			: '';
	return {
		id: 'mobileApp',
		label: MOBILE_APP_SERVICE_NAME,
		items: [
			{
				id: id('included'),
				question: `What is included in the ${MOBILE_APP_SERVICE_NAME} add-on?`,
				answer: `<p>Our team builds your branded ThingsBoard mobile app, publishes it to the App Store and Google Play under your own developer accounts, and keeps it working as ThingsBoard, iOS and Android change. The price is ${MOBILE_APP_SERVICE_PRICE} for each app.</p>${euPrice}<p>See <a href="${MOBILE_APP_SERVICE_PAGE}">${MOBILE_APP_SERVICE_NAME}</a> for the full overview.</p>`,
			},
			{
				id: id('setupFee'),
				question: 'What does the one-time setup fee cover?',
				answer: `<p>The ${usd(s.setupFeeUsd)} setup fee covers:</p>${list(MOBILE_APP_SERVICE_SETUP)}<p>The first release typically takes ${s.leadTime}.</p><p><a href="/contact-us/">Contact us</a> to start the setup.</p>`,
			},
			{
				id: id('subscription'),
				question: 'What does the monthly subscription cover?',
				answer: `<p>The ${usd(s.monthlyUsd)} per month subscription covers:</p>${list(MOBILE_APP_SERVICE_SUBSCRIPTION)}`,
			},
			{
				id: id('notIncluded'),
				question: 'What is not included?',
				answer: list([
					'Custom features and screens. Our <a href="/services/development-services/">Custom Development</a> team quotes them separately.',
					...MOBILE_APP_SERVICE_NOT_INCLUDED,
				]),
			},
			{
				id: id('severalApps'),
				question: 'Can I have more than one branded app?',
				answer: `<p>Yes. Each app, for example one per brand or per client, is priced separately: ${usd(s.monthlyUsd)} per month plus a ${usd(s.setupFeeUsd)} setup fee. The Plan Calculator lets you choose the number of apps.</p>`,
			},
			{
				id: id('withoutSubscription'),
				question: 'What happens if I cancel or do not renew the subscription?',
				answer: `<p>${MOBILE_APP_SERVICE_WITHOUT_SUBSCRIPTION}</p>`,
			},
			{
				id: id('requirements'),
				question: 'What do I need to get started?',
				answer: `${list(requirements)}<p><a href="/contact-us/">Contact us</a> to start the setup.</p>`,
			},
			{
				id: id('buildYourself'),
				question: 'Can I build and publish the app myself instead?',
				answer:
					'<p>Yes. The ThingsBoard mobile app is <a href="https://github.com/thingsboard/flutter_thingsboard_app" target="_blank" rel="noopener noreferrer">open source</a>, and the <a href="/docs/mobile/pe/">mobile app docs</a> describe how to customize, build and publish it. The add-on is for teams that prefer us to do it and keep it up to date.</p>',
			},
		],
	};
}
