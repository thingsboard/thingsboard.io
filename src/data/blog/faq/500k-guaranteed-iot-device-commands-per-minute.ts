import type { FaqCategory } from '@data/pricing/types';

// FAQ for the guaranteed commands benchmark post, rendered by `FaqSection`, which also emits the FAQPage data.
// Item ids are public anchors; do not renumber.

export const guaranteedCommandsFaq: FaqCategory[] = [
	{
		id: 'results',
		label: 'Results',
		items: [
			{
				id: 'commands-per-minute',
				question: 'How many guaranteed commands per minute can ThingsBoard deliver?',
				defaultOpen: true,
				answer: `<p>In this benchmark ThingsBoard delivered 500,000 commands a minute to 500,000 devices behind 100,000 MQTT gateways, sustained for an hour, with persistent RPC at MQTT QoS 1. No command was lost or expired. Both rates came from the partner's requirement, so this is the load we were asked to carry, not the cluster's ceiling.</p>`,
			},
			{
				id: 'telemetry-alongside',
				question: 'Was telemetry running during the command benchmark?',
				answer: `<p>Yes. Every device also sent one telemetry message per cycle with 21 metric keys, which is 35,000 data points a second in the first run and 175,000 in the second. Commands and telemetry ran on separate rule-engine queues so that neither could slow the other down.</p>`,
			},
		],
	},
	{
		id: 'persistent-rpc',
		label: 'Persistent RPC',
		items: [
			{
				id: 'what-is-persistent-rpc',
				question: 'What is persistent RPC in ThingsBoard?',
				answer: `<p>Persistent RPC is the command path with a delivery guarantee. A command is a row in the database before it is sent anywhere, and every step of its lifecycle is written down too. A command that cannot be delivered yet waits in the queue rather than being dropped.</p>`,
			},
			{
				id: 'rpc-states',
				question: 'Which states does a persistent RPC command go through?',
				answer: `<p>A two-way command at MQTT QoS 1 moves through QUEUED, SENT, DELIVERED and SUCCESSFUL, which is one insert and three updates. A delivery timeout leads to a re-send while retries remain, or to FAILED. EXPIRED is reached from any non-terminal state when <code>expirationTime</code> elapses. See <a href="#how-the-lifecycle-changes-with-call-type-and-qos">how the lifecycle changes with call type and QoS</a>.</p>`,
			},
			{
				id: 'one-way-vs-two-way',
				question: 'What is the difference between one-way and two-way RPC?',
				answer: `<p>A one-way command ends at DELIVERED and expects no reply. A two-way command has to be answered: DELIVERED is a waypoint, and the device reply decides between SUCCESSFUL and FAILED.</p>`,
			},
			{
				id: 'qos0-vs-qos1',
				question: 'How does MQTT QoS change command delivery?',
				answer: `<p>At QoS 1 the device, or the gateway that serves it, acknowledges the publish, so DELIVERED means the command reached it, and a missing acknowledgement triggers a retry. At QoS 0 there is no acknowledgement and there are no retries: SENT is never recorded, and DELIVERED means the platform finished writing to the socket.</p>`,
			},
		],
	},
	{
		id: 'sizing',
		label: 'Cluster sizing',
		items: [
			{
				id: 'benchmark-hardware',
				question: 'What hardware did the benchmark run on?',
				answer: `<p>Six <code>r8g.xlarge</code> nodes with 4 vCPU and 32 GiB each, two in each of three availability zones, running six MQTT transport instances, six core instances and three rule engines, with one Kafka broker per zone. The database was a single Multi-AZ RDS PostgreSQL instance, <code>db.m7g.xlarge</code>.</p>`,
			},
			{
				id: 'split-core-rule-engine',
				question: 'Why run the core and the rule engine as separate services?',
				answer: `<p>In a monolith node the core and the rule engine share one process and one set of resources, so growing one grows the other. Here only the core needed more. As separate services each one is scaled, restarted and sized on its own, and a rolling update of one leaves the other serving traffic.</p>`,
			},
		],
	},
	{
		id: 'database',
		label: 'Database',
		items: [
			{
				id: 'database-limit',
				question: 'What limits persistent RPC throughput on PostgreSQL?',
				answer: `<p>Write operations first. A 100 GiB <code>gp3</code> volume gives 3,000 IOPS and 125 MB/s, and at 500,000 commands a minute the run reached the IOPS limit: write latency grew from 23 ms to 171 ms. The second limit was cleanup. Each state change leaves an old copy of the row for autovacuum to remove, and the default rate limit was too slow.</p>`,
			},
			{
				id: 'autovacuum-settings',
				question: 'Which autovacuum settings did you change for the rpc table?',
				answer: `<p>Two settings on the <code>rpc</code> table: <code>autovacuum_vacuum_cost_delay = 0</code> and <code>autovacuum_vacuum_scale_factor = 0.04</code>. One cleanup pass went from 227 seconds to about 50, and the old row copies fell from a third of the table to less than 1% in under four minutes.</p>`,
			},
			{
				id: 'bigger-volume',
				question: 'Do I need a larger database volume for this load?',
				answer: `<p>Not for the steady state. After the autovacuum change the run settled at about 2,000 IOPS and 87 MB/s, inside what the original 100 GiB volume allows. The 400 GiB RDS volume, with 12,000 IOPS and 500 MB/s, is headroom for the catch-up rather than a requirement.</p>`,
			},
			{
				id: 'lost-during-slowdown',
				question: 'Were commands lost while the database was falling behind?',
				answer: `<p>No. A persistent command waits in the queue rather than being dropped. The queue grew to 54,918 messages while cleanup was behind and returned to its usual range three minutes after the change. Delivery times rose above the target in that window, the one part of the run where they did.</p>`,
			},
		],
	},
];
