import { NEW_TAB_NOTE, newTabAttrs } from '@util/external-links';
import type { CaseStudyData } from './types';

const LOGO = '/images/case-studies/wem-energy/wem-energy-logo-white.svg';
const IMG = '/src/assets/images/case-studies/wem-energy/';

const SHOTS = {
	architecture: IMG + 'wem-1-architecture.webp',
	liveView: IMG + 'wem-2-site-live-view.webp',
	plan: IMG + 'wem-3-battery-plan.webp',
	health: IMG + 'wem-4-battery-health.webp',
	energyFlow: IMG + 'wem-5-energy-flow.webp',
	app: IMG + 'wem-6-mobile-app.webp',
	report: IMG + 'wem-7-monthly-report.webp',
};

const REPORT_CARD = {
	src: IMG + 'wem-help-1-back.webp',
	alt: 'WEM Energy monthly site report in German with settled savings',
	opens: SHOTS.report,
};

const SITE = 'https://www.wem-energy.com/';

// nofollow is agreed for links to the client's site and app.
const clientLink = (href: string, text: string) => {
	const { target, rel } = newTabAttrs(true);
	return `<a href="${href}" target="${target}" rel="nofollow ${rel}">${text}<span class="sr-only">${NEW_TAB_NOTE}</span></a>`;
};

