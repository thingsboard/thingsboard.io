import type { FaqCategory } from '@data/pricing/types';

// Item ids are public anchors; do not renumber.

export const smartIrrigationPostFaq: FaqCategory[] = [
	{
		id: 'basics',
		label: 'Basics',
		items: [
			{
				id: 'what-is-smart-irrigation',
				question: 'What is a smart irrigation system?',
				defaultOpen: true,
				answer: `<p>A smart irrigation system waters fields based on sensor data instead of a fixed schedule. Soil moisture sensors report to an IoT platform, and rules turn the pump on only when the soil is dry.</p>`,
			},
			{
				id: 'which-devices',
				question: 'Which devices are used in this project?',
				answer: `<p>The research team used soil moisture sensors, a DHT22 temperature and humidity sensor, and an ESP32 board that sends data to ThingsBoard over HTTP and controls the pump.</p>`,
			},
			{
				id: 'build-similar-system',
				question: 'Can I build a similar system on ThingsBoard?',
				answer: `<p>Yes. Start from the <a href="/iot-hub/solution-templates/smart-irrigation/">smart irrigation template</a> in the IoT Hub, connect your sensors and valves, and set soil moisture thresholds and watering schedules for each field.</p>`,
			},
		],
	},
];
