// The one-time setup line under a calculator's monthly Total.
//
// The White-labeled Mobile App costs a monthly fee plus a one-time setup fee per app. Every total on the
// pricing page is monthly, and the License Portal and Cloud bill only the monthly part: sales invoice the
// setup fee separately. Kept out of the Total and shown only in the add-on details, the fee was easy to
// miss until the invoice came. This line puts it next to the Total, with what it is and how it is billed.

/** Markup for the one-time setup line. `amount` and `unitPrice` come formatted by the calculator. */
export function oneTimeSetupHtml(apps: number, amount: string, unitPrice: string, appsLabel: string): string {
	const note = `${appsLabel} mobile app${apps === 1 ? '' : 's'} × ${unitPrice}. Invoiced once, separately from the monthly total.`;
	return (
		`<div class="calc-onetime">` +
		`<span class="calc-onetime-label">+ One-time setup</span>` +
		`<span class="calc-onetime-amount">${amount}</span>` +
		`<p class="calc-onetime-note">${note}</p>` +
		`</div>`
	);
}

/** The same fee as a line for the copied or downloaded summary, after "Total Monthly Cost". */
export function oneTimeSetupText(apps: number, amount: string, unitPrice: string, appsLabel: string): string {
	return `\nOne-time Setup Fee: ${amount} (${appsLabel} mobile app${apps === 1 ? '' : 's'} × ${unitPrice}, invoiced separately)`;
}