export const data: CaseStudyData = {
	title: 'A battery energy management system on ThingsBoard, earning in under five months',
	pageTitle: 'Battery Energy Management System on ThingsBoard',
	description:
		'WEM Energy built a white-label battery energy management system on ThingsBoard, earning in under five months, with forecasting, trading and a mobile app.',
	pageSlug: 'wem-energy',
	breadcrumb: 'WEM Energy — Smart Energy',
	categories: ['Smart energy'],
	logoColor: '/images/case-studies/color-logos/wem-energy.svg',

	hero: {
		category: 'SMART ENERGY',
		heading: 'A battery energy management system on ThingsBoard, earning in under five months',
		paragraphs: [
			`${clientLink(SITE, 'WEM Energy')} built a hardware-agnostic battery energy management system on ThingsBoard for commercial and industrial sites in Germany and Israel. It forecasts each site’s load and prices, plans what the battery should do and controls it to cut peak grid charges, lower grid fees and trade on electricity markets.`,
			'Founded in November 2023 in Yokneam, Israel, with a German base in Gomaringen near Tübingen, WEM Energy is a team of five that started building on ThingsBoard in February 2026. Its customers are manufacturers, logistics and commercial sites with on-site battery storage, often together with solar. Its first customer battery in Germany had its first fully settled month in July 2026, and the WEM Energy app is on the App Store and Google Play as of November 2026.',
		],
		logo: LOGO,
		logoAlt: 'WEM Energy logo',
		backgroundImage: '/images/case-studies/wem-energy.webp',
	},

	statistics: [
		{ value: 5, prefix: '<', label: 'months from first commit to first settled month' },
		{ value: 5, label: 'people on the WEM Energy team' },
		{ value: 1000, prefix: '~€', label: 'a month from one 250 kWh battery, day-ahead trading only' },
	],

	quote: {
		text: 'Every screen, alarm and report our customers see, we built ourselves. ThingsBoard gave us the ground to build them on: a data model, rule engine and API we could shape around battery storage, running in our own AWS account in Frankfurt and ready to grow from a handful of sites to thousands.',
		author: 'Elad Sertshuk',
		role: 'VP R&D, WEM Energy',
	},

	problem: {
		description:
			'A battery at a German commercial site can earn from several sources at once: peak shaving against the yearly demand charge, grid-fee rules such as atypical grid usage, day-ahead and intraday trading, and balancing. That value only adds up when one system decides every move against all of them, yet many batteries run on fixed timers and leave much of that value unused.',
		challenges: [
			'One plan for every battery move, weighed against peak charges, grid fees and several electricity markets at once.',
			'Hardware from different makers at every site, speaking Modbus TCP, Modbus RTU and SunSpec.',
			'Grid and battery limits that must hold on site, even when the internet connection drops.',
			'Separate views of the same sites for operators, installers and each customer, in English and German.',
			'A five-person team that needed its time for the optimiser, not for building a platform layer.',
		],
		results: [
			'The first customer battery in Germany, about 250 kWh, completed its first fully settled month in July 2026, under five months after the first commit on ThingsBoard.',
			'Trading day-ahead only, it earned its owner about €1,000 a month from July to October 2026, after charging costs and contract fees and before battery wear.',
			`Modelled, after battery wear: 1 MWh of battery earns about €30,000 a year from day-ahead trading alone, and €60,000–85,000 with intraday, balancing and, depending on the site, peak shaving and solar storage. WEM’s optimiser models this on the last 12 months of German market prices, the same model behind the ${clientLink(SITE + 'guides/battery-calculator/', 'battery calculator on its website')}.`,
			'Customers see savings settled at real market prices every month, on the web, in a PDF report and in the app.',
			`The WEM Energy app, built on the ThingsBoard Mobile Application, is live on the ${clientLink('https://apps.apple.com/app/id6831521582', 'App Store')} and ${clientLink('https://play.google.com/store/apps/details?id=com.wemenergy.monitor', 'Google Play')}.`,
			'10 battery sites run on the platform today; WEM plans to grow to up to 3,000 by 2030.',
		],
	},

	power: {
		companyName: 'WEM Energy',
		heading: 'How WEM Energy built its battery energy management system on ThingsBoard',
		intro: ['The screenshots on this page come from WEM Energy’s demo site and show simulated data.'],
		blocks: [
			{
				title: 'Limits that hold on site, even offline',
				text: 'Every site keeps its grid and battery limits, even when the connection drops. A WEM controller on a WAGO PFC200 or PFC300 reads batteries, inverters and meters over Modbus TCP, Modbus RTU and SunSpec, and carries out the plan in real time. One <a href="/docs/pe/connect-iot-devices/">MQTT connection</a> over TLS carries readings up to ThingsBoard and the plan and limits back down.',
				image: SHOTS.architecture,
				imageAlt:
					'WEM Energy architecture: edge controller, ThingsBoard and WEM services on AWS, with readings up and plans down',
				zoom: true,
			},
			{
				title: 'Clean data from mixed hardware',
				text: 'ThingsBoard holds the device model and customer hierarchy. <a href="/docs/pe/user-guide/rule-engine/">Rule chains</a> check every reading, drop impossible values, save the telemetry and raise alarms. Calculated fields roll devices up into site and fleet totals.',
				image: SHOTS.liveView,
				imageAlt: 'WEM Energy demo site: live energy flow of a site',
				zoom: true,
			},
			{
				title: 'One plan against every revenue stream',
				text: 'WEM forecasts each site’s load and prices and plans what the battery should do. Its own serverless services on AWS handle forecasting, the dispatch optimiser, market prices and trading, settlement and monthly reports. They read from and write back to ThingsBoard through the REST API.',
				image: SHOTS.plan,
				imageAlt: 'WEM Energy battery plan for a demo site: prices, charge and discharge, and the day’s trades',
				zoom: true,
			},
			{
				title: 'Battery health and alarms in view',
				text: 'Dashboards show each battery’s health and warranty headroom, and alarms go out by email.',
				image: SHOTS.health,
				imageAlt: 'WEM Energy demo site: battery health and warranty headroom',
				zoom: true,
			},
			{
				title: 'One platform for operators, installers and customers',
				text: 'Operators, installers and each customer get their own view of the same sites. Entity groups and the customer hierarchy map an operator, its installers and their customers. ThingsBoard runs self-managed in WEM’s own AWS account in Frankfurt, which matters to WEM for GDPR and NIS2.',
				image: SHOTS.energyFlow,
				imageAlt: 'WEM Energy demo site: monthly energy flow (Sankey)',
				zoom: true,
			},
			{
				title: 'WEM’s own brand on web, PDF and mobile',
				text: 'Customers get a product that looks and works as WEM’s own. Dashboards run on WEM’s widget library in English and German, light and dark, and monthly PDF reports come in the customer’s language. The WEM Energy app for iOS and Android is built on the white-label ThingsBoard Mobile Application, with WEM’s own native screens on top.',
				image: SHOTS.app,
				imageAlt: 'WEM Energy app built on the ThingsBoard Mobile Application: site overview and today’s battery plan',
				zoom: true,
			},
		],
	},

	help: {
		industryName: 'battery storage companies build energy management systems',
		blocks: [
			{
				title: 'What is a battery energy management system?',
				text: 'WEM Energy’s battery energy management system forecasts each site’s load and prices, plans what the battery should do and controls it to cut peak grid charges, lower grid fees and trade on the electricity markets. It runs on ThingsBoard at commercial and industrial sites in Germany and Israel.',
				images: [
					REPORT_CARD,
					{
						src: IMG + 'wem-help-1-front.webp',
						alt: 'WEM Energy battery plan chart: evening discharge against prices',
						opens: SHOTS.plan,
					},
				],
			},
			{
				title: 'Can you build a BESS energy management system on ThingsBoard?',
				text: 'Yes. ThingsBoard covers the platform layer: device model and customer hierarchy, rule engine, alarms, dashboards, reports and a white-label mobile app. A team adds its own forecasting and optimisation through the REST API, as WEM Energy did with five people.',
				images: [
					{
						src: IMG + 'wem-help-2-back.webp',
						alt: 'WEM services on AWS: forecasting, dispatch optimiser, trading and settlement',
						opens: SHOTS.architecture,
					},
					{
						src: IMG + 'wem-help-2-front.webp',
						alt: 'WEM Energy live site view with solar, battery and grid',
						opens: SHOTS.liveView,
					},
				],
			},
			{
				title: 'How do you connect batteries and inverters from different makers?',
				text: 'WEM Energy does it with a controller on site. The WEM controller reads the batteries, inverters and meters over Modbus TCP, Modbus RTU and SunSpec and talks to ThingsBoard over one MQTT connection with TLS.',
				images: [
					{
						src: IMG + 'wem-help-3-back.webp',
						alt: 'WEM Energy battery health tiles: state of health, cycles, throughput, efficiency',
						opens: SHOTS.health,
					},
					{
						src: IMG + 'wem-help-3-front.webp',
						alt: 'WEM Energy demo site energy flow: PV generation, grid import and the battery',
						opens: SHOTS.energyFlow,
					},
				],
			},
			{
				title: 'Can ThingsBoard be white-labeled for an energy product?',
				text: 'Yes. Dashboards, reports and the mobile app can carry your own brand. WEM Energy ships its own widget library, monthly PDF reports and an iOS and Android app built on the ThingsBoard Mobile Application.',
				images: [
					{ src: IMG + 'wem-help-4-back.webp', alt: 'WEM Energy app home screen for a demo site', opens: SHOTS.app },
					REPORT_CARD,
				],
			},
		],
	},

	contact: {
		companyLogo: LOGO,
		companyLogoAlt: 'WEM Energy logo',
	},
};
