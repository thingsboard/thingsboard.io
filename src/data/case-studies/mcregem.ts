import type { CaseStudyData } from './types';

const IMG = '/images/case-studies/mcregem/';
const LOGO = IMG + 'mcregem-logo-white.webp';

const SHOTS = {
	hardware: { src: IMG + 'mcregem-1-custom-hardware.webp', width: 1112, height: 316 },
	telemetry: { src: IMG + 'mcregem-2-telemetry-remote-control.webp', width: 1913, height: 943 },
	provisioning: { src: IMG + 'mcregem-3-zero-touch-provisioning.webp', width: 1917, height: 945 },
	dashboards: { src: IMG + 'mcregem-4-dashboards-access.webp', width: 1912, height: 925 },
};

export const data: CaseStudyData = {
	title: 'Remote device management at national scale with ThingsBoard',
	pageTitle: 'Remote Device Management at National Scale',
	description:
		'See how McRegEm built remote device management on ThingsBoard for 13,000+ devices, with zero-touch onboarding and 70% less configuration time per device.',
	pageSlug: 'mcregem',
	breadcrumb: 'McRegEm: Smart Infrastructure',
	categories: ['Smart infrastructure'],
	logoIsLightOnDark: true,

	hero: {
		category: 'SMART INFRASTRUCTURE',
		heading: 'Remote device management at national scale with ThingsBoard',
		paragraphs: [
			'A large European enterprise with an extensive nationwide infrastructure needed a centralized way to monitor and control equipment across its distributed locations. McRegEm implemented a ThingsBoard solution that now manages more than 13,000 devices, deployed nationwide over about four years with zero-touch provisioning and onboarding.',
			'McRegEm is the software partner that implemented the solution. Digicom, a brand of B810 Spa, sold it to the end customer together with the hardware: 4G routers with VoIP features and GPIO.',
		],
		logo: LOGO,
		logoAlt: 'McRegEm logo',
		logoWidth: 400,
		logoHeight: 245,
		backgroundImage: '/images/case-studies/mcregem.webp',
	},

	statistics: [
		{ value: 13000, suffix: '+', label: 'devices managed nationwide' },
		{ value: 70, suffix: '%', label: 'less time to configure each device' },
		{ value: 30, suffix: '%', label: 'fewer manual interventions' },
	],

	quote: {
		text: 'ThingsBoard has enabled us to bring monitoring, remote control and automated onboarding into a single platform supporting more than 13,000 devices. Its flexibility has been particularly valuable in integrating our custom hardware and supporting a nationwide rollout over approximately four years. Zero-touch provisioning has helped us manage this expansion while keeping manual device configuration to a minimum.',
		author: 'Stefano Galzignato',
		role: 'Lift & Network Product Manager, B810 Spa (Digicom)',
	},

	problem: {
		description:
			'The customer needed a unified view of devices and equipment deployed across many locations, with real-time status changes and alarm notifications in a centralized IoT dashboard. As the deployment grew from a few hundred units, registering each new device and configuring its dashboard by hand would add substantial operational work.',
		challenges: [
			'Monitoring of device connectivity, mains power availability and emergency communication equipment, with real-time status changes and alarm notifications.',
			'Remote interaction with custom hardware, including device inputs and outputs.',
			'Automated validation and onboarding instead of registering and configuring each new device by hand.',
			'Differentiated permissions for operators and administrators, and integration with the customer\u2019s authentication environment.',
		],
		results: [
			'More than 13,000 devices managed nationwide, deployed over about four years from an initial few hundred units.',
			'70% less time spent configuring each device, with more than 3,000 new devices a year onboarded automatically during the rollout.',
			'30% fewer manual interventions, thanks to remote troubleshooting and commands.',
			'Real-time alerts and immediate emergency management, with 24/7 telemetry in one monitoring environment.',
		],
	},

	power: {
		companyName: 'McRegEm',
		heading: 'How McRegEm built remote device management on ThingsBoard',
		blocks: [
			{
				title: 'Custom hardware integration',
				text: 'McRegEm integrated custom communication devices, 4G routers with VoIP features and GPIO, with ThingsBoard using <a href="/docs/pe/connect-iot-devices/">MQTT</a> and application-specific messaging. The hardware supports LTE and voice alongside MQTT, so monitoring and control functions run on one common platform.',
				image: SHOTS.hardware.src,
				imageAlt: 'Device view: LTE signal level and RSSI gauges, power and Ethernet status',
				imageWidth: SHOTS.hardware.width,
				imageHeight: SHOTS.hardware.height,
			},
			{
				title: 'Telemetry and remote control',
				text: 'Data ingestion, conversion and <a href="/docs/paas/user-guide/rule-engine/">rule processing</a> support telemetry collection, event handling and device-specific commands. Operators monitor equipment status and remotely actuate <a href="/docs/pe/user-guide/command-and-control/">inputs and outputs</a> through dedicated dashboard functions.',
				image: SHOTS.telemetry.src,
				imageAlt: 'Device dashboard showing connectivity, power status, alarms and telemetry',
				imageWidth: SHOTS.telemetry.width,
				imageHeight: SHOTS.telemetry.height,
			},
			{
				title: 'Zero-touch provisioning',
				text: 'An automated workflow validates authorized devices and assets, provisions them in ThingsBoard and makes newly installed entities available in the relevant dashboards. Platform registration and dashboard population happen automatically as devices are physically installed.',
				image: SHOTS.provisioning.src,
				imageAlt: 'Zone view: map and list of installations',
				imageWidth: SHOTS.provisioning.width,
				imageHeight: SHOTS.provisioning.height,
			},
			{
				title: 'Dashboards and access management',
				text: 'Standard widgets display status information and time-series data, while custom widgets provide hardware-specific functions. Desktop and mobile interfaces support monitoring and interaction. <a href="/docs/pe/user-guide/roles/">Granular permissions</a> manage user and administrator responsibilities, and MFA with OAuth2 integration with Microsoft platforms secures authentication.',
				image: SHOTS.dashboards.src,
				imageAlt: 'Dashboard home page: network overview by operating area',
				imageWidth: SHOTS.dashboards.width,
				imageHeight: SHOTS.dashboards.height,
			},
		],
	},

	help: {
		industryName: 'operators run remote device management at national scale',
		zoomImages: true,
		blocks: [
			{
				title: 'How do you monitor thousands of distributed devices in real time?',
				text: 'With a centralized IoT dashboard fed by 24/7 telemetry. In this project, ThingsBoard tracks device connectivity, mains power availability and emergency communication equipment for more than 13,000 devices, with real-time status changes and alarm notifications.',
				images: [
					{ src: IMG + 'mcregem-help-1-back.webp', alt: 'Signal level gauge widget', full: SHOTS.hardware },
					{ src: IMG + 'mcregem-help-1-front.webp', alt: 'Mains power status widget', full: SHOTS.hardware },
				],
			},
			{
				title: 'How do you onboard thousands of IoT devices without configuring each one?',
				text: 'Automate it: validate each new device and asset against the authorized list, provision it, and add it to the relevant dashboards as soon as it is installed. McRegEm\u2019s zero-touch workflow onboarded more than 3,000 devices a year and cut configuration time per device by 70%.',
				images: [
					{ src: IMG + 'mcregem-help-2-back.webp', alt: 'Operating areas list widget', full: SHOTS.dashboards },
					{ src: IMG + 'mcregem-help-2-front.webp', alt: 'Installations table widget', full: SHOTS.provisioning },
				],
			},
			{
				title: 'Can ThingsBoard work with custom hardware?',
				text: 'Yes. Here, 4G routers with VoIP features and GPIO talk to ThingsBoard over MQTT with application-specific messaging.',
				images: [
					{ src: IMG + 'mcregem-help-3-back.webp', alt: 'Device attributes widget', full: SHOTS.telemetry },
					{ src: IMG + 'mcregem-help-3-front.webp', alt: 'RSSI gauge widget', full: SHOTS.hardware },
				],
			},
			{
				title: 'How many devices can ThingsBoard manage?',
				text: 'This deployment manages more than 13,000 devices, onboarded at over 3,000 a year during the rollout.',
				images: [
					{ src: IMG + 'mcregem-help-4-back.webp', alt: 'Zone map widget with device clusters', full: SHOTS.provisioning },
					{ src: IMG + 'mcregem-help-4-front.webp', alt: 'Ethernet status widget', full: SHOTS.hardware },
				],
			},
		],
	},

	contact: {
		companyLogo: LOGO,
		companyLogoAlt: 'McRegEm logo',
		companyLogoWidth: 400,
		companyLogoHeight: 245,
	},
};
