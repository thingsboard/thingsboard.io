import type { UseCaseData } from './types';

export const data: UseCaseData = {
	title: 'IoT fleet tracking for mining and industrial sites',
	pageTitle: 'IoT Fleet Tracking System',
	description:
		'Track excavators, haul trucks, and other machinery across mining and industrial sites in real time. Catch geofence violations with alarms in the live demo.',
	pageSlug: 'site-fleet-tracking',
	cta: {
		title: 'Launch IoT fleet tracking faster',
		text: 'Start from a ready-made fleet tracking template, or ask our team to build a solution for your vehicles, machines, and sites.',
		button: {
			label: 'Explore fleet tracking templates',
			href: '/iot-hub/solution-templates/?useCases=Fleet+Tracking',
		},
	},
	about: {
		shortText:
			'IoT fleet tracking shows where every vehicle and machine is, what it is doing, and how much fuel it burns. This live demo tracks excavators and haul trucks at a clay mine: loading, unloading, and restricted zones, alerts when a truck leaves the site, and fuel and speed analysis for each machine.',
		longText: [
			'The same setup fits construction sites, quarries, material yards, and forestry operations. Geofencing runs in calculated fields, so you configure zones and alarms without writing code.',
			'<a href="/case-studies/awake/">Awake</a> uses ThingsBoard to manage its rental fleet, including geofencing and multi-channel alerts.',
		],
		demoUrl:
			'https://thingsboard.cloud/dashboard/3b0ab5a0-f838-11f0-a24d-13b2783631c6?publicId=7aa99e80-8acd-11ef-a59e-a9c993dbec14',
		demoButtonId: 'UseCases_FleetTracking_ViewLiveDemo',
	},
	overview: {
		type: 'carousel',
		carouselImages: [
			{
				src: '/src/assets/images/usecases/fleet-tracking/site-fleet-tracking-1.webp',
				alt: 'ThingsBoard mine site dashboard showing excavators and haul trucks on a satellite map with loading, unloading and restricted zones, plus zone, machine and alarm tables',
				title: 'Mine site overview: machine locations, geofenced zones and alarms in ThingsBoard',
				width: 1302,
				height: 689,
			},
			{
				src: '/src/assets/images/usecases/fleet-tracking/site-fleet-tracking-2.webp',
				alt: 'ThingsBoard dashboard for Haul truck A showing fuel consumption, fuel level, speed and load weight, route history playback on the site map, and its alarms',
				title: 'Haul truck A telemetry and route history playback in ThingsBoard',
				width: 1302,
				height: 689,
			},
			{
				src: '/src/assets/images/usecases/fleet-tracking/site-fleet-tracking-3.webp',
				alt: 'ThingsBoard dashboard for unloading zone U1 showing the zone on the site map, the excavator inside it with fuel level and speed, and the zone alarms',
				title: 'Zone U1 view: machines in the zone and their alarms in ThingsBoard',
				width: 1302,
				height: 689,
			},
		],
	},
	solutionStructure: {
		title: 'How IoT fleet tracking works',
		shortText:
			'GPS-enabled excavators and haul trucks send location, fuel level, speed, pressure, and other telemetry to ThingsBoard directly over MQTT or HTTP.',
		longText: [
			'Instead of traditional rule chains, all processing is handled by Calculated Fields, allowing operations teams to configure logic like: zone detection via Geofencing Calculated Fields, fuel burn rate and hydraulic pressure thresholds, speed analysis and usage KPIs, machine state transitions (idle, working, unloading).',
			'All alerts are configured through Alarm Rules, creating a clean, no-code environment that is easy to maintain and adapt across multiple sites.',
		],
		schemeSrc: '/src/assets/schemas/use-case.svg',
		schemeAlt: 'IoT Fleet Tracking solution architecture',
		schemeCaption:
			'IoT Fleet Tracking solution architecture: IoT devices connect via gateways to the cloud for processing, visualization, and automation',
	},
	dashboardStructure: {
		title: 'Fleet tracking dashboard',
		subtitle:
			'The main dashboard shows a satellite view of the site with loading, unloading, and restricted zones, live machine positions, fuel levels, and alarms. From there you open zone and machine dashboards.',
		panels: [
			{
				title: 'Main Overview Dashboard',
				description:
					'This dashboard displays a full satellite map of the mine with real-time overlays for each vehicle. Vehicles are color-coded by zone, while the right panel shows a live machine list with fuel status and operational state. KPIs summarize daily fuel consumption and the number of vehicles in each zone, and a table lists triggered alarms. It enables full operational awareness at a glance.',
				image: '/src/assets/images/usecases/fleet-tracking/site-fleet-tracking-1.webp',
				imageAlt:
					'Main fleet tracking dashboard with vehicle positions and geofencing zones on interactive map',
				imageTitle: 'Main Overview Dashboard',
			},
			{
				title: 'Zone L1 – Loading Area',
				description:
					'Focused on Excavator A, this dashboard tracks its speed, fuel level, and operational alarms. The map shows the loading zone, while the sidebar lists alarms for low fuel and hydraulic pressure. Operators can easily monitor zone-specific performance and address machine-level issues in context.',
				image: '/src/assets/images/usecases/fleet-tracking/zone-l1.webp',
				imageAlt:
					'Loading zone L1 dashboard with Excavator A on the site map and its hydraulic pressure and fuel alarms',
				imageTitle: 'Zone L1 – Loading Area',
			},
			{
				title: 'Zone U1 – Unloading Area',
				description:
					'Displays Excavator B actively working in the unloading area, with its fuel level, speed, and a critical speed limit alarm. Alarms are logged instantly. This dashboard provides quick access to machine status and zone compliance — a key element for high-traffic unloading areas.',
				image: '/src/assets/images/usecases/fleet-tracking/zone-u1.webp',
				imageAlt: 'Unloading zone U1 dashboard with Excavator B on the site map and a speed limit alarm',
				imageTitle: 'Zone U1 – Unloading Area',
			},
			{
				title: 'Zone R1 – Restricted Area',
				description:
					'This screen shows Haul Truck B parked in a restricted zone with a critical overload alarm. The map provides immediate zone context, and the alarm panel flags violations in real time. This visual enforcement helps prevent unsafe operation or zone breaches.',
				image: '/src/assets/images/usecases/fleet-tracking/zone-r1.webp',
				imageAlt: 'Restricted zone R1 dashboard with Haul Truck B on the site map and a critical overload alarm',
				imageTitle: 'Zone R1 – Restricted Area',
			},
			{
				title: 'Excavator B – Machine Dashboard',
				description:
					'A telemetry-rich screen featuring fuel usage, fuel level, pressure, and route playback. Historical data and live metrics provide clear insight into machine performance and workload, while alarm logs support proactive maintenance.',
				image: '/src/assets/images/usecases/fleet-tracking/excavator-b.webp',
				imageAlt: 'Excavator B machine dashboard with position, zone status, and operating metrics',
				imageTitle: 'Excavator B – Machine Dashboard',
			},
			{
				title: 'Haul Truck A – Behavior Dashboard',
				description:
					'Highlights repeated speed limit violations, fuel burn, and load data. The route history is shown with all zone transitions. This enables supervisors to analyze driver behavior, optimize travel paths, and reduce excess wear or unsafe driving.',
				image: '/src/assets/images/usecases/fleet-tracking/haul-truck-a.webp',
				imageAlt: 'Haul Truck A dashboard with fuel, speed, and load charts, route history, and speed limit alarms',
				imageTitle: 'Haul Truck A – Behavior Dashboard',
			},
			{
				title: 'Haul Truck B – Idle & Overload State',
				description:
					'Shows a vehicle in a restricted zone with a 62,000 lb load and no movement. An active overload alarm is triggered. This dashboard is essential for spotting inefficient use of assets or safety violations that need immediate action.',
				image: '/src/assets/images/usecases/fleet-tracking/haul-truck-b.webp',
				imageAlt: 'Haul Truck B dashboard with zero speed, a 62,000 lb load, and a critical overload alarm',
				imageTitle: 'Haul Truck B – Idle & Overload State',
			},
			{
				title: 'Excavator A – Performance Analysis',
				description:
					'Monitors hydraulic pressure, movement, and fuel trends. Alarm logs indicate repeated pressure spikes. Used in tandem with maintenance schedules, this helps detect early signs of mechanical stress.',
				image: '/src/assets/images/usecases/fleet-tracking/excavator-a.webp',
				imageAlt: 'Excavator A dashboard with fuel, speed, and hydraulic pressure charts and repeated pressure alarms',
				imageTitle: 'Excavator A – Performance Analysis',
			},
			{
				title: 'Haul Truck C – Out-of-Zone Alert',
				description:
					'Vehicle is detected outside of the mine’s geofence, triggering a critical perimeter breach alarm. Combined with a low-fuel warning, the system prompts immediate resolution — reducing risk and ensuring operational boundaries are respected.',
				image: '/src/assets/images/usecases/fleet-tracking/haul-truck-c.webp',
				imageAlt: 'Haul Truck C dashboard with the truck outside the mine perimeter and two active alarms',
				imageTitle: 'Haul Truck C – Out-of-Zone Alert',
			},
			{
				title: 'Calculated Fields Panel',
				description:
					'The admin interface shows all backend logic built through calculated fields — fuel formulas, geofence status, machine counters, etc. Everything is visual, editable, and instantly applied to the data model — zero Rule Chains required. This low-code logic layer drastically reduces setup complexity and speeds up scaling across fleets.',
				image: '/src/assets/images/usecases/fleet-tracking/calc-fields.webp',
				imageAlt: 'Calculated fields configuration panel showing zone detection and fleet logic',
				imageTitle: 'Calculated Fields Panel',
			},
		],
		demoUrl:
			'https://thingsboard.cloud/dashboard/3b0ab5a0-f838-11f0-a24d-13b2783631c6?publicId=7aa99e80-8acd-11ef-a59e-a9c993dbec14',
		demoButtonId: 'UseCases_FleetTracking_ViewLiveDemo',
		contactUsId: 'UseCases_FleetTracking_ContactUs',
	},
	applications: {
		title: 'Where IoT fleet tracking is used',
		subtitle: 'The same approach works in mining, construction, material yards, infrastructure projects, and forestry.',
		applications: [
			{
				title: 'Mining & quarrying',
				description:
					'Track machines across loading, transport, and restricted zones using automated alarms and fuel analytics.',
				desktopImage: '/src/assets/images/usecases/fleet-tracking/mining-1.svg',
				imageAlt: 'Pickaxe and rock',
				imageTitle: 'Mining & quarrying',
			},
			{
				title: 'Material yards & dumpsites',
				description:
					'Automate alerts when haul trucks or loaders enter, leave, or overload in processing areas.',
				desktopImage: '/src/assets/images/usecases/fleet-tracking/dumpsites-1.svg',
				imageAlt: 'Material yard',
				imageTitle: 'Material yards & dumpsites',
			},
			{
				title: 'Construction sites',
				description:
					'Monitor heavy machinery in temporary or mobile zones, ensuring route compliance and operational safety.',
				desktopImage: '/src/assets/images/usecases/fleet-tracking/construction-1.svg',
				imageAlt: 'Construction crane',
				imageTitle: 'Construction sites',
			},
			{
				title: 'Infrastructure projects',
				description:
					'Gain visibility over fleet movement across bridges, tunnels, or time-sensitive zones during large-scale builds.',
				desktopImage: '/src/assets/images/usecases/fleet-tracking/infrastructure-1.svg',
				imageAlt: 'Infrastructure project',
				imageTitle: 'Infrastructure projects',
			},
			{
				title: 'Forestry operations',
				description:
					'Use geofencing to protect environmental boundaries and track equipment in remote forest sectors.',
				desktopImage: '/src/assets/images/usecases/fleet-tracking/forest-1.svg',
				imageAlt: 'Trees and logs',
				imageTitle: 'Forestry operations',
			},
		],
	},
	advantages: {
		title: 'Why ThingsBoard for IoT fleet tracking',
		cards: [
			{
				icon: 'tabler:chart-bar',
				color: 'red',
				title: 'Live fleet map',
				description: 'See every excavator and haul truck on a live map with zones, routes, and status.',
				href: '/iot-hub/solution-templates/?useCases=Fleet+Tracking',
				linkText: 'See fleet tracking templates',
			},
			{
				icon: 'tabler:circuit-bulb',
				color: 'green',
				title: 'Geofencing without code',
				description:
					'Detect zone entry and exit with geofencing calculated fields, and alert dispatchers through alarm rules.',
				href: '/docs/pe/user-guide/calculated-fields/geofencing/',
				linkText: 'Learn more about geofencing',
			},
			{
				icon: 'tabler:plug-connected',
				color: 'purple',
				title: 'GPS trackers and telematics',
				description:
					'Connect GPS trackers and telematics units directly over MQTT or HTTP, or from a LoRaWAN or NB-IoT network, and pick pre-integrated trackers in the IoT Hub.',
				href: '/docs/pe/user-guide/connectivity-guide/',
				linkText: 'Learn more about connectivity',
			},
			{
				icon: 'tabler:device-mobile',
				color: 'purple',
				title: 'Fleet status on mobile',
				description: 'Give site managers machine status and alarms on their phones with a ThingsBoard mobile app.',
				href: '/docs/mobile/pe/',
				linkText: 'Learn more about the mobile application',
			},
		],
	},
	faq: [
		{
			id: 'site-fleet-tracking-faq',
			label: 'FAQ',
			items: [
				{
					id: 'how-does-iot-fleet-tracking-work',
					question: 'How does IoT fleet tracking work?',
					answer:
						'<p>Each vehicle carries a GPS tracker that sends its position and sensor data over a cellular network. ThingsBoard shows the fleet on a live map, compares positions with the zones you draw, and alerts your team about events such as zone violations or long idling.</p>',
					defaultOpen: true,
				},
				{
					id: 'can-i-see-all-my-vehicles',
					question: 'Can I see all my vehicles and assets on one map?',
					answer:
						'<p>Yes. Map widgets show live positions and route history for the whole fleet, and you can open any vehicle’s dashboard from the map.</p>',
				},
				{
					id: 'can-i-set-geofences-and-get',
					question: 'Can I set geofences and get alerts when a vehicle leaves a zone?',
					answer:
						'<p>Yes. You draw zones on the map, and geofencing calculated fields detect when a vehicle enters or leaves them. <a href="/docs/pe/user-guide/alarm-rules/">Alarm rules</a> then raise an alarm, and <a href="/docs/pe/user-guide/notifications/">notifications</a> reach the right people.</p>',
				},
				{
					id: 'which-vehicles-and-machines-can-i',
					question: 'Which vehicles and machines can I track?',
					answer:
						'<p>Anything with a GPS tracker or telematics unit, such as trucks, excavators, loaders, cars, or trailers. Trackers connect directly over MQTT or HTTP, or from a LoRaWAN or NB-IoT network, and you can pick pre-integrated trackers in the <a href="/iot-hub/">IoT Hub</a>. Details are in the <a href="/docs/pe/user-guide/connectivity-guide/">connectivity guide</a>.</p>',
				},
				{
					id: 'can-i-try-it-before-installing',
					question: 'Can I try it before installing trackers?',
					answer:
						'<p>Yes. <a href="/iot-hub/solution-templates/?useCases=Fleet+Tracking">Fleet tracking templates</a> start with simulated vehicles, so you can set up zones, alarms, and dashboards first and connect real trackers later.</p>',
				},
			],
		},
	],
	summary: {
		title: 'IoT fleet tracking with ThingsBoard in short',
		text: 'ThingsBoard’s Clay Mine Monitoring Solution sets a new benchmark for no-code industrial IoT. By eliminating Rule Chains and relying solely on calculated fields and alarm rules, it reduces configuration overhead, speeds up deployment, and empowers teams to operate smarter and safer.\n\nThe platform provides everything needed for real-time tracking, performance analysis, geofencing control, and automated alerts — all through a powerful and flexible dashboard layer.\n\nWhether applied to clay mines or other heavy equipment scenarios, this solution offers unmatched operational clarity and scalability.',
		icon: '/src/assets/images/usecases/health-care/summary.svg',
		iconAlt: 'Text summary icon',
	},
};
