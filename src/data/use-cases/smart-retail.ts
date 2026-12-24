import type { UseCaseData } from './types';

export const data: UseCaseData = {
	title: 'Smart retail IoT solution',
	pageTitle: 'Smart Retail IoT Solution',
	description:
		'Monitor chillers, freezers, and smart shelves across stores in real time. Get threshold alarms that protect food quality and see the live demo.',
	pageSlug: 'smart-retail',
	cta: {
		title: 'Launch your smart retail solution faster',
		text: 'Install the Smart retail template for supermarket chains, or ask our team to build a solution for your stores and refrigeration.',
		button: {
			label: 'Get the solution template',
			href: '/iot-hub/solution-templates/smart-retail/',
		},
	},
	about: {
		shortText:
			'Smart retail IoT protects stock and stores. Chillers and freezers stay within range, door and motion sensors report activity, and alarms reach staff before food spoils. ThingsBoard shows every store on one map and lets you drill down to a single freezer.',
		longText: [
			'The <a href="/iot-hub/solution-templates/smart-retail/">Smart retail template</a> gives supermarket chains a ready structure: multi-customer provisioning, floor plans, and device profiles for cold chain, inventory, and security.',
			'<a href="/case-studies/schwarz/">Schwarz Group</a>, one of the largest retailers in the world, unified more than 500,000 IoT devices with ThingsBoard.',
		],
		demoUrl:
			'https://thingsboard.cloud/dashboard/551d4ca0-8b54-11ec-98f9-ff45c37940c6?publicId=4978baf0-8a92-11ec-98f9-ff45c37940c6',
		demoButtonId: 'UseCases_SmartRetail_ViewLiveDemo',
	},
	overview: {
		type: 'carousel',
		carouselImages: [
			{
				src: '/src/assets/images/usecases/smart-retail/smart-retail-1.webp',
				alt:
					'ThingsBoard dashboard displaying supermarket locations and active critical alarms on the map',
				title: 'Overview of supermarket monitoring with critical and major alerts',
				width: 1819,
				height: 966,
			},
			{
				src: '/src/assets/images/usecases/smart-retail/smart-retail-2.webp',
				alt:
					'Critical motion sensor and list of active alarms for Supermarket S1 in ThingsBoard interface',
				title: 'Device and alarm status for Supermarket S1',
				width: 1819,
				height: 966,
			},
			{
				src: '/src/assets/images/usecases/smart-retail/smart-retail-3.webp',
				alt:
					'ThingsBoard interface showing Supermarket S1 floor plan with critical motion sensor alerts and alarm chart',
				title: 'Floor plan of Supermarket S1 with device states and motion sensor data',
				width: 1819,
				height: 966,
			},
			{
				src: '/src/assets/images/usecases/smart-retail/smart-retail-4.webp',
				alt: 'Dashboard view of Supermarket S2 with critical door sensor and major chiller alarm',
				title: 'Device overview and alarms in Supermarket S2',
				width: 1819,
				height: 966,
			},
			{
				src: '/src/assets/images/usecases/smart-retail/smart-retail-5.webp',
				alt: 'Supermarket S2 layout with freezer temperature monitoring and no active alarms',
				title: 'Temperature graph for freezer in Supermarket S2',
				width: 1819,
				height: 966,
			},
			{
				src: '/src/assets/images/usecases/smart-retail/smart-retail-6.webp',
				alt:
					'Critical door sensor and multiple major temperature alarms in Supermarket S3 on ThingsBoard',
				title: 'Supermarket S3 device list and alarm summary',
				width: 1819,
				height: 966,
			},
			{
				src: '/src/assets/images/usecases/smart-retail/smart-retail-7.webp',
				alt:
					'Dashboard showing temperature fluctuations of chiller in Supermarket S3 on ThingsBoard',
				title: 'Supermarket S3 floor plan and temperature trend for chiller',
				width: 1819,
				height: 966,
			},
		],
	},
	solutionStructure: {
		title: 'How a smart retail IoT solution works',
		shortText:
			'Motion sensors, temperature probes, smoke detectors, door sensors, and other devices in supermarkets connect to ThingsBoard directly over MQTT, HTTP, or CoAP, through the IoT Gateway, or from a LoRaWAN network.',
		longText: [
			'All telemetry and event data is collected within ThingsBoard, where it is structured, stored, and processed via the built-in Rule Engine. This enables real-time alarm generation, automation workflows, and configurable notifications to ensure prompt response to anomalies.',
			'Custom dashboards provide visual insights into equipment status, temperature trends, sensor activity, and alarm history. This empowers operators with clear and actionable monitoring across the entire retail network.',
		],
		schemeSrc: '/src/assets/schemas/use-case.svg',
		schemeAlt: 'Smart retail solution architecture',
		schemeCaption:
			'Smart retail solution architecture: IoT devices connect via gateways to the cloud for processing, visualization, and automation',
	},
	dashboardStructure: {
		title: 'Smart retail dashboard',
		subtitle:
			'Dashboards go from a map of all stores down to a single device, so operators see the whole network and the details in one place.',
		panels: [
			{
				title: 'Supermarket map overview state',
				description:
					'This screen provides a global view of all supermarket locations on the map, where each store is marked with a color-coded status icon indicating Normal, Major, or Critical state, and the right-side panel lists all supermarkets with their addresses and current operational status.',
				image: '/src/assets/images/usecases/smart-retail/smart-retail-1.webp',
				imageAlt:
					'Map of San Francisco with three supermarkets in critical state, the supermarket list, and the alarm table',
				imageTitle: 'Supermarket map overview state',
			},
			{
				title: 'Supermarket S1 devices and alarms state',
				description:
					'This dashboard shows Supermarket S1 on the map with its address and current state. The side panel lists its devices with their statuses and all critical and major alarms of the last 7 days. Open the store details to see the floor plan with the real-time positions and statuses of sensors.',
				image: '/src/assets/images/usecases/smart-retail/smart-retail-2.webp',
				imageAlt: 'Supermarket S1 selected on the map, with its device list and alarm table',
				imageTitle: 'Supermarket S1 devices and alarms state',
			},
			{
				title: 'Supermarket S1: motion sensor detail state',
				description:
					'This state focuses on a specific motion sensor in a restricted area, showing its recent movement detection timeline, current critical state, battery level, and alarm log for security monitoring and maintenance control.',
				image: '/src/assets/images/usecases/smart-retail/smart-retail-3.webp',
				imageAlt: 'Supermarket S1 floor plan with the selected motion sensor, its movement chart, and its alarms',
				imageTitle: 'Supermarket S1: motion sensor detail state',
			},
			{
				title: 'Supermarket S2 devices and alarms state',
				description:
					'This view shows Supermarket S2 on the map and lists its devices: a door sensor, a freezer, a chiller, and a smart shelf. The dashboard alerts users about a broken door (critical) and a temperature breach in the chiller (major).',
				image: '/src/assets/images/usecases/smart-retail/smart-retail-4.webp',
				imageAlt:
					'Supermarket S2 selected on the map, with its device list and alarms for the door sensor and the chiller',
				imageTitle: 'Supermarket S2 devices and alarms state',
			},
			{
				title: 'Supermarket S2: freezer temperature monitoring state',
				description:
					'This dashboard monitors the freezer labeled "Meat" in Supermarket S2, displaying the 7-day temperature history, current temperature status in the normal range, and confirming that no alarms were raised during the observed period.',
				image: '/src/assets/images/usecases/smart-retail/smart-retail-5.webp',
				imageAlt: 'Supermarket S2 floor plan with the Meat freezer selected and its seven-day temperature chart',
				imageTitle: 'Supermarket S2: freezer temperature monitoring state',
			},
			{
				title: 'Supermarket S3 devices and alarms state',
				description:
					'This state shows Supermarket S3 on the map and lists its devices with their types and statuses, including a door sensor in critical state and a freezer and a chiller in major state, and offers quick insights into recent alarms.',
				image: '/src/assets/images/usecases/smart-retail/smart-retail-6.webp',
				imageAlt:
					'Supermarket S3 selected on the map, with its device list and alarms for the door sensor, the freezer, and the chiller',
				imageTitle: 'Supermarket S3 devices and alarms state',
			},
			{
				title: 'Supermarket S3: chiller analytics state',
				description:
					'This dashboard visualizes temperature telemetry from the "Milk" chiller in Supermarket S3, where temperature exceeded the major limit of 10°C, resulting in an active unacknowledged high temperature alarm with full context available in the alarm log.',
				image: '/src/assets/images/usecases/smart-retail/smart-retail-7.webp',
				imageAlt:
					'Supermarket S3 floor plan with the Milk chiller selected, its temperature chart, and a high temperature alarm',
				imageTitle: 'Supermarket S3: chiller analytics state',
			},
		],
		demoUrl:
			'https://thingsboard.cloud/dashboard/551d4ca0-8b54-11ec-98f9-ff45c37940c6?publicId=4978baf0-8a92-11ec-98f9-ff45c37940c6',
		demoButtonId: 'UseCases_SmartRetail_ViewLiveDemo',
		contactUsId: 'UseCases_SmartRetail_ContactUs',
	},
	applications: {
		title: 'Where smart retail IoT is used',
		subtitle:
			'The same approach works for pharmacies, convenience stores, cold chain warehouses, cafeterias, and restaurant chains.',
		applications: [
			{
				title: 'Pharmacy chains',
				description:
					'Smart retail solution enables pharmacy networks to ensure safe medication storage by monitoring refrigeration units, maintaining regulatory compliance, and detecting unauthorized access.',
				desktopImage: '/src/assets/images/usecases/smart-retail/pharmacy-1.svg',
				imageAlt: 'Pharmacy',
				imageTitle: 'Pharmacy chains',
			},
			{
				title: 'Convenience stores at fuel stations',
				description:
					'Convenience stores benefit from automated monitoring of refrigeration, security alarms, and predictive maintenance based on real-time telemetry data.',
				desktopImage: '/src/assets/images/usecases/smart-retail/fuel-1.svg',
				imageAlt: 'Fuel station',
				imageTitle: 'Convenience stores at fuel stations',
			},
			{
				title: 'Logistics and cold chain warehouses',
				description:
					'The platform helps logistics operators maintain precise environmental conditions, monitor access points, and comply with food safety standards across their storage facilities.',
				desktopImage: '/src/assets/images/usecases/smart-retail/logistics-1.svg',
				imageAlt: 'Truck with boxes',
				imageTitle: 'Logistics and cold chain warehouses',
			},
			{
				title: 'Hospital cafeterias and institutional kitchens',
				description:
					'Institutional kitchens use smart retail solution to ensure food safety, prevent equipment failures, and optimize stock levels through smart shelf monitoring.',
				desktopImage: '/src/assets/images/usecases/smart-retail/cafeterias-1.svg',
				imageAlt: 'Cafeteria',
				imageTitle: 'Hospital cafeterias and institutional kitchens',
			},
			{
				title: 'Food courts and restaurant chains',
				description:
					'Restaurants and food courts can leverage ThingsBoard to track equipment health, detect fire risks, and monitor access to restricted areas in real time.',
				desktopImage: '/src/assets/images/usecases/smart-retail/court-1.svg',
				imageAlt: 'Food court',
				imageTitle: 'Food courts and restaurant chains',
			},
		],
	},
	advantages: {
		title: 'Why ThingsBoard for smart retail',
		cards: [
			{
				icon: 'tabler:chart-bar',
				color: 'red',
				title: 'Every store on one map',
				description: 'Start from a map of all stores and drill down to a floor plan and a single freezer.',
				href: '/iot-hub/solution-templates/smart-retail/',
				linkText: 'See the Smart retail template',
			},
			{
				icon: 'tabler:circuit-bulb',
				color: 'green',
				title: 'Refrigeration and door alarms',
				description: 'Alert staff when chiller temperature drifts or a freezer door stays open too long.',
				href: '/docs/pe/user-guide/rule-engine/',
				linkText: 'Learn more about data processing',
			},
			{
				icon: 'tabler:building-skyscraper',
				color: 'blue',
				title: 'Multi-customer retail chains',
				description:
					'Provision stores and devices in bulk, and give each chain or franchise access to its own stores only.',
				href: '/docs/pe/concepts/multi-tenancy/',
				linkText: 'Learn more about multi-tenancy',
			},
			{
				icon: 'tabler:server',
				color: 'orange',
				title: 'Proven at retail scale',
				description: 'Schwarz Group unified more than 500,000 IoT devices on ThingsBoard.',
				href: '/case-studies/schwarz/',
				linkText: 'Read the Schwarz Group case study',
			},
		],
	},
	faq: [
		{
			id: 'smart-retail-faq',
			label: 'FAQ',
			items: [
				{
					id: 'how-does-iot-help-in-retail',
					question: 'How does IoT help in retail?',
					answer:
						'<p>Sensors in stores report refrigeration temperatures, door openings, motion, and smoke. ThingsBoard turns those readings into alarms and dashboards, so staff fix problems before stock is lost and managers see every store at a glance.</p>',
					defaultOpen: true,
				},
				{
					id: 'can-i-get-an-alert-when',
					question: 'Can I get an alert when a freezer door is left open?',
					answer:
						'<p>Yes. A door sensor reports when the door opens and closes, and an alarm rule triggers when it stays open longer than you allow.</p>',
				},
				{
					id: 'can-thingsboard-spot-unusual-temperature-patterns',
					question: 'Can ThingsBoard spot unusual temperature patterns, not just threshold breaches?',
					answer:
						'<p>Alarm rules handle thresholds and durations. For pattern-based anomaly detection, for example, a defrost cycle that runs longer than usual, use <a href="/products/trendz/">Trendz Analytics</a>. It adds anomaly detection and forecasting on top of ThingsBoard data.</p>',
				},
				{
					id: 'can-i-see-all-my-stores',
					question: 'Can I see all my stores on one map?',
					answer:
						'<p>Yes. The demo starts with a map of all supermarkets. Click a store to see its devices and alarms, open the store details for its floor plan, then click a device to see its history.</p>',
				},
				{
					id: 'which-store-devices-can-i-connect',
					question: 'Which store devices can I connect?',
					answer:
						'<p>Motion sensors, temperature probes, smoke detectors, door sensors, and refrigeration controllers. They connect directly over MQTT, HTTP, or CoAP, through the ThingsBoard IoT Gateway, or from a LoRaWAN network. For goods in transit, see the <a href="/iot-hub/solution-templates/cold-chain/">Cold chain solution template</a>. Details are in the <a href="/docs/pe/user-guide/connectivity-guide/">connectivity guide</a>.</p>',
				},
				{
					id: 'does-it-work-for-large-retail',
					question: 'Does it work for large retail chains?',
					answer:
						'<p>Yes. <a href="/case-studies/schwarz/">Schwarz Group</a>, one of the largest retailers in the world, unified more than 500,000 IoT devices on ThingsBoard. Each chain or franchise can get access only to its own stores.</p>',
				},
			],
		},
	],
	summary: {
		title: 'Smart retail with ThingsBoard in short',
		text: 'Smart retail solution by ThingsBoard is a comprehensive solution that enables centralized monitoring of store operations, improves safety through automated alarms and incident logging, and reduces costs related to equipment failures and product spoilage. By streamlining incident response and automating routine checks, it also enhances staff efficiency. More than just data visualization, this solution transforms retail infrastructure into an intelligent, predictive, and adaptive environment that drives value for both customers and businesses.',
		icon: '/src/assets/images/usecases/health-care/summary.svg',
		iconAlt: 'Text summary icon',
	},
};
