// Shared TypeScript interfaces for case study pages

export interface StatisticItem {
	value: number;
	prefix?: string;
	suffix?: string;
	decimal?: { value: number; suffix?: string };
	label: string;
}

export interface QuoteData {
	text: string;
	author: string;
	role?: string;
	company?: string;
	photo?: string;
}

export interface PowerBlock {
	title: string;
	text: string | string[];
	listItems?: string[];
	secondText?: string;
	image: string;
	imageAlt: string;
	/** A product screen or diagram worth a closer look: opens full size on click. Leave off for stock photos. */
	zoom?: boolean;
}

export interface PowerModule {
	title: string;
	text: string;
}

export interface PowerShot {
	src: string;
	alt: string;
	caption: string;
}

/** The first shot spans the section, the rest sit side by side under it. */
export interface PowerSubsection {
	title: string;
	shots?: PowerShot[];
	paragraphs?: string[];
}

export interface HelpImage {
	src: string;
	alt: string;
	/** A larger picture to open on click instead of this one, for a card cut from a screenshot. */
	opens?: string;
}

export interface HelpBlock {
	title: string;
	text: string;
	listItems?: string[];
	secondText?: string;
	images: HelpImage[];
}

export interface AwardData {
	image: string;
	imageAlt: string;
	imageWidth?: number;
	imageHeight?: number;
	title: string;
	titleHref?: string;
	description: string;
}

export interface CaseStudyData {
	title: string;
	pageTitle: string;
	description: string;
	pageSlug: string;
	breadcrumb: string;
	categories: string[];
	/**
	 * The company logo already ships light-on-dark artwork (e.g. a shaded
	 * white-on-transparent mark or a tinted SVG). Surfaces that normally
	 * white-flatten logos (catalog card, contact CTA) render it as-is instead.
	 */
	logoIsLightOnDark?: boolean;
	/** The logo in the company's own colours. The catalog card and contact CTA show it on a light plate, in place of the white one. */
	logoColor?: string;

	hero: {
		category: string;
		heading: string;
		paragraphs: string[];
		logo: string;
		logoAlt: string;
		logoWidth?: number;
		logoHeight?: number;
		backgroundImage: string;
	};

	statistics?: StatisticItem[];

	quote?: QuoteData;

	problem: {
		badge?: string;
		description?: string;
		challenges: string[];
		results: string[];
	};

	power: {
		badge?: string;
		companyName: string;
		/** Overrides the default "How ThingsBoard powers {companyName}?" section heading. */
		heading?: string;
		intro?: string[];
		modules?: PowerModule[];
		blocks?: PowerBlock[];
		sections?: PowerSubsection[];
	};

	customerQuote?: QuoteData;

	fullWidthImage?: {
		src: string;
		alt: string;
		width?: number;
		height?: number;
	};

	help: {
		badge?: string;
		industryName: string;
		blocks: HelpBlock[];
	};

	authoredQuote?: QuoteData;

	award?: AwardData;

	contact: {
		companyLogo: string;
		companyLogoAlt: string;
		companyLogoWidth?: number;
		companyLogoHeight?: number;
	};
}

export interface FeaturedCard {
	slug: string;
	category: string;
	title: string;
	description: string;
	logo: string;
	logoAlt: string;
	/** The logo file's size, so the card reserves its box before it loads. */
	logoWidth?: number;
	logoHeight?: number;
	backgroundImage: string;
}

export interface CaseStudyCard {
	slug: string;
	categories: string[];
	title: string;
	description: string;
	logo: string;
	logoAlt: string;
	/** See CaseStudyData.logoIsLightOnDark. */
	logoIsLightOnDark?: boolean;
	/** See CaseStudyData.logoColor. */
	logoColor?: string;
	backgroundImage: string;
}
