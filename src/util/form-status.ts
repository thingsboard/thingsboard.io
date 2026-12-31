// Tells screen readers that a form is sending.

export const SENDING_LABEL = 'Sending…';

/** Adds an empty status line to `form`. Text written into it later is read out. */
export function addStatusLine(form: HTMLFormElement): HTMLElement {
	const status = document.createElement('span');
	status.className = 'ui-sr';
	status.setAttribute('role', 'status');
	form.append(status);
	return status;
}
