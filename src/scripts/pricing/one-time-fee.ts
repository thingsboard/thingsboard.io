// The "One-time payments" block under a calculator's monthly total.
//
// Every total on the pricing page is monthly, but some charges are paid once: today the White-labeled Mobile
// App setup fee, later anything else. They are not part of the monthly total, and the License Portal and Cloud
// bill only the recurring part: sales invoice one-time charges separately. So they get one block of their own
// under the total, with a line per charge, instead of a row in an add-on's monthly breakdown.

/** One charge in the block. `amount`, `detail` and `tipHtml` (its optional ⓘ) come formatted by the calculator. */
export interface OneTimePayment {
	label: string;
	amount: string;
	detail: string;
	tipHtml?: string;
}

/**
 * The total's label. With one-time payments under it, a bare "Total" would read as the sum of both, so it says
 * which total it is; without them it stays "Total".
 */
export function totalLabel(hasOneTimePayments: boolean): string {
	return hasOneTimePayments ? 'Monthly total' : 'Total';
}

/** How one-time charges are billed: the ⓘ after the block's title, and a line in the copied summary. */
export const ONE_TIME_NOTE = 'Not part of the monthly total. Invoiced separately by our sales team.';

/**
 * The White-labeled Mobile App setup fee as a one-time charge, one per app. Its ⓘ (`tipHtml`) says what the setup
 * covers; the detail line gives the count and the price per app.
 */
export function mobileAppSetupPayment(
	apps: number,
	amount: string,
	unitPrice: string,
	appsLabel: string,
	tipHtml?: string
): OneTimePayment {
	return {
		label: 'Mobile application initial setup',
		amount,
		detail: `${appsLabel} app${apps === 1 ? '' : 's'} × ${unitPrice}`,
		tipHtml,
	};
}

/**
 * The label with its ⓘ. The last word and the ⓘ wrap together, so the ⓘ never sits alone on a line under a label
 * that just fits, and never ends up apart from the words it explains.
 */
function labelWithTip(item: OneTimePayment): string {
	if (!item.tipHtml) return item.label;
	return item.label.replace(/(\S+)$/, (word) => `<span class="calc-onetime-keep">${word}${item.tipHtml}</span>`);
}

/** Markup for the block, or '' when there is nothing to pay once. `titleTipHtml` is the ⓘ after the title. */
export function oneTimePaymentsHtml(items: OneTimePayment[], titleTipHtml = ''): string {
	if (!items.length) return '';
	const rows = items
		.map(
			(item) =>
				`<div class="calc-onetime-item">` +
				`<span class="calc-onetime-item-label">${labelWithTip(item)}</span>` +
				`<span class="calc-onetime-item-amount">${item.amount}</span>` +
				`<span class="calc-onetime-item-detail">${item.detail}</span>` +
				`</div>`
		)
		.join('');
	return (
		`<div class="calc-onetime">` +
		`<span class="calc-onetime-title">One-time payments${titleTipHtml}</span>` +
		rows +
		`</div>`
	);
}

/** The same block for the copied or downloaded summary, after "Total Monthly Cost". */
export function oneTimePaymentsText(items: OneTimePayment[]): string {
	if (!items.length) return '';
	const lines = items.map((item) => `\n- ${item.label}: ${item.amount} (${item.detail})`).join('');
	return `\n\nOne-time Payments:${lines}\n${ONE_TIME_NOTE}`;
}
