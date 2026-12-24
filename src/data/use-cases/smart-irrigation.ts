import type { UseCaseData } from './types';

export const data: UseCaseData = {
	title: 'Smart irrigation solution',
	pageTitle: 'Smart Irrigation with ThingsBoard for Farms and Cities',
	description:
		'Track soil moisture across fields, control irrigation valves remotely, and plan watering schedules from one dashboard. Explore the live demo.',
	pageSlug: 'smart-irrigation',
	cta: {
		title: 'Launch smart irrigation faster',
		text: 'Install the Smart irrigation template with moisture-based control and scheduling, or ask our team to build a solution for your fields.',
		button: {
			label: 'Get the solution template',
			href: '/iot-hub/solution-templates/smart-irrigation/',
		},
	},
	about: {
		shortText:
			'Water scarcity, rising agricultural costs, and the need for sustainable farming have made smart irrigation a necessity. Traditional watering systems often react too slowly, which leads to water overuse and crop stress. ThingsBoard brings the automation and precision that modern agriculture needs.',
		longText: [
			'ThingsBoard collects data from soil and water sensors directly over MQTT, HTTP, or CoAP, or from LoRaWAN and NB-IoT networks in remote fields. Farmers monitor soil conditions, get threshold-based alarms, and automate irrigation with rule chains, so water goes where and when it’s needed.',
			'From small farms to enterprise-scale agricultural operations, ThingsBoard scales effortlessly thanks to its edge computing capabilities, multi-tenant model, and rich dashboard customization. It empowers agribusinesses to implement smart irrigation that not only conserves water and boosts yield, but also reduces manual labor, improves traceability, and aligns with long-term sustainability goals.',
		],
		demoUrl:
			'https://thingsboard.cloud/dashboard/a4640cc0-8fa9-11ef-baa8-4521077809fd?publicId=7aa99e80-8acd-11ef-a59e-a9c993dbec14',
		demoButtonId: 'UseCases_SmartIrrigation_ViewLiveDemo',
	},
	overview: {
		type: 'carousel',
		carouselImages: [
			{
				src: '/src/assets/images/usecases/smart-irrigation/smart-irrigation-1.webp',
				alt: 'Satellite view of crop fields with real-time moisture levels and chart in ThingsBoard',
				title: 'Soil moisture monitoring for wheat and corn fields using ThingsBoard',
				width: 1302,
				height: 699,
			},
			{
				src: '/src/assets/images/usecases/smart-irrigation/smart-irrigation-2.webp',
				alt: 'Field configuration form for setting crop type and moisture range in ThingsBoard',
				title: 'Add a new field and define crop type and soil moisture thresholds',
				width: 1302,
				height: 699,
			},
			{
				src: '/src/assets/images/usecases/smart-irrigation/smart-irrigation-4.webp',
				alt: 'Dashboard showing irrigation status, alarms, field map, and moisture statistics in ThingsBoard',
				title: 'Irrigation and soil monitoring dashboard for smart agriculture',
				width: 1302,
				height: 699,
			},
			{
				src: '/src/assets/images/usecases/smart-irrigation/smart-irrigation-7.webp',
				alt: 'Active and cleared alarms for soil moisture and battery levels in ThingsBoard',
				title: 'View and manage critical alerts from field sensors in the irrigation system',
				width: 1302,
				height: 699,
			},
		],
	},
	solutionStructure: {
		title: 'How a smart irrigation system works',
		shortText:
			'In the <a href="/iot-hub/solution-templates/smart-irrigation/">smart irrigation solution template</a>, soil moisture sensors and water meters in each field zone collect moisture, temperature, and water flow. They send data directly over MQTT, HTTP, or CoAP, or from a LoRaWAN or NB-IoT network.',
		longText: [
			'ThingsBoard stores the data, processes it in the rule engine, and shows it on dashboards. When a threshold is crossed, for example, low soil moisture, the platform can start irrigation or notify staff.',
			'With flexible device provisioning, edge processing, and a multi-tenant architecture, ThingsBoard scales seamlessly from small farms to enterprise operations, supporting both manual oversight and fully automated control.',
		],
		schemeSrc: '/src/assets/schemas/use-case.svg',
		schemeAlt: 'Smart irrigation solution architecture',
		schemeCaption:
			'Smart irrigation solution architecture: IoT devices connect via gateways to the cloud for processing, visualization, and automation',
	},
	dashboardStructure: {
		title: 'Smart irrigation dashboard',
		subtitle:
			'The dashboard shows fields on a map, sensor panels, irrigation schedules, and alarms, so you can decide quickly and use water efficiently.',
		panels: [
			{
				title: 'Field overview dashboard state',
				description:
					'This high-level map displays all monitored fields and their average moisture levels in real time. It includes interactive polygons that represent specific fields, labeled with crop types and live sensor values. This allows operators to instantly assess field health. Visualizing field data geographically accelerates decision-making and localizes issues within seconds.',
				image: '/src/assets/images/usecases/smart-irrigation/smart-irrigation-1.webp',
				imageAlt:
					'Interactive field map showing irrigation zones with moisture and status indicators',
			},
			{
				title: 'Add field',
				description:
					'This interface allows users to add new fields, define crop types, and set individual soil moisture thresholds. These values are used to trigger automated irrigation actions or alarms. Custom moisture thresholds per field help tailor irrigation plans to specific crop needs, increasing efficiency.',
				image: '/src/assets/images/usecases/smart-irrigation/smart-irrigation-2.webp',
				imageAlt: 'Add field dialog with field name, label, crop type, and moisture thresholds',
			},
			{
				title: 'Edit field',
				description:
					'Users can edit field parameters, update crop labels, and reconfigure map boundaries using a visual map editor. This ensures that geospatial information is always accurate and actionable. Accurate geolocation enhances field-specific analytics and irrigation zoning precision.',
				image: '/src/assets/images/usecases/smart-irrigation/smart-irrigation-3.webp',
				imageAlt: 'Edit field dialog with crop type, moisture thresholds, and the field boundary on a map',
			},
			{
				title: 'SI Field 1 dashboard with sensor data and irrigation logs',
				description:
					'Displays real-time soil moisture readings from all sensors, average moisture levels, water consumption, alarms, and detailed irrigation task logs. Combining sensor data and water logs offers a complete view for effective irrigation planning and validation.',
				image: '/src/assets/images/usecases/smart-irrigation/smart-irrigation-4.webp',
				imageAlt:
					'Dashboard of one wheat field with its irrigation schedule, moisture sensors, map, irrigation tasks, and moisture and consumption chart',
			},
			{
				title: 'Add new sensor',
				description:
					'Quickly integrate a new sensor by assigning a name and label, seamlessly extending system coverage as your infrastructure grows. Easy sensor addition supports scalability and fast deployment across multiple zones.',
				image: '/src/assets/images/usecases/smart-irrigation/smart-irrigation-5.webp',
				imageAlt: 'Add moisture sensor dialog with sensor name and label',
			},
			{
				title: 'Create irrigation schedule',
				description:
					'Users can define irrigation conditions such as start time, repetition, water volume, and stop rules (e.g., water volume or duration). The system then triggers irrigation commands automatically. Automating irrigation based on real thresholds reduces human error and conserves water.',
				image: '/src/assets/images/usecases/smart-irrigation/smart-irrigation-6.webp',
				imageAlt: 'Create irrigation schedule dialog with start date and time, stop condition, and repeat option',
			},
			{
				title: 'Alarm monitoring panel',
				description:
					'This view aggregates all critical and warning-level alarms related to soil moisture and device health, helping users quickly react to anomalies. Centralized alarm management ensures prompt responses to avoid crop stress or system failures.',
				image: '/src/assets/images/usecases/smart-irrigation/smart-irrigation-7.webp',
				imageAlt: 'Alarm list with critical low moisture alarms and low battery warnings',
			},
			{
				title: 'SI Field 2 dashboard state',
				description:
					'Similar to the first field dashboard, this view provides detailed monitoring for another crop zone (corn), showcasing ThingsBoard’s multi-field, multi-crop support. Supporting multiple field dashboards promotes centralized yet granular monitoring for large-scale operations.',
				image: '/src/assets/images/usecases/smart-irrigation/smart-irrigation-8.webp',
				imageAlt:
					'Dashboard of one corn field with five major alarms, its irrigation schedule, moisture sensors, map, and irrigation tasks',
			},
		],
		demoUrl:
			'https://thingsboard.cloud/dashboard/a4640cc0-8fa9-11ef-baa8-4521077809fd?publicId=7aa99e80-8acd-11ef-a59e-a9c993dbec14',
		demoButtonId: 'UseCases_SmartIrrigation_ViewLiveDemo',
		contactUsId: 'UseCases_SmartIrrigation_ContactUs',
	},
	applications: {
		title: 'Where smart irrigation is used',
		subtitle:
			'Smart irrigation powered by ThingsBoard can be deployed across a wide range of agricultural, municipal, and commercial environments where efficient water management is essential.',
		applications: [
			{
				title: 'Precision agriculture',
				description:
					'Covers the need for data-driven water management by providing real-time moisture analytics, alarming, and automated irrigation, improving crop yield while reducing resource waste.',
				desktopImage: '/src/assets/images/usecases/smart-irrigation/agriculture-1.svg',
				imageAlt: 'Farm field',
				imageTitle: 'Precision agriculture',
			},
			{
				title: 'Smart greenhouses',
				description:
					'Fulfills the demand for microclimate-based watering by supporting multi-zone sensor management and conditional scheduling, ensuring healthy plant growth with minimal manual intervention.',
				desktopImage: '/src/assets/images/usecases/smart-irrigation/greenhouse-1.svg',
				imageAlt: 'Greenhouse',
				imageTitle: 'Smart greenhouses',
			},
			{
				title: 'Municipal parks & landscaping',
				description:
					'Solves the challenge of wide-area water efficiency by offering centralized dashboard control, alarm notifications, and device management for public green spaces.',
				desktopImage: '/src/assets/images/usecases/smart-irrigation/parks-1.svg',
				imageAlt: 'Park',
				imageTitle: 'Municipal parks & landscaping',
			},
			{
				title: 'Golf courses & sports fields',
				description:
					'Addresses the requirement for uniform turf quality with zone-specific moisture monitoring, historical analytics, and rule-based irrigation triggers to maintain optimal soil conditions.',
				desktopImage: '/src/assets/images/usecases/smart-irrigation/fields-1.svg',
				imageAlt: 'Golf course',
				imageTitle: 'Golf courses & sports fields',
			},
			{
				title: 'Agri-Tech research & experimental farms',
				description:
					'Meets the need for accurate environmental data collection and testing flexibility by enabling detailed telemetry tracking, custom rule chains, and rapid integration of new devices.',
				desktopImage: '/src/assets/images/usecases/smart-irrigation/research-1.svg',
				imageAlt: 'Research farm',
				imageTitle: 'Agri-Tech research & experimental farms',
			},
		],
	},
	advantages: {
		title: 'Why ThingsBoard for smart irrigation',
		cards: [
			{
				icon: 'tabler:circuit-bulb',
				color: 'green',
				title: 'Moisture-based irrigation',
				description:
					'Start irrigation automatically when soil moisture drops below your threshold, or follow a schedule for each field.',
				href: '/iot-hub/solution-templates/smart-irrigation/',
				linkText: 'See the Smart irrigation template',
			},
			{
				icon: 'tabler:chart-bar',
				color: 'red',
				title: 'Field-level water analytics',
				description: 'Track soil moisture and water use for every field zone and compare fields over time.',
				href: '/docs/pe/concepts/data-visualization/',
				linkText: 'Learn more about data visualization',
			},
			{
				icon: 'tabler:wifi',
				color: 'red',
				title: 'LoRaWAN field sensors',
				description:
					'Connect soil moisture sensors and water meters directly over MQTT, HTTP, or CoAP, or from a LoRaWAN or NB-IoT network.',
				href: '/docs/pe/user-guide/integrations/',
				linkText: 'Learn more about integrations',
			},
			{
				icon: 'tabler:building-skyscraper',
				color: 'blue',
				title: 'From one farm to many sites',
				description: 'Manage farms, parks, and greenhouses as separate customers in one tenant.',
				href: '/docs/pe/concepts/multi-tenancy/',
				linkText: 'Learn more about multi-tenancy',
			},
		],
	},
	faq: [
		{
			id: 'smart-irrigation-faq',
			label: 'FAQ',
			items: [
				{
					id: 'how-does-a-smart-irrigation-system',
					question: 'How does a smart irrigation system work?',
					answer:
						'<p>Soil moisture sensors and water meters in each field zone send readings to ThingsBoard. When moisture drops below your threshold, the platform can start irrigation automatically or notify staff, and it logs how much water each zone used.</p>',
					defaultOpen: true,
				},
				{
					id: 'can-i-schedule-irrigation',
					question: 'Can I schedule irrigation?',
					answer:
						'<p>Yes. The <a href="/iot-hub/solution-templates/smart-irrigation/">solution template</a> lets you create irrigation schedules for each field alongside automatic, moisture-based control.</p>',
				},
				{
					id: 'which-sensors-and-valves-can-i',
					question: 'Which sensors and valves can I connect?',
					answer:
						'<p>Soil moisture sensors, water meters, and valve controllers connect directly over MQTT, HTTP, or CoAP, or from a LoRaWAN or NB-IoT network for remote fields. <a href="/case-studies/seymour-ag-instruments/">Seymour Ag Instruments</a> connects its soil probes and irrigation controllers to ThingsBoard and helps growers use 20–40% less irrigation water. For storage and greenhouses, see <a href="/use-cases/smart-farming/">smart farming</a>.</p>',
				},
			],
		},
	],
	summary: {
		title: 'Smart irrigation with ThingsBoard in short',
		text: 'The smart irrigation solution built on ThingsBoard empowers users to manage irrigation processes intelligently, reduce water waste, and maintain crop health with precision. Leveraging real-time data collection, powerful automation, and rich visualizations, it enables scalable deployments across diverse sectors—from agriculture to urban landscapes. With its flexible architecture and low-code configurability, the solution can be rapidly deployed, customized, and expanded as needs grow.',
		icon: '/src/assets/images/usecases/health-care/summary.svg',
		iconAlt: 'Text summary icon',
	},
};
