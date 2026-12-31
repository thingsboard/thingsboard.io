import type { UseCaseData } from './types';

export const data: UseCaseData = {
	title: 'Air quality monitoring system',
	pageTitle: 'Air Quality Monitoring System',
	description:
		'Track AQI, PM2.5, PM10, and SO₂ across city and industrial sites with an IoT air quality monitoring system. Set threshold alerts and open the live demo.',
	pageSlug: 'air-quality-monitoring',
	cta: {
		title: 'Launch air quality monitoring faster',
		text: 'Install the Air quality monitoring template with automatic AQI calculation, or ask our team to build a solution for your sensor network.',
		button: {
			label: 'Get the solution template',
			href: '/iot-hub/solution-templates/air-quality-index/',
		},
	},
	about: {
		shortText:
			'An air quality monitoring system shows pollution levels across a city or industrial zone in real time. ThingsBoard calculates the AQI from PM2.5, PM10, CO, SO₂, NO₂, and O₃ readings, publishes a public map for residents, and gives administrators a separate view of sensor status and alarms.',
		longText: [
			'This page covers outdoor air pollution. For indoor conditions, see <a href="/use-cases/environment-monitoring/">IoT environmental monitoring</a>.',
			'Alarm rules can raise alarms when the AQI crosses a threshold or a sensor battery runs low.',
		],
		demoUrl:
			'https://thingsboard.cloud/dashboard/ec564620-82b2-11ed-a624-8360a2a6cb0e?publicId=4978baf0-8a92-11ec-98f9-ff45c37940c6',
		demoButtonId: 'UseCases_AirQM_ViewLiveDemo',
	},
	overview: {
		type: 'carousel',
		carouselImages: [
			{
				src: '/src/assets/images/usecases/air-quality/aiq-1.webp',
				alt: 'Map of Los Angeles with AQI values at each sensor location on a ThingsBoard dashboard',
				title: 'AQI map of Los Angeles monitored via ThingsBoard',
				width: 1302,
				height: 699,
			},
			{
				src: '/src/assets/images/usecases/air-quality/aiq-2.webp',
				alt: 'Live PM10 air quality metrics for Beverly Hills on ThingsBoard dashboard',
				title: 'PM10 air quality levels in Beverly Hills displayed in ThingsBoard',
				width: 1302,
				height: 699,
			},
			{
				src: '/src/assets/images/usecases/air-quality/aiq-4.webp',
				alt: 'IoT air quality sensors and alerts visualized on ThingsBoard map dashboard',
				title: 'Live air quality sensors and alerts across LA in ThingsBoard',
				width: 1302,
				height: 699,
			},
			{
				src: '/src/assets/images/usecases/air-quality/aiq-5.webp',
				alt: 'Sensor metrics for Beverly Hills including AQI and battery on ThingsBoard',
				title: 'Sensor data for Beverly Hills – AQI, battery and status',
				width: 1302,
				height: 699,
			},
		],
	},
	solutionStructure: {
		title: 'How an air quality monitoring system works',
		shortText:
			'An <a href="/iot-hub/solution-templates/air-quality-index/">air quality monitoring solution</a> on ThingsBoard uses IoT sensors that collect PM2.5, PM10, CO, SO₂, NO₂, and O₃ readings in real time. Sensors send data directly over MQTT, HTTP, CoAP, or LwM2M, or from LoRaWAN and NB-IoT networks.',
		longText: [
			'Once received by ThingsBoard, the data is processed, stored in a time-series database, and visualized via interactive dashboards. The solution template raises alarms for a low battery or a lost connection, and you can add alarm rules for AQI thresholds.',
		],
		schemeSrc: '/src/assets/schemas/use-case.svg',
		schemeAlt: 'Air quality monitoring solution architecture',
		schemeCaption:
			'Air quality monitoring solution architecture: IoT devices connect via gateways to the cloud for processing, visualization, and automation',
	},
	dashboardStructure: {
		title: 'Air quality monitoring dashboard',
		subtitle:
			'The solution has a public dashboard for residents and an admin dashboard for sensor status, alarms, and settings.',
		panels: [
			{
				title: 'Public dashboard: citywide AQI map state',
				description:
					'Displays all sensor locations with live AQI values. Colored markers reflect pollution levels using EPA standards. Clicking on a location shows its historical AQI trend. This interface makes data easily accessible to users (citizens and city officials) for transparent decision-making.',
				image: '/src/assets/images/usecases/air-quality/aiq-1.webp',
				imageAlt: 'Interactive map showing air quality monitoring stations with AQI indicators',
			},
			{
				title: 'Particulate matter insights: PM10, PM2.5, and more',
				description:
					'Detailed popup with pollutant-specific graphs, current and average levels, and health impact descriptions. These insights allow environmental analysts to evaluate pollutant behavior throughout the day.',
				image: '/src/assets/images/usecases/air-quality/aiq-2.webp',
				imageAlt: 'Individual station dashboard with pollutant readings and trend charts',
			},
			{
				title: 'Dashboard list: access management',
				description:
					'Displays all available dashboards: public for general visibility and administrative for sensor configuration. Separation of access ensures operational control while maintaining public transparency.',
				image: '/src/assets/images/usecases/air-quality/aiq-3.webp',
				imageAlt: 'Dashboard list with the administration and public air quality dashboards and their groups',
			},
			{
				title: 'Admin dashboard: sensor status and map overview state',
				description:
					'The administrator panel shows sensor connectivity, battery status, last AQI readings, and geolocation. This enables rapid identification of sensor issues or local air quality anomalies.',
				image: '/src/assets/images/usecases/air-quality/aiq-4.webp',
				imageAlt:
					'Admin dashboard with a sensor table, a low battery alarm, and sensor markers on a map of Los Angeles',
			},
			{
				title: 'Sensor detail view state',
				description:
					'Shows real-time values for each pollutant, battery trend, historical connection status, and location on the map. It supports deep technical analysis and validation of specific sensor performance.',
				image: '/src/assets/images/usecases/air-quality/aiq-5.webp',
				imageAlt:
					'Beverly Hills sensor details with pollutant readings, battery chart, connection history, and location map',
			},
			{
				title: 'Add sensor interface',
				description:
					'Simple form for registering new sensors with ID, label, and coordinates. This supports fast expansion of the network without any development effort.',
				image: '/src/assets/images/usecases/air-quality/aiq-6.webp',
				imageAlt: 'Add sensor dialog with fields for sensor ID, label, latitude, and longitude',
			},
			{
				title: 'Alarm rule configuration',
				description:
					'Rule editor for triggering alarms based on battery level or lost connectivity. Enables proactive maintenance and ensures data reliability over time.',
				image: '/src/assets/images/usecases/air-quality/aiq-7.webp',
				imageAlt: 'Alarm rules dialog with limits for battery level and lost connection',
			},
		],
		demoUrl:
			'https://thingsboard.cloud/dashboard/ec564620-82b2-11ed-a624-8360a2a6cb0e?publicId=4978baf0-8a92-11ec-98f9-ff45c37940c6',
		demoButtonId: 'UseCases_AirQM_ViewLiveDemo',
		contactUsId: 'UseCases_AirQM_ContactUs',
	},
	applications: {
		title: 'Where air quality monitoring is used',
		subtitle:
			'Cities, industrial zones, transport hubs, schools, and real estate developers use air quality monitoring for health and compliance.',
		applications: [
			{
				title: 'Smart cities',
				description:
					'ThingsBoard enables city authorities to deploy scalable sensor networks and automate air quality alarms, helping protect public health and enforce clean air regulations in real time.',
				desktopImage: '/src/assets/images/usecases/air-quality/cities-1.svg',
				imageAlt: 'Smart city',
				imageTitle: 'Smart cities',
			},
			{
				title: 'Industrial zones',
				description:
					'Manufacturers use ThingsBoard to monitor emissions through customizable dashboards and rule-based automation, ensuring regulatory compliance and minimizing environmental risks.',
				desktopImage: '/src/assets/images/usecases/air-quality/industrial-1.svg',
				imageAlt: 'Industrial zone',
				imageTitle: 'Industrial zones',
			},
			{
				title: 'Transportation & logistics',
				description:
					'Air quality tracking near highways, ports, and airports to assess environmental impact and meet regulations.',
				desktopImage: '/src/assets/images/usecases/air-quality/logistics-1.svg',
				imageAlt: 'Transportation',
				imageTitle: 'Transportation & logistics',
			},
			{
				title: 'Education & research',
				description:
					"Academic institutions benefit from ThingsBoard's real-time data visualization and open API, integrating environmental data into curriculum, research projects, and citizen science initiatives.",
				desktopImage: '/src/assets/images/usecases/air-quality/education-1.svg',
				imageAlt: 'Education',
				imageTitle: 'Education & research',
			},
			{
				title: 'Real estate development',
				description:
					"Developers leverage ThingsBoard's remote monitoring, public dashboards, and analytics to showcase air quality metrics as a selling point for eco-friendly properties.",
				desktopImage: '/src/assets/images/usecases/air-quality/development-1.svg',
				imageAlt: 'Real estate',
				imageTitle: 'Real estate development',
			},
		],
	},
	advantages: {
		title: 'Why ThingsBoard for air quality monitoring',
		cards: [
			{
				icon: 'tabler:chart-bar',
				color: 'red',
				title: 'Public AQI maps',
				description: 'Publish a citywide AQI map for residents and keep a separate admin view of sensors and alarms.',
				href: '/iot-hub/solution-templates/air-quality-index/',
				linkText: 'See the Air quality monitoring template',
			},
			{
				icon: 'tabler:circuit-bulb',
				color: 'green',
				title: 'AQI threshold alerts',
				description: 'Trigger alarms when the AQI or a single pollutant, such as PM2.5 or SO₂, crosses your limit.',
				href: '/docs/pe/user-guide/rule-engine/',
				linkText: 'Learn more about data processing',
			},
			{
				icon: 'tabler:wifi',
				color: 'red',
				title: 'City-wide sensor networks',
				description:
					'Connect air quality sensors directly over MQTT, HTTP, CoAP, or LwM2M, or from a LoRaWAN or NB-IoT network.',
				href: '/docs/pe/user-guide/integrations/',
				linkText: 'Learn more about integrations',
			},
			{
				icon: 'tabler:server',
				color: 'orange',
				title: 'From one district to a whole city',
				description: 'ThingsBoard scales horizontally, so you can add sensors and districts as the network grows.',
				href: '/docs/pe/reference/architecture/microservices/',
				linkText: 'Learn more about scalability',
			},
		],
	},
	faq: [
		{
			id: 'air-quality-monitoring-faq',
			label: 'FAQ',
			items: [
				{
					id: 'what-does-an-air-quality-monitoring',
					question: 'What does an air quality monitoring system measure?',
					answer:
						'<p>Usually particulate matter (PM2.5 and PM10) and gases such as CO, SO₂, NO₂, and O₃. The readings are combined into an Air Quality Index (AQI) that shows at a glance how healthy the air is.</p>',
					defaultOpen: true,
				},
				{
					id: 'can-i-set-alerts-for-pollution',
					question: 'Can I set alerts for pollution thresholds?',
					answer:
						'<p>Yes. Add an alarm rule for the AQI or for a single pollutant and set your own threshold. The <a href="/iot-hub/solution-templates/air-quality-index/">solution template</a> already has rules for low battery and lost connection.</p>',
				},
				{
					id: 'can-residents-see-the-data',
					question: 'Can residents see the data?',
					answer:
						'<p>Yes. The demo includes a public dashboard with a citywide AQI map, separate from the administrator dashboard.</p>',
				},
				{
					id: 'how-do-air-quality-sensors-connect',
					question: 'How do air quality sensors connect?',
					answer:
						'<p>Sensors connect directly over MQTT, HTTP, CoAP, or LwM2M, or from a LoRaWAN or NB-IoT network. You can pick pre-integrated sensors in the <a href="/iot-hub/">IoT Hub</a>. For indoor conditions, see <a href="/use-cases/environment-monitoring/">IoT environmental monitoring</a>.</p>',
				},
			],
		},
	],
	summary: {
		title: 'Air quality monitoring with ThingsBoard in short',
		text: 'ThingsBoard’s air quality monitoring solution offers a scalable, real-time IoT-based platform for environmental intelligence. It connects pollution sensors with cloud dashboards, alarms, and data storage to empower cities, industries, and institutions to act on air quality insights. Its flexibility, open protocol support, and customizable visualization make it ideal for public health, regulatory compliance, and green initiatives.',
		icon: '/src/assets/images/usecases/health-care/summary.svg',
		iconAlt: 'Text summary icon',
	},
};
