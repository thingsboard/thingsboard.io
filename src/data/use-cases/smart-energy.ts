import type { UseCaseData } from './types';

export const data: UseCaseData = {
	title: 'IoT energy monitoring system',
	pageTitle: 'IoT Energy Monitoring System',
	description:
		'Set up IoT energy monitoring across buildings and sites. Track consumption in real time, catch voltage anomalies with alarms, and open the live demo.',
	pageSlug: 'smart-energy',
	cta: {
		title: 'Build your energy monitoring system faster',
		text: 'Start from ready-made energy templates in the IoT Hub, or ask our team to build an energy monitoring solution for your meters and buildings.',
		button: {
			label: 'Explore energy templates',
			href: '/iot-hub/solution-templates/?categories=Energy',
		},
	},
	about: {
		shortText:
			'IoT energy monitoring shows where energy goes in your buildings, floor by floor and meter by meter. ThingsBoard collects voltage, current, frequency, and consumption from smart and Modbus meters, alerts your team to anomalies, and turns the data into reports that help you cut costs.',
		longText: [
			'<strong>What an energy monitoring system tracks.</strong> At the meter level, voltage, current, frequency, and consumption. At the building level, totals per floor or area, peaks, and trends over time. The live demo shows a three-floor building with a meter on each floor.',
			'For generation and storage, see <a href="/use-cases/scada-energy-management/">SCADA energy management</a>. Energy meter maker <a href="/case-studies/circutor/">Circutor</a> and <a href="/case-studies/energroup/">EnerGroup</a> build their energy products on ThingsBoard.',
		],
		demoUrl:
			'https://thingsboard.cloud/dashboard/d6a89f80-cc6e-11f1-8752-fd5e7804cfb4?publicId=7aa99e80-8acd-11ef-a59e-a9c993dbec14',
		demoButtonId: 'UseCases_SmartEnergy_ViewLiveDemo',
	},
	overview: {
		type: 'comparison',
		baseImage: '/src/assets/images/usecases/smart-energy/smart-energy-1.webp',
		baseImageAlt: 'ThingsBoard dashboard in light theme showing energy data from smart meters',
		baseImageTitle:
			'Smart energy monitoring dashboard in light mode: real-time voltage, amperage, consumption, and critical alarms for three smart meters',
		overlayImage: '/src/assets/images/usecases/smart-energy/smart-energy-2.webp',
		overlayImageAlt: 'ThingsBoard dashboard in dark theme with smart meter data visualization',
		overlayImageTitle:
			'Smart energy monitoring in dark mode: ThingsBoard interface displaying real-time metrics and alarm conditions',
	},
	solutionStructure: {
		title: 'How an IoT energy monitoring system works',
		shortText:
			'ThingsBoard collects energy data from smart meters and industrial Modbus meters across your facilities.',
		longText: [
			'Smart meters send data directly over MQTT, HTTP, CoAP, or LwM2M. Modbus meters connect through the ThingsBoard IoT Gateway, which forwards their readings over MQTT. Meters on LoRaWAN or NB-IoT networks come in from the network server.',
			'ThingsBoard manages devices and users and processes data in real time with the rule engine. Dashboards and the mobile app show energy use, alarms, and performance metrics in one place.',
		],
		schemeSrc: '/src/assets/schemas/smart-energy.svg',
		schemeAlt:
			'Smart energy solution architecture: devices connect via protocols and gateways to ThingsBoard for alarms, dashboards, notifications, and data lakes',
		schemeCaption:
			'Smart energy solution architecture: devices connect via protocols and gateways to ThingsBoard for processing, visualization, and automation',
	},
	benefits: {
		badge: 'Why monitor energy with IoT',
		title: 'Benefits of IoT energy monitoring',
		subtitle: 'What businesses, facility managers, and technical teams get from automated energy monitoring.',
		benefits: [
			{
				title: 'Failure detection and risk mitigation',
				description:
					'Real-time monitoring detects unusual patterns that may signal potential system failures, helping reduce risks and prevent downtime.',
			},
			{
				title: 'Dynamic energy optimization',
				description:
					'IoT-powered energy systems automatically adjust consumption based on time of day, weather, or pricing factors, improving efficiency and occupant comfort.',
			},
			{
				title: 'Centralized monitoring and control',
				description:
					'A unified platform enables centralized oversight of energy usage across multiple facilities, simplifying management and enhancing visibility.',
			},
			{
				title: 'Increased energy efficiency',
				description:
					'IoT sensors track detailed consumption patterns by device or system, allowing identification of inefficiencies and driving smarter energy use.',
			},
			{
				title: 'Sustainability and cost savings',
				description:
					'Continuous monitoring and automation help reduce operational costs and maintenance needs, supporting long-term sustainability goals.',
			},
			{
				title: 'Regulatory compliance',
				description:
					'Automated tracking and reporting features make it easier to meet energy regulations and environmental standards.',
			},
		],
	},
	dashboardStructure: {
		title: 'Energy monitoring dashboard',
		subtitle:
			'The live dashboard shows data from several smart meters, with alarms on voltage thresholds. Click a meter or an alarm to open the meter details. You can export the dashboard from the demo and import it into your own ThingsBoard instance.',
		panels: [
			{
				title: 'Smart energy state',
				description:
					'This unified dashboard provides a comprehensive real-time view of voltage, amperage, frequency, and energy consumption across all three floors. Operators can monitor Smart Meters A, B, and C, analyze, compare performance, and detect anomalies instantly. Alarm widgets notify users about critical events like low or high voltage, while interactive charts and tables offer full control and insight — all from a single interface.',
				image: '/src/assets/images/usecases/smart-energy/smart-energy-1.webp',
				imageAlt: 'ThingsBoard dashboard in light theme showing energy data from smart meters',
				imageTitle:
					'Smart energy monitoring dashboard in light mode: real-time voltage, amperage, consumption, and critical alarms for three smart meters',
			},
			{
				title: 'Smart Meter A — 1st Floor state',
				description:
					'Voltage, frequency, amperage, and consumption for the first floor. Real-time charts show supply instability, and a weekly graph shows how consumption changes. A critical high-voltage alarm is active.',
				image: '/src/assets/images/usecases/smart-energy/smart-energy-3.webp',
				imageAlt:
					'Smart Meter A dashboard on the 1st floor showing voltage, frequency, amperage, and energy consumption',
				imageTitle:
					'Smart Meter A on the 1st floor: real-time monitoring of voltage, frequency, current and weekly energy usage with one active high voltage alarm',
			},
			{
				title: 'Smart Meter B — 2nd Floor state',
				description:
					'Live voltage, frequency, amperage, and consumption for the second floor, with a weekly consumption graph. No alarms are active, so this view shows normal operation.',
				image: '/src/assets/images/usecases/smart-energy/smart-energy-4.webp',
				imageAlt:
					'Smart Meter B dashboard on the 2nd floor with energy data and real-time frequency',
				imageTitle:
					'Smart Meter B on the 2nd floor: displays live voltage, frequency, amperage and energy consumption. No active alarms detected',
			},
			{
				title: 'Smart Meter C — 3rd Floor state',
				description:
					'Readings for the third floor with an unacknowledged low-voltage alarm next to the voltage chart. Operators can review and acknowledge the alarm from the dashboard.',
				image: '/src/assets/images/usecases/smart-energy/smart-energy-5.webp',
				imageAlt:
					'Smart Meter C dashboard on the 3rd floor showing real-time energy metrics and critical alarm',
				imageTitle:
					'Smart Meter C on the 3rd floor: visualization of voltage, frequency, current and consumption, with one unacknowledged low voltage alarm',
			},
			{
				title: 'Theme toggle mode',
				description:
					'With a single click on the theme icon in the top right corner, users can switch between light and dark modes. This flexibility enhances user comfort in various lighting conditions, improves focus, and reduces eye strain — especially during night shifts or long monitoring sessions. The dark theme preserves full dashboard functionality, including charts, alerts, and controls.',
				image: '/src/assets/images/usecases/smart-energy/smart-energy-2.webp',
				imageAlt: 'ThingsBoard dashboard in dark theme with smart meter data visualization',
				imageTitle:
					'Smart energy monitoring in dark mode: ThingsBoard interface displaying real-time metrics and alarm conditions',
			},
		],
		demoUrl:
			'https://thingsboard.cloud/dashboard/d6a89f80-cc6e-11f1-8752-fd5e7804cfb4?publicId=7aa99e80-8acd-11ef-a59e-a9c993dbec14',
		demoButtonId: 'UseCases_SmartEnergy_ViewLiveDemo',
		contactUsId: 'UseCases_SmartEnergy_ContactUs',
	},
	applications: {
		title: 'Where energy monitoring is used',
		subtitle: 'Factories, offices, campuses, data centers, and retail chains use energy monitoring to cut costs.',
		applications: [
			{
				title: 'Industrial facilities and factories',
				description:
					'Tracking energy usage of heavy machinery, identifying inefficiencies, and improving power distribution for safer and more cost-effective production processes.',
				desktopImage: '/src/assets/images/usecases/smart-energy/factory-1.svg',
				imageAlt: 'Factory',
				imageTitle: 'Industrial facilities and factories',
			},
			{
				title: 'Commercial buildings and offices',
				description:
					'Optimizing HVAC, lighting, and equipment usage across floors and departments, with real-time monitoring to reduce energy waste and operational costs.',
				desktopImage: '/src/assets/images/usecases/smart-energy/buildings-1.svg',
				imageAlt: 'Buildings',
				imageTitle: 'Commercial buildings and offices',
			},
			{
				title: 'Educational institutions and campuses',
				description:
					'Controlling power consumption in classrooms, labs, and dormitories, scheduling energy use based on occupancy, and ensuring sustainability targets are met.',
				desktopImage: '/src/assets/images/usecases/smart-energy/education-1.svg',
				imageAlt: 'School',
				imageTitle: 'Educational institutions and campuses',
			},
			{
				title: 'Data centers',
				description:
					'Maintaining stable voltage, temperature, and load balancing to ensure uninterrupted operations while reducing electricity consumption and cooling costs.',
				desktopImage: '/src/assets/images/usecases/smart-energy/data-centers-1.svg',
				imageAlt: 'Data centers',
				imageTitle: 'Data centers',
			},
			{
				title: 'Shopping malls and retail chains',
				description:
					'Monitoring energy usage across multiple locations, managing peak hours, and controlling lighting and HVAC systems automatically for higher efficiency.',
				desktopImage: '/src/assets/images/usecases/smart-energy/malls-1.svg',
				imageAlt: 'Mall',
				imageTitle: 'Shopping malls and retail chains',
			},
		],
	},
	advantages: {
		title: 'Why ThingsBoard for energy monitoring',
		cards: [
			{
				icon: 'tabler:chart-bar',
				color: 'red',
				title: 'Energy monitoring by floor and meter',
				description:
					'See voltage, current, and consumption for every meter, and compare floors, buildings, and sites on one dashboard.',
				href: '/iot-hub/solution-templates/?categories=Energy',
				linkText: 'See energy templates',
			},
			{
				icon: 'tabler:plug-connected',
				color: 'purple',
				title: 'Smart and Modbus meters',
				description:
					'Connect smart meters directly over MQTT, HTTP, CoAP, or LwM2M, industrial Modbus meters through the IoT Gateway, and EV chargers over OCPP.',
				href: '/docs/pe/user-guide/connectivity-guide/',
				linkText: 'Learn more about connectivity',
			},
			{
				icon: 'tabler:circuit-bulb',
				color: 'green',
				title: 'Anomaly alerts and energy KPIs',
				description:
					'Catch voltage anomalies with alarm rules and calculate indicators such as energy per unit produced.',
				href: '/docs/pe/user-guide/rule-engine/',
				linkText: 'Learn more about data processing',
			},
			{
				icon: 'tabler:device-mobile',
				color: 'purple',
				title: 'Energy data on mobile',
				description:
					'Give facility managers live consumption and alarms in a mobile app built with the Mobile Application Builder.',
				href: '/docs/mobile/pe/',
				linkText: 'Learn more about the mobile application',
			},
		],
	},
	faq: [
		{
			id: 'smart-energy-faq',
			label: 'FAQ',
			items: [
				{
					id: 'what-is-energy-monitoring',
					question: 'What is energy monitoring?',
					answer:
						'<p>Energy monitoring is the continuous measurement of how much energy a building or process uses, where, and when. With IoT meters sending readings automatically, you see consumption in near real time instead of waiting for the monthly bill.</p>',
					defaultOpen: true,
				},
				{
					id: 'how-does-an-iot-energy-monitoring',
					question: 'How does an IoT energy monitoring system work?',
					answer:
						'<p>Meters measure voltage, current, frequency, and consumption and send the readings to a platform. ThingsBoard stores them, calculates totals and trends, raises alarms when values look wrong, and shows everything on dashboards and in reports.</p>',
				},
				{
					id: 'which-meters-can-i-connect',
					question: 'Which meters can I connect?',
					answer:
						'<p>Smart meters connect directly over MQTT, HTTP, CoAP, or LwM2M, and industrial Modbus meters connect through the ThingsBoard IoT Gateway. Meters on LoRaWAN or NB-IoT networks come in from the network server, and EV chargers can connect over OCPP. You can pick pre-integrated meters in the <a href="/iot-hub/">IoT Hub</a>. Details are in the <a href="/docs/pe/user-guide/connectivity-guide/">connectivity guide</a>.</p>',
				},
				{
					id: 'can-i-combine-energy-and-production',
					question: 'Can I combine energy and production data in one report?',
					answer:
						'<p>Yes. Both arrive in ThingsBoard as telemetry, so calculated fields can work out indicators such as energy per unit produced, and scheduled reports can send them to your team every day.</p>',
				},
				{
					id: 'can-i-try-it-without-installing',
					question: 'Can I try it without installing meters?',
					answer:
						'<p>Yes. <a href="/iot-hub/solution-templates/?categories=Energy">Energy templates</a> in the IoT Hub start with simulated data, so you can test dashboards and alarms first and connect real meters later.</p>',
				},
				{
					id: 'how-is-this-different-from-scada',
					question: 'How is this different from SCADA energy management?',
					answer:
						'<p>This page is about consumption in buildings and facilities. If you also manage generation and storage, such as solar panels, batteries, and the grid, see <a href="/use-cases/scada-energy-management/">SCADA energy management</a>.</p>',
				},
			],
		},
	],
};
