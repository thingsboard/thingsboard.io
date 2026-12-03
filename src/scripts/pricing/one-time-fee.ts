// The one-time setup line under a calculator's monthly Total.
//
// The White-labeled Mobile App costs a monthly fee plus a one-time setup fee per app. Every total on the
// pricing page is monthly, and the License Portal and Cloud bill only the monthly part: sales invoice the
// setup fee separately. Kept out of the Total and shown only in the add-on details, the fee was easy to
// miss until the invoice came. This line puts it next to the Total, with what it is and how it is billed.

/**
 * The Total's label. With a setup line under it, a bare "Total" would read as the sum of both, so it
 * says which total it is; without one it stays "Total".
 */
export function totalLabel(hasSetup: boolean): string {
	return hasSetup ? 'Monthly total' : 'Total';
}

// Tabler's device-mobile, drawn like the calculators' other inline icons.
const PHONE_ICON =
	'<svg viewBox="0 0 24 24" width="20" height="20"><path fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2zm5-1h2m-1 13v.01"/></svg>';

/**
 * Markup for the one-time setup banner. `amount` and `unitPrice` come formatted by the calculator, and
 * `tipHtml` is its ⓘ, from the calculator's own `tip()`, saying what the fee covers.
 * A box of its own, so it reads as a separate charge rather than part of the Total; the phone icon and
 * the label tie it to the mobile app, not to a setup of the platform. No "+" before the label: the fee is
 * not added to the Total, and a plus would say it is. "once" after the amount answers the Total's "/month".
 */
export function oneTimeSetupHtml(
	apps: number,
	amount: string,
	unitPrice: string,
	appsLabel: string,
	tipHtml: string
): string {
	const note = `${appsLabel} app${apps === 1 ? '' : 's'} × ${unitPrice}, invoiced separately`;
	return (
		`<div class="calc-onetime">` +
		`<span class="calc-onetime-icon" aria-hidden="true">${PHONE_ICON}</span>` +
		`<span class="calc-onetime-label">Mobile app setup</span>` +
		`<span class="calc-onetime-amount">${amount} once${tipHtml}</span>` +
		`<p class="calc-onetime-note">${note}</p>` +
		`</div>`
	);
}

/** The same fee as a line for the copied or downloaded summary, after "Total Monthly Cost". */
export function oneTimeSetupText(apps: number, amount: string, unitPrice: string, appsLabel: string): string {
	return `\nOne-time Mobile App Setup Fee: ${amount} (${appsLabel} mobile app${apps === 1 ? '' : 's'} × ${unitPrice}, invoiced separately)`;
}
