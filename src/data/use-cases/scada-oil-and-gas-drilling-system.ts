import type { UseCaseData } from './types';
import { SCADA_COMMON_BENEFITS } from './_scada-shared';

export const data: UseCaseData = {
	title: 'Oil and gas SCADA for drilling rigs',
	pageTitle: 'Oil & Gas SCADA for Drilling Rigs',
	description:
		'Monitor and control drawworks, mud pumps, and blowout preventers with oil and gas SCADA in ThingsBoard. Track rig parameters live in the demo.',
	pageSlug: 'scada-oil-and-gas-drilling-system',
	cta: {
		title: 'Build oil and gas SCADA faster',
		text: 'Install the SCADA drilling system template with a Modbus emulator, or ask our team to develop SCADA for your rigs.',
		button: {
			label: 'Get the solution template',
			href: '/iot-hub/solution-templates/scada-drilling-system/',
		},
	},
	about: {
		shortText:
			'Oil and gas SCADA in ThingsBoard brings drilling rig data into one live view: drawworks, drilling mud, blowout preventer, and drill bit, each with its own state and alarms. Operators monitor the whole rig and control equipment from the same dashboard.',
		longText: [
			'ThingsBoard collects data from PLCs and RTUs on the rig, shows the whole drilling process on one SCADA dashboard, and sends commands back to the equipment.',
			'The <a href="/iot-hub/solution-templates/scada-drilling-system/">drilling management system template</a> includes a Modbus emulator, so you can run it before connecting real equipment. More examples: the <a href="/use-cases/scada/">SCADA dashboard demo</a> and <a href="/use-cases/scada-energy-management/">energy management</a>.',
		],
		demoUrl:
			'https://thingsboard.cloud/dashboard/febfdb90-3170-11f0-858a-67efd1bc8a87?publicId=7aa99e80-8acd-11ef-a59e-a9c993dbec14',
		demoButtonId: 'UseCases_DrillingSystem_ViewLiveDemo',
	},
	overview: {
		type: 'carousel',
		carouselImages: [
			{
				src: '/src/assets/images/usecases/scada-drilling-system/scada-drilling-overview-1.webp',
				alt: 'Main state of SCADA drilling system dashboard',
				title: 'Main mimic diagram: rig, pump, mud tanks and flow',
				width: 1310,
				height: 679,
			},
			{
				src: '/src/assets/images/usecases/scada-drilling-system/scada-drilling-overview-2.webp',
				alt: 'SCADA drilling system dashboard small screen responsiveness',
				title: 'Responsive SCADA layout on tablet and phone',
				width: 1310,
				height: 679,
			},
			{
				src: '/src/assets/images/usecases/scada-drilling-system/scada-drilling-overview-3.webp',
				alt: 'Data state of SCADA drilling system dashboard',
				title: 'Live drill-bit, rotor, drawwork and mud readings',
				width: 1310,
				height: 679,
			},
		],
	},
	solutionStructure: {
		title: 'How oil and gas SCADA works',
		shortText: '',
		schemeSrc: '/src/assets/schemas/oil-and-gas.svg',
		schemeAlt: 'SCADA oil and gas drilling solution structure',
		schemeCaption: 'SCADA oil and gas drilling solution structure',
	},
	benefits: {
		benefits: SCADA_COMMON_BENEFITS,
	},
	scadaKeyFunctions: {
		title: 'SCADA symbols for drilling rigs',
		highPerformance: [
			{
				title: 'Connection components',
				description:
					'These connector symbols facilitate the integration and linking of different equipment and symbols within the SCADA system, ensuring structured and logical connections.',
				image: '/src/assets/images/usecases/scada-drilling-system/connectors.svg',
				imageAlt: 'Examples of SCADA high performance connectors symbols',
			},
			{
				title: 'Drilling structure components',
				description:
					'These symbols represent key structural elements of the drilling system: <b>HP Drilling Rig</b> – Main structure essential for supporting drilling operations. <b>HP Platform</b> – Base structure providing stability and operational support.',
				image: '/src/assets/images/usecases/scada-drilling-system/drilling-structure-components.svg',
				imageAlt: 'Examples of SCADA high performance drilling structure symbols',
			},
			{
				title: 'Rotational and pressure control components',
				description:
					'Symbols essential for managing drilling rotation and pressure safety: <b>HP Rotor</b> – Manages rotational force applied to the drill string. <b>HP Preventer</b> – Blowout preventer for pressure control and system safety.',
				image: '/src/assets/images/usecases/scada-drilling-system/rotational-pressure-components.svg',
				imageAlt: 'Examples of SCADA high performance rotational and pressure control symbols',
			},
			{
				title: 'Drilling operation components',
				description:
					'Symbols that directly impact the drilling process: <b>HP Drill</b> – Represents the drill bit responsible for boring into the ground.',
				image: '/src/assets/images/usecases/scada-drilling-system/drilling-operation-components.svg',
				imageAlt: 'Examples of SCADA high performance drilling operation symbols',
			},
			{
				title: 'Crane and hoisting systems',
				description:
					'These symbols facilitate the movement of heavy equipment and materials in drilling operations: <b>HP Drawwork</b> – Controls the hoisting and lowering of the drill string. <b>HP Crane</b> – Represents cranes used for material handling and rig setup.',
				image: '/src/assets/images/usecases/scada-drilling-system/crane-hoisting-components.svg',
				imageAlt: 'Examples of SCADA high performance crane and hoisting systems symbols',
			},
			{
				title: 'Lifting and handling components',
				description:
					'Symbols related to material handling and hoisting systems: <b>HP Hook</b> – Used for lifting and maneuvering drill pipe components. <b>HP Drilling Line</b> – Hoisting system for lowering and raising the drill string.',
				image: '/src/assets/images/usecases/scada-drilling-system/lifting-handling-components.svg',
				imageAlt: 'Examples of SCADA high performance lifting and handling symbols',
			},
			{
				title: 'Scale and control components',
				description:
					'These SCADA components provide real-time monitoring and control of critical drilling parameters such as depth, pressure, speed, and temperature. The rotor control module enables operators to efficiently activate or deactivate drilling equipment, ensuring safe and optimized operations.',
				image: '/src/assets/images/usecases/scada-drilling-system/scale-control-components.svg',
				imageAlt: 'Examples of SCADA high performance scale and control symbols',
			},
		],
		traditional: [],
	},
	dashboardStructure: {
		title: 'Drilling rig SCADA dashboard',
		panels: [
			{
				title: 'Main drilling SCADA system state',
				description:
					'This interactive SCADA dashboard allows operators to monitor the drilling process in real-time, tracking key parameters such as rotary speed, drilling depth, tension, and flow rate. Operators can control pumps, rotors, and preventers, ensuring optimal drilling performance. The system provides visual indicators and real-time graphs to track well conditions and equipment status.',
				image: '/src/assets/images/usecases/scada-drilling-system/drilling-main.webp',
				imageAlt: 'Main drilling SCADA system dashboard with interactive rig schematic',
				imageTitle:
					'Main SCADA dashboard showing the complete drilling rig with real-time operational parameters',
			},
			{
				title: 'Data monitoring SCADA system state',
				description:
					'This interactive SCADA dashboard allows operators to monitor real-time drilling performance, equipment status, and environmental conditions. Users can track drill bit position, well pressure, mud flow, and mechanical tension, ensuring optimal drilling efficiency. The dashboard provides control options for key components such as the rotor, preventer, and drawworks, allowing operators to make adjustments directly from the interface. By analyzing real-time data on temperature, vibration, and gas cut levels, the system helps prevent equipment failures and operational risks, enhancing drilling safety and performance.',
				image: '/src/assets/images/usecases/scada-drilling-system/drilling-data.webp',
				imageAlt:
					'Data monitoring SCADA dashboard with live readings of the drill bit, preventer, rotor, drawwork, and drilling mud, and equipment controls',
				imageTitle: 'Data monitoring view with real-time readings and equipment controls',
			},
			{
				title: 'Drilling rig state',
				description:
					'Operators can oversee and control drilling rig operations, including rotary speed, hoisting speed, and pressure monitoring. The dashboard includes real-time graphs for load analysis and drilling progress, ensuring operational safety and efficiency.',
				image: '/src/assets/images/usecases/scada-drilling-system/drilling-rig.webp',
				imageAlt: 'Drilling rig SCADA dashboard with hoist speed, pressure, rotary speed, and hook load',
				imageTitle: 'Drilling rig overview with real-time mechanical readings',
			},
			{
				title: 'Drawwork state',
				description:
					'This section focuses on hoisting and lowering the drill string. Operators can adjust the lifting speed and direction. The dashboard displays tension, vibration levels, position tracking, and inclination monitoring, providing full control over the drawwork system.',
				image: '/src/assets/images/usecases/scada-drilling-system/drilling-drawwork.webp',
				imageAlt: 'Drawwork SCADA dashboard with hoisting system parameters',
				imageTitle:
					'Drawwork monitoring dashboard showing tension, lifting speed, position, inclination, and vibration',
			},
			{
				title: 'Preventer (BOP) state',
				description:
					'The BOP system dashboard ensures well pressure control and safety. Operators can activate or deactivate the preventer, monitor system leaks, mud temperature, and gas cut levels, and analyze pressure trends through real-time graphs.',
				image: '/src/assets/images/usecases/scada-drilling-system/drilling-preventer.webp',
				imageAlt: 'BOP preventer SCADA dashboard with safety status indicators',
				imageTitle:
					'Blowout Preventer monitoring with well pressure, temperature, system leak, vibration, and flow rate',
			},
			{
				title: 'Drill bit state',
				description:
					'This section tracks drilling speed, bit position, vibration, and temperature at the bottom of the well. Operators can assess the rate of penetration (ROP) and ensure that drilling conditions remain within optimal parameters.',
				image: '/src/assets/images/usecases/scada-drilling-system/drilling-bit.webp',
				imageAlt: 'Drill bit SCADA dashboard with performance metrics and trends',
				imageTitle: 'Drill bit monitoring with well depth, vibration, and bottom-hole temperature',
			},
			{
				title: 'Drilling mud state',
				description:
					'Operators can monitor and control drilling fluid properties, including flow rate, mud level, density, pressure, and temperature. The system provides real-time tracking of fluid circulation, ensuring proper lubrication and cooling of the drill bit.',
				image: '/src/assets/images/usecases/scada-drilling-system/drilling-tank.webp',
				imageAlt: 'Drilling mud SCADA dashboard with tank levels, flow rate, density, temperature, and pressure',
				imageTitle:
					'Drilling mud system monitoring with circulation parameters and tank level indicators',
			},
			{
				title: 'Alarms',
				description:
					'This dashboard section logs real-time alerts and system warnings, enabling operators to identify and respond to critical issues such as equipment failures, abnormal pressure readings, or unexpected temperature.',
				image: '/src/assets/images/usecases/scada-drilling-system/drilling-alarms.webp',
				imageAlt: 'Drilling system alarm list with time, severity, originator, type, and status',
				imageTitle: 'Centralized alarm list with the severity, type, and status of each alarm',
			},
			{
				title: 'Modbus gateway & device connectivity',
				description:
					'This section provides an overview of all connected devices, showing their status, protocol (Modbus), and data communication. Operators can configure connections, monitor device health, and troubleshoot errors in real-time.',
				image: '/src/assets/images/usecases/scada-drilling-system/drilling-gateway.webp',
				imageAlt: 'Modbus gateway dashboard showing device connectivity and communication status',
				imageTitle: 'IoT Gateway monitoring with the connection status of each Modbus device',
			},
		],
		demoUrl:
			'https://thingsboard.cloud/dashboard/febfdb90-3170-11f0-858a-67efd1bc8a87?publicId=7aa99e80-8acd-11ef-a59e-a9c993dbec14',
		demoButtonId: 'UseCases_DrillingSystem_ViewLiveDemo',
		contactUsId: 'UseCases_ScadaDrilling_ContactUs',
	},
	applications: {
		title: 'Other industries that use SCADA',
		applications: [
			{
				title: 'Mining and material extraction',
				description:
					'Symbols like cranes, drilling rigs, and hoisting systems support underground and open-pit mining by managing heavy equipment movement, monitoring ore extraction, and ensuring operational efficiency.',
				desktopImage: '/src/assets/images/usecases/scada-drilling-system/mining.svg',
				imageAlt: 'Mining and material extraction',
				imageTitle: 'Mining and material extraction',
			},
			{
				title: 'Water and wastewater management',
				description:
					'SCADA elements including valve control, pump monitoring, and real-time scaling systems assist in managing municipal water distribution, wastewater treatment, and irrigation systems for optimal efficiency.',
				desktopImage: '/src/assets/images/usecases/scada-drilling-system/water.svg',
				imageAlt: 'Water and wastewater management',
				imageTitle: 'Water and wastewater management',
			},
			{
				title: 'Industrial automation and manufacturing',
				description:
					'SCADA components such as drawworks, control panels, and dynamic monitoring scales help automate material handling, optimize assembly lines, and regulate heavy machinery operations in manufacturing plants.',
				desktopImage: '/src/assets/images/usecases/scada-drilling-system/automation.svg',
				imageAlt: 'Industrial automation and manufacturing',
				imageTitle: 'Industrial automation and manufacturing',
			},
			{
				title: 'Transportation and logistics',
				description:
					'Symbols like cranes and hoists can be used in ports, airports, and warehouses to monitor cargo handling, automate container movement, and improve operational workflow in logistics.',
				desktopImage: '/src/assets/images/usecases/scada-drilling-system/logistics.svg',
				imageAlt: 'Transportation and logistics',
				imageTitle: 'Transportation and logistics',
			},
			{
				title: 'Construction and infrastructure development',
				description:
					'Equipment like cranes, drilling rigs, and hoisting lines are critical in large-scale construction projects, enabling real-time monitoring of material transport, foundation drilling, and structural stability.',
				desktopImage: '/src/assets/images/usecases/scada-drilling-system/construction.svg',
				imageAlt: 'Construction and infrastructure development',
				imageTitle: 'Construction and infrastructure development',
			},
		],
	},
	advantages: {
		title: 'Why ThingsBoard for oil and gas SCADA',
		cards: [
			{
				icon: 'tabler:chart-bar',
				color: 'red',
				title: 'Drilling rig SCADA',
				description:
					'Monitor drawworks, drilling mud, the blowout preventer, and the drill bit on one SCADA dashboard.',
				href: '/iot-hub/solution-templates/scada-drilling-system/',
				linkText: 'See the drilling system template',
			},
			{
				icon: 'tabler:plug-connected',
				color: 'purple',
				title: 'Modbus rig equipment',
				description:
					'Connect rig PLCs over Modbus or OPC UA through the IoT Gateway and control equipment from the dashboard.',
				href: '/docs/pe/user-guide/connectivity-guide/',
				linkText: 'Learn more about connectivity',
			},
			{
				icon: 'tabler:circuit-bulb',
				color: 'green',
				title: 'Alarms on drilling parameters',
				description: 'Raise alarms when pressure, rotation, or mud parameters leave the safe range.',
				href: '/docs/pe/user-guide/rule-engine/',
				linkText: 'Learn more about data processing',
			},
			{
				icon: 'tabler:shield',
				color: 'blue',
				title: 'Secure remote operations',
				description:
					'TLS-encrypted connections, role-based access control, and audit logs protect remote control of field equipment.',
				href: '/trust-center/',
				linkText: 'Visit the Trust Center',
			},
		],
	},
	faq: [
		{
			id: 'scada-oil-and-gas-drilling-system-faq',
			label: 'FAQ',
			items: [
				{
					id: 'what-does-scada-do-in-oil',
					question: 'What does SCADA do in oil and gas drilling?',
					answer:
						'<p>It collects real-time data from rig equipment for hoisting, rotation, mud circulation, and well control, shows it to operators, and helps them respond to deviations quickly. In ThingsBoard, the same dashboard also sends commands back to equipment.</p>',
					defaultOpen: true,
				},
				{
					id: 'which-drilling-equipment-can-i-monitor',
					question: 'Which drilling equipment can I monitor?',
					answer:
						'<p>The demo covers the drilling rig, drawworks, blowout preventer, drill bit, and drilling mud system.</p>',
				},
				{
					id: 'how-does-rig-equipment-connect-to',
					question: 'How does rig equipment connect to ThingsBoard?',
					answer:
						'<p>Rig PLCs that use Modbus, OPC UA, or another industrial protocol connect through the ThingsBoard IoT Gateway, which sends the data to the platform. Details are in the <a href="/docs/pe/user-guide/connectivity-guide/">connectivity guide</a>.</p>',
				},
				{
					id: 'can-i-run-the-system-before',
					question: 'Can I run the system before connecting real equipment?',
					answer:
						'<p>Yes. The <a href="/iot-hub/solution-templates/scada-drilling-system/">SCADA Oil & Gas drilling system template</a> includes a Modbus emulator. Start it in Docker, and the dashboard works with simulated rig data.</p>',
				},
			],
		},
	],
};
