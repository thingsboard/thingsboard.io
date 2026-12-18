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
	/** The file's real size. With both set, the image opens full size on click. */
	imageWidth?: number;
	imageHeight?: number;
}

export interface PowerModule {
	label: string;
	title: string;
	text: string;
}

export interface PowerShot {
	src: string;
	alt: string;
	caption: string;
	width: number;
	height: number;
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
	title?: string;
	/** A larger picture to open on click instead of this one, for a card cut from a screenshot. */
	full?: { src: string; width: number; height: number };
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
		blocks: PowerBlock[];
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
		/** Images open on click: `full` when an image has one, the image itself otherwise. */
		zoomImages?: boolean;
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
	logoHeight?: number;
	/** See CaseStudyData.logoIsLightOnDark. */
	logoIsLightOnDark?: boolean;
	backgroundImage: string;
}
