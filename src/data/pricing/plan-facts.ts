import { tbCloudData } from '@data/pricing/tb-cloud';
import { tbSelfManagedData } from '@data/pricing/tb-self-managed';
import type { PlanCard } from '@data/pricing/types';

const cloudPlans = tbCloudData.na.plans;
const selfManagedPlans = tbSelfManagedData.payg.plans;

function fail(what: string): never {
	throw new Error(`plan-facts: ${what} not found in the pricing data`);
}

function deviceLimit(plan: PlanCard): string {
	for (const { text } of plan.features) {
		const match = /^([\d,]+) devices$/.exec(text);
		if (match) return match[1];
	}
	return fail(`device limit of the ${plan.name} plan`);
}

function firstPlan(plans: PlanCard[], test: (plan: PlanCard) => boolean, what: string): PlanCard {
	return plans.find(test) ?? fail(what);
}

const hasWhiteLabeling = (plan: PlanCard) => plan.features.some(({ text }) => text === 'White labeling');

const cloudFree = firstPlan(cloudPlans, (plan) => plan.price === 0, 'free Cloud plan');
const cloudPaid =
	cloudPlans.filter((plan) => !!plan.price).sort((a, b) => (a.price ?? 0) - (b.price ?? 0))[0] ??
	fail('paid Cloud plan');
if (cloudPaid.period !== '/month') fail('a monthly price for the cheapest paid Cloud plan');
const selfManagedFree = firstPlan(selfManagedPlans, (plan) => plan.price === 0, 'free self-managed plan');
const cloudWhiteLabel = firstPlan(cloudPlans, hasWhiteLabeling, 'Cloud plan with white labeling');
const selfManagedWhiteLabel = firstPlan(selfManagedPlans, hasWhiteLabeling, 'self-managed plan with white labeling');

if (cloudWhiteLabel.name !== selfManagedWhiteLabel.name) {
	fail(`one plan name for white labeling (${cloudWhiteLabel.name} vs ${selfManagedWhiteLabel.name})`);
}

/** Plan numbers for marketing copy, read from the pricing page data (US region, monthly plans). */
export const planFacts = {
	cloudFreeDevices: deviceLimit(cloudFree),
	selfManagedFreePlan: selfManagedFree.name,
	selfManagedFreeDevices: deviceLimit(selfManagedFree),
	cloudStartPrice: `${cloudPaid.currency}${cloudPaid.price}`,
	cloudStartDevices: deviceLimit(cloudPaid),
	whiteLabelingPlan: cloudWhiteLabel.name,
};
