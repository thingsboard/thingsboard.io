import type { CaseStudyData } from './types';

const LOGO = '/images/case-studies/senseing/senseing-logo-on-dark.svg';

export const data: CaseStudyData = {
	title: 'How SenseING combines temperature monitoring and end-to-end service processes with ThingsBoard',
	pageTitle: 'How SenseING Automates Cold Chain Temperature Monitoring',
	description:
		'Cold chain monitoring with 22,000 IoT devices: see how SenseING documents temperatures automatically and runs its own service processes on ThingsBoard.',
	pageSlug: 'senseing',
	breadcrumb: 'SenseING GmbH: Cold Chain Monitoring',
	categories: ['Cold chain monitoring'],
	logoIsLightOnDark: true,

	hero: {
		category: 'COLD CHAIN MONITORING',
		heading: 'How SenseING combines temperature monitoring and end-to-end service processes with ThingsBoard',
		paragraphs: [
			'SenseING is a service provider for sensor-based monitoring and documentation of storage and ambient temperatures. Its focus is on food retail, logistics and healthcare.',
			'SenseING offers a complete service covering sensors, cloud and ongoing support, including annual recalibration. It also takes on the tasks required to keep the solution running over the long term.',
		],
		logo: LOGO,
		logoAlt: 'SenseING GmbH logo',
		logoWidth: 595,
		logoHeight: 155,
		backgroundImage: '/images/case-studies/senseing.webp',
	},

	statistics: [
		{ value: 22000, label: 'IoT devices' },
		{ value: 350, suffix: '+', label: 'customers' },
		{ value: 64, prefix: '~', suffix: '%', label: 'cost savings for the average customer' },
	],

	quote: {
		text: '\u201CWe see the cloud as the central tool for our complete service. That\u2019s why we also map our own processes there. We think in modules and pass information along from the order through production, calibration and shipping to customer care. This creates the foundation for working efficiently and supporting our customers reliably over the long term.\u201D',
		author: 'Sven Kruse',
		role: 'CEO',
		company: 'SenseING GmbH',
		photo: 'https://img.thingsboard.io/case-studies/Steven_Kruse.webp',
	},

	problem: {
		challenges: [
			'Manual checks and paper logs create ongoing effort for customers in food retail, logistics and healthcare.',
			'Order information must be complete and traceable across multiple departments.',
			'Customer-specific orders, production planning and regular recalibration require coordinating many recurring work steps.',
			'Varying order configurations make assembling, packing and preparing shipping documents time-consuming.',
			'Customer Care needs an overview of ongoing operations and of how customers work with the dashboards.',
		],
		results: [
			'Automatic recording and centralized documentation of temperatures.',
			'End-to-end flow of information from order management through production and calibration to shipping and customer care, enabled by interconnected cloud modules.',
			'Centralized mapping of service processes with task-specific dashboards as the foundation for standardized workflows and further growth.',
			'Guided shipping process with packing instructions and API-based generation of delivery notes and shipping labels.',
			'Monitoring and automatic usage summaries provide a better information basis for targeted support and the further development of the dashboards.',
		],
	},

	power: {
		companyName: 'SenseING GmbH',
		intro: [
			'SenseING sees the cloud as a tool for its own day-to-day work and that of its customers. In addition to capturing, visualizing and analyzing temperature data, SenseING uses it to map key internal processes, from the customer order through production and calibration to shipping and customer care.',
			'SenseING thinks in modules: each department works with an interface tailored to its tasks. Data and processing status are handed over to the next area along the process, creating a seamless flow of information.',
		],
		modules: [
			{
				label: 'Module 1',
				title: 'Order Management',
				text: 'Creation of customer-specific orders and integration of other systems via APIs. Order information forms the basis for all subsequent work steps.',
			},
			{
				label: 'Module 2',
				title: 'Production Planning and Monitoring',
				text: 'Planning and monitoring of the production line within the cloud.',
			},
			{
				label: 'Module 3',
				title: 'Calibration',
				text: 'Device calibration mapped as part of the end-to-end process.',
			},
			{
				label: 'Module 4',
				title: 'Shipping',
				text: 'A shipping dashboard guides staff through assembling each shipment and provides packing instructions. Delivery notes and shipping labels are generated via the corresponding API integrations.',
			},
			{
				label: 'Module 5',
				title: 'Customer Care',
				text: 'Monitoring and automatic summaries of how the dashboards are being used. This information supports customer care and helps identify where support is needed.',
			},
		],
		blocks: [],
		sections: [
			{
				title: 'Automated documentation and monitoring of warehouse temperatures',
				shots: [
					{
						src: '/images/case-studies/senseing/senseing-zone-overview-alarms.webp',
						alt: 'SenseING dashboard for a demo customer: zone overview on a floor plan and the list of current alarms',
						caption: 'Zone overview and current alarms (demo customer)',
						width: 3829,
						height: 1962,
					},
					{
						src: '/images/case-studies/senseing/senseing-temperature-history.webp',
						alt: 'SenseING device view: temperature and relative humidity of a refrigerator over the last 7 days, with PDF export',
						caption: 'Temperature history of a single unit, with PDF export',
						width: 1791,
						height: 1681,
					},
					{
						src: '/images/case-studies/senseing/senseing-alarm-thresholds.webp',
						alt: 'SenseING temperature alarm settings: warning and critical thresholds for a device',
						caption: 'Temperature alarm thresholds for a device',
						width: 2082,
						height: 1834,
					},
				],
			},
			{
				title: 'What makes this approach special',
				paragraphs: [
					'Temperature monitoring at the customer\u2019s site and the internal processes for delivering and supporting the solution are closely interlinked. The cloud thus supports the entire service process.',
					'The modular structure enables SenseING to develop individual processes in a targeted way and make information usable across departments. The goal is to reduce manual handovers and repeated data entry, guide employees through their tasks and work efficiently as the customer base grows.',
				],
			},
		],
	},

	help: {
		industryName: 'cold chain monitoring improve operations with IoT',
		zoomImages: true,
		blocks: [
			{
				title: 'Real-Time temperature & humidity monitoring',
				text: 'Cold chain operators must track temperature and humidity levels across warehouses, transportation fleets, and storage units. ThingsBoard centralizes all monitoring into a single, easy-to-use platform, providing instant access to critical environmental data.',
				listItems: [
					'IoT sensors placed in storage units, trucks, and warehouses continuously measure temperature and humidity.',
					'Data is transmitted to ThingsBoard in real-time and visualized on custom dashboards.',
					'Automated alerts notify operators when temperature thresholds are exceeded.',
				],
				images: [
					{ src: 'https://img.thingsboard.io/case-studies/entities-table.webp', alt: 'Thingsboard entities table widget', title: 'Thingsboard entities table widget' },
					{ src: 'https://img.thingsboard.io/case-studies/time-series-chart.webp', alt: 'Thingsboard time series chart widget', title: 'Thingsboard time series chart widget' },
				],
			},
			{
				title: 'Automated alerts & instant notifications',
				text: 'Unexpected temperature changes can cause irreversible damage. ThingsBoard ensures immediate action by sending automated alerts to responsible personnel when conditions deviate from the required range.',
				listItems: [
					'Define critical temperature ranges and alert conditions.',
					"If a cooling unit fails or a truck's temperature rises above the set limit, an instant notification is sent via email, SMS, or push notification.",
					'Operators can respond in real-time, preventing costly product spoilage.',
				],
				images: [
					{ src: 'https://img.thingsboard.io/case-studies/value-stepper-widget.webp', alt: 'Thingsboard value stepper widget', title: 'Thingsboard value stepper widget' },
					{ src: 'https://img.thingsboard.io/case-studies/notification-widget.webp', alt: 'Thingsboard notification widget', title: 'Thingsboard notification widget' },
				],
			},
			{
				title: 'Predictive maintenance for refrigeration units',
				text: 'Equipment failures in refrigeration units can lead to massive losses. Predictive maintenance powered by ThingsBoard prevents breakdowns before they happen, reducing downtime and maintenance costs.',
				listItems: [
					'IoT sensors monitor compressor health, power consumption, and temperature stability.',
					'Machine learning algorithms detect early warning signs of malfunction.',
					'Maintenance teams receive alerts before critical failures occur, allowing timely servicing.',
				],
				images: [
					{ src: 'https://img.thingsboard.io/case-studies/alarms-table.webp', alt: 'Thingsboard alarms table widget', title: 'Thingsboard alarms table widget' },
					{ src: 'https://img.thingsboard.io/case-studies/line-chart.webp', alt: 'Thingsboard line chart widget', title: 'Thingsboard line chart widget' },
				],
			},
			{
				title: 'Regulatory compliance & audit reporting',
				text: 'Cold chain logistics require strict compliance with industry regulations such as HACCP, FDA, and GxP. ThingsBoard helps businesses maintain accurate records and generate reports to ensure full compliance.',
				listItems: [
					'ThingsBoard automatically records temperature logs, alarm events, and maintenance history.',
					'Historical data can be exported for regulatory audits and compliance verification.',
					'Custom dashboards help visualize adherence to SOPs (Standard Operating Procedures).',
				],
				images: [
					{ src: 'https://img.thingsboard.io/case-studies/sensors-widget.webp', alt: 'Thingsboard sensors widget', title: 'Thingsboard sensors widget' },
					{ src: 'https://img.thingsboard.io/case-studies/pie-chart.webp', alt: 'Thingsboard pie chart widget', title: 'Thingsboard pie chart widget' },
				],
			},
			{
				title: 'End-to-end supply chain visibility',
				text: 'Cold chain logistics involve multiple stakeholders\u2014from manufacturers to distributors and retailers. ThingsBoard enables seamless real-time tracking across the entire supply chain, ensuring products remain within optimal conditions.',
				listItems: [
					'GPS-integrated sensors monitor both location and temperature of shipments.',
					'Operators get real-time updates on environmental conditions along the delivery route.',
					'AI-driven analytics predict potential risks and suggest alternative solutions.',
				],
				images: [
					{ src: 'https://img.thingsboard.io/case-studies/label-value-widget.webp', alt: 'Thingsboard label and value widget', title: 'Thingsboard label and value widget' },
					{ src: 'https://img.thingsboard.io/case-studies/sensor-map-widget.webp', alt: 'Thingsboard sensor map widget', title: 'Thingsboard sensor map widget' },
				],
			},
			{
				title: 'Cost optimization & energy efficiency',
				text: 'Reducing energy consumption while maintaining optimal cooling is a key challenge in cold chain logistics. ThingsBoard helps businesses identify inefficiencies and optimize energy use to cut costs.',
				listItems: [
					'IoT sensors track power usage of refrigeration units and identify energy wastage.',
					'AI-powered analytics recommend energy-saving measures (e.g., adjusting cooling cycles).',
					'Automated controls dynamically optimize refrigeration power usage based on demand.',
				],
				images: [
					{ src: 'https://img.thingsboard.io/case-studies/donut-widget.webp', alt: 'Thingsboard donut chart widget', title: 'Thingsboard donut chart widget' },
					{ src: 'https://img.thingsboard.io/case-studies/control-widgets.webp', alt: 'Thingsboard control widgets', title: 'Thingsboard control widgets' },
				],
			},
		],
	},

	contact: {
		companyLogo: LOGO,
		companyLogoAlt: 'SenseING GmbH logo',
		companyLogoWidth: 595,
		companyLogoHeight: 155,
	},
};
